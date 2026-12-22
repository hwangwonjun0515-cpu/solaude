"""Rebuild the 2021 lesson figures from the three downloads in step 01.

python backend/spokes/workspace/seoul/lesson_charts.py crime.zip cctv.xlsx population.zip
Set SEOUL_CHART_FONT to an installed Korean font on non-macOS systems.
"""
import os
import sys
from pathlib import Path

import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns

OUTPUT = Path(__file__).resolve().parents[4] / "frontend/public/images/seoul-data"
TYPES = ["강간·강제추행", "강도", "살인", "절도", "폭력"]


def read_sources(crime_file, cctv_file, population_file):
    crime = pd.read_csv(crime_file, compression="zip", skiprows=[1])
    crime = crime.loc[crime["기준년"] == 2021].rename(columns={"시군구": "district"})
    cctv = pd.read_excel(cctv_file, header=2, usecols=["구분", "2021년"], engine="openpyxl")
    cctv = cctv.dropna(subset=["구분"]).rename(columns={"구분": "district", "2021년": "CCTV"})
    population = pd.read_csv(population_file, compression="zip", skiprows=[1])
    population = population.loc[population["통계연도"] == 2021, ["구명", "인구수"]]
    population = population.rename(columns={"구명": "district"})
    for frame in (crime, cctv, population):
        frame["district"] = frame["district"].str.strip()
    districts = population.query("district != '계'").merge(
        cctv.query("district != '계'"), on="district", how="outer", validate="one_to_one"
    ).set_index("district")
    counts = crime.pivot(index="district", columns="범죄별", values="발생(건)")[TYPES]
    arrests = crime.pivot(index="district", columns="범죄별", values="검거(건)")[TYPES]
    merged = pd.concat([districts, counts, arrests], axis=1)
    if len(merged) != 25 or merged.isna().any().any() or (counts <= 0).any().any():
        raise ValueError("Check district coverage, missing data and denominators")
    return districts, counts, arrests


def save(fig, name):
    fig.savefig(OUTPUT / f"{name}.png", dpi=160, bbox_inches="tight", pad_inches=0.18)
    plt.close(fig)


def pairs(data, name, x_vars, y_vars):
    n = len(x_vars)
    fig, axes = plt.subplots(n, n, figsize=(9, 8), layout="constrained")
    for i, y in enumerate(y_vars):
        for j, x in enumerate(x_vars):
            ax = axes[i, j]
            if x == y:
                ax.hist(data[x], bins=6, alpha=.8)
                ax.set_ylabel("자치구 수")
                ax.set_xlabel(x)
                continue
            sns.regplot(data=data, x=x, y=y, seed=42, ax=ax, scatter_kws={"s": 32},
                        line_kws={"lw": 2})
            r = data[x].corr(data[y])
            ax.text(.04, .95, f"r = {r:+.2f}", transform=ax.transAxes, va="top",
                    bbox={"fc": "white", "alpha": .85, "ec": "none"})
    save(fig, name)


def heatmap(values, name, maximum, fmt, unit):
    fig, ax = plt.subplots(figsize=(9, 10))
    sns.heatmap(values, ax=ax, cmap="rocket", vmin=0, vmax=maximum,
                linewidths=.5, cbar_kws={"label": unit, "shrink": .8})
    for row, values_row in enumerate(values.to_numpy()):
        for col, value in enumerate(values_row):
            ax.text(col + .5, row + .5, format(value, fmt), ha="center", va="center",
                    color="black" if value / maximum > .72 else "white")
    ax.set(xlabel="", ylabel="")
    ax.tick_params(axis="both", labelrotation=0)
    save(fig, name)


def build(crime_file, cctv_file, population_file):
    districts, counts, arrests = read_sources(crime_file, cctv_file, population_file)
    rates = arrests.div(counts).mul(100)
    scaled = counts.div(counts.max())
    sns.set_theme(style="ticks", font=os.getenv("SEOUL_CHART_FONT", "Apple SD Gothic Neo"),
                  rc={"axes.unicode_minus": False})
    types = ["강도", "살인", "폭력"]
    pairs(scaled, "crime-pairs", types, types)
    pairs(districts.join(scaled), "crime-counts", ["인구수", "CCTV"], ["살인", "강도"])
    pairs(districts.join(rates.add_suffix("검거율")), "crime-rates",
          ["인구수", "CCTV"], ["살인검거율", "폭력검거율"])
    fig, axes = plt.subplots(1, 2, figsize=(10, 4), layout="constrained")
    total = counts.sum(axis=1).reindex(districts.index)
    population = districts["인구수"]
    for ax, x, y, xlabel, ylabel in [
        (axes[0], districts["CCTV"], total, "CCTV (대)", "발생 건수"),
        (axes[1], districts["CCTV"] / population * 1000, total / population * 10000,
         "인구 1천 명당 CCTV (대)", "인구 1만 명당 발생 건수"),
    ]:
        sns.regplot(x=x, y=y, ax=ax, seed=42)
        ax.set(xlabel=xlabel, ylabel=ylabel, title=f"r = {x.corr(y):+.2f}")
    save(fig, "crime-density")
    scaled["종합"] = scaled.mean(axis=1)
    heatmap(scaled.sort_values("종합", ascending=False), "crime-intensity", 1, ".2f", "상대 발생 지수")
    total_rate = arrests.sum(axis=1) / counts.sum(axis=1)
    heatmap(rates.loc[total_rate.sort_values(ascending=False).index],
            "crime-clearance", 100, ".1f", "검거율 (%)")


if __name__ == "__main__":
    build(*sys.argv[1:])
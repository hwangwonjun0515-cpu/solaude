"""Scaffold the hexagonal + clean + DDD feature layout (titanic / seoul / persona pattern) into a target folder.

Every folder gets an __init__.py. Each feature file gets a class skeleton named after the file
(abc_dto.py -> class AbcDto). Existing files are never modified.
"""

from __future__ import annotations

import argparse
import ast
import re
import sys
from pathlib import Path

# Folders created under the target, relative to it. Every folder on the way also becomes a package.
LAYOUT: tuple[str, ...] = (
    "adapter/inbound/agent",
    "adapter/inbound/api/v1/presenter",
    "adapter/inbound/api/v1/router",
    "adapter/inbound/api/v1/schema",
    "adapter/inbound/api/v1/view_model",
    "adapter/outbound/mapper",
    "adapter/outbound/orm",
    "adapter/outbound/repository",
    "domain/constants",
    "domain/entities",
    "domain/strategies",
    "domain/vos",
    "use_cases/dtos",
    "use_cases/interactors",
    "use_cases/ports",
)

# Created only when asked (--with): a feature without a dataset or tests must not get empty folders.
# data/ holds raw files, so it is not a package; tests/ is a package so tests can use relative imports.
OPTIONAL_DIRS: dict[str, bool] = {"data": False, "tests": True}  # folder -> needs __init__.py

# Feature files: folder -> file name templates. "{name}" is replaced by the target folder name.
FILES: dict[str, tuple[str, ...]] = {
    "adapter/inbound/agent": ("{name}_agent_controller.py", "{name}_agent_keywords.py", "{name}_agent_presenter.py"),
    "adapter/inbound/api/v1/presenter": ("{name}_presenter.py",),
    "adapter/inbound/api/v1/router": ("{name}_router.py",),
    "adapter/inbound/api/v1/schema": ("{name}_schema.py",),
    "adapter/inbound/api/v1/view_model": ("{name}_view_model.py",),
    "adapter/outbound/mapper": ("{name}_mapper.py",),
    "adapter/outbound/orm": ("{name}_orm.py",),
    "adapter/outbound/repository": ("supabase_{name}_repository.py",),
    "domain/entities": ("{name}_entity.py",),
    "use_cases/dtos": ("{name}_dto.py",),
    "use_cases/interactors": ("{name}_interactor.py",),
    "use_cases/ports": ("{name}_input_port.py", "{name}_output_port.py", "{name}_repository_port.py"),
}

# Features live under this project-relative folder (any depth, e.g. backend/spokes/geust/persona).
FEATURE_ROOT = Path("backend/spokes")
SNAKE_CASE = re.compile(r"^[a-z][a-z0-9]*(_[a-z0-9]+)*$")
SKIPPED_DIRS = {".git", ".venv", "venv", "__pycache__", "node_modules"}


def is_link(path: Path) -> bool:
    """Symlinks and Windows junctions are refused so writes never escape the project."""
    is_junction = getattr(path, "is_junction", None)
    return path.is_symlink() or bool(is_junction and is_junction())


def project_root() -> Path:
    """Walk up from this script to the folder that contains .git."""
    for candidate in Path(__file__).resolve().parents:
        if (candidate / ".git").exists():
            return candidate
    raise ValueError("Project root (.git) not found; pass --root.")


def class_name(file_name: str) -> str:
    """abc_dto.py -> AbcDto (same rule as tools/scaffold_watcher.py)."""
    return "".join(part.capitalize() for part in Path(file_name).stem.split("_") if part)


def class_source(file_name: str) -> str:
    return f"class {class_name(file_name)}:\n    def __init__(self):\n        pass\n"


def resolve_target(root: Path, target: str) -> Path:
    """Accept an existing project-relative folder path, or a folder name that is unique in the project."""
    direct = root / target
    if direct.is_dir():
        candidates = [direct]
    else:
        candidates = [
            path
            for path in root.rglob(target)
            if path.is_dir() and not SKIPPED_DIRS.intersection(path.relative_to(root).parts)
        ]
    if not candidates:
        raise ValueError(f"Target folder not found: {target} (create the feature folder first)")
    if len(candidates) > 1:
        listed = ", ".join(str(path.relative_to(root)) for path in candidates)
        raise ValueError(f"Target name is ambiguous ({listed}); pass a project-relative path.")
    resolved = candidates[0].resolve(strict=True)
    if is_link(candidates[0]) or not resolved.is_relative_to(root):
        raise ValueError(f"Target must be a real folder inside the project: {target}")
    feature_root = (root / FEATURE_ROOT).resolve()
    if resolved == feature_root or not resolved.is_relative_to(feature_root):
        raise ValueError(f"Target must be a feature folder under {FEATURE_ROOT.as_posix()}/: {target}")
    if not SNAKE_CASE.match(resolved.name):
        raise ValueError(f"Feature folder name must be snake_case: {resolved.name}")
    return resolved


def scaffold(target: Path, extras: tuple[str, ...] = ()) -> tuple[list[Path], list[Path]]:
    created: list[Path] = []
    skipped: list[Path] = []
    name = target.name

    # Every folder from the target down to each leaf becomes a package, parents first.
    directories: list[Path] = [target]
    for relative in LAYOUT:
        current = target
        for part in Path(relative).parts:
            current = current / part
            if current not in directories:
                directories.append(current)
    packages = list(directories)
    for extra in extras:
        directories.append(target / extra)
        if OPTIONAL_DIRS[extra]:
            packages.append(target / extra)
    plan: dict[Path, str] = {directory / "__init__.py": "" for directory in packages}
    for folder, templates in FILES.items():
        for template in templates:
            file_name = template.format(name=name)
            plan[target / folder / file_name] = class_source(file_name)

    # Validate everything before touching the filesystem.
    for directory in directories:
        if is_link(directory) or (directory.exists() and not directory.is_dir()):
            raise ValueError(f"Directory conflict: {directory}")
    for path, source in plan.items():
        if is_link(path) or (path.exists() and not path.is_file()):
            raise ValueError(f"File conflict: {path}")
        ast.parse(source, filename=str(path))

    for directory in directories:
        directory.mkdir(exist_ok=True)
    for path, source in plan.items():
        if path.exists():
            skipped.append(path)
            continue
        # Exclusive creation: never truncate an existing file.
        try:
            with path.open("x", encoding="utf-8", newline="\n") as handle:
                handle.write(source)
            created.append(path)
        except FileExistsError:
            if is_link(path) or not path.is_file():
                raise ValueError(f"File conflict: {path}")
            skipped.append(path)
    return created, skipped


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--target", required=True, help="Existing project-relative path or unique folder name")
    parser.add_argument("--root", type=Path, help="Explicit project root (optional for standalone testing)")
    parser.add_argument("--with", dest="extras", nargs="+", default=[], choices=sorted(OPTIONAL_DIRS),
                        help="Optional folders, only when needed: data (has a dataset), tests (has tests to write)")
    args = parser.parse_args()
    try:
        root = (args.root if args.root is not None else project_root()).resolve(strict=True)
        if not root.is_dir():
            raise ValueError("Project root must be a directory.")
        target = resolve_target(root, args.target.replace("\\", "/").strip("/"))
        created, skipped = scaffold(target, tuple(dict.fromkeys(args.extras)))
        print(f"Target: {target.relative_to(root).as_posix()}")
        for path in created:
            print(f"CREATED  {path.relative_to(root).as_posix()}")
        for path in skipped:
            print(f"SKIPPED  {path.relative_to(root).as_posix()} (existing file preserved)")
        print(f"Done: {len(created)} created, {len(skipped)} preserved.")
        return 0
    except (ValueError, OSError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

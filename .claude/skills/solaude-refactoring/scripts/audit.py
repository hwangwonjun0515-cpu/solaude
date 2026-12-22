"""Audit a feature folder against the solaude-clean layout (hexagonal + clean + DDD). Read-only.

The standard layout (LAYOUT, FILES) is loaded from .claude/skills/solaude-clean/scripts/scaffold.py,
so both skills always share one definition. Nothing is written; the report lists what to refactor.
Exit code: 0 = no problems, 1 = problems found, 2 = audit could not run.
"""

from __future__ import annotations

import argparse
import ast
import importlib.util
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path
from types import ModuleType

SCAFFOLD = Path(__file__).resolve().parents[2] / "solaude-clean" / "scripts" / "scaffold.py"
IGNORED_DIRS = {"__pycache__", "data"}

# Role of a file by its name -> standard folder. First match wins (port before repository).
ROLE_RULES: tuple[tuple[str, str], ...] = (
    (r"_agent_(controller|keywords|presenter)$", "adapter/inbound/agent"),
    (r"_view_model$", "adapter/inbound/api/v1/view_model"),
    (r"_presenter$", "adapter/inbound/api/v1/presenter"),
    (r"_(router|controller)$", "adapter/inbound/api/v1/router"),
    (r"_schema$", "adapter/inbound/api/v1/schema"),
    (r"_mapper$", "adapter/outbound/mapper"),
    (r"_orm$", "adapter/outbound/orm"),
    (r"_(port|use_case)$", "use_cases/ports"),
    (r"_repository$", "adapter/outbound/repository"),
    (r"_dto$", "use_cases/dtos"),
    (r"_(interactor|service)$", "use_cases/interactors"),
    (r"_(entity|model)$", "domain/entities"),
    (r"_vo$", "domain/vos"),
    (r"_strategy$", "domain/strategies"),
    (r"^test_", "tests"),
)

# File name a standard folder expects. None = any name.
FOLDER_NAMES: dict[str, str | None] = {
    "adapter/inbound/agent": r"_agent_(controller|keywords|presenter)$",
    "adapter/inbound/api/v1/presenter": r"_presenter$",
    "adapter/inbound/api/v1/router": r"_router$",
    "adapter/inbound/api/v1/schema": r"_schema$",
    "adapter/inbound/api/v1/view_model": r"_view_model$",
    "adapter/outbound/mapper": r"_mapper$",
    "adapter/outbound/orm": r"_orm$",
    "adapter/outbound/repository": r"_repository$",
    "domain/constants": None,
    "domain/entities": r"_entity$",
    "domain/strategies": r"_strategy$",
    "domain/vos": r"_vo$",
    "use_cases/dtos": r"_dto$",
    "use_cases/interactors": r"_interactor$",
    "use_cases/ports": r"_(port|use_case)$",
    "tests": r"^test_",
}

# Folders whose files are not class-per-file (FastAPI routers, Pydantic schema/DTO groups, constants, tests).
NO_CLASS_CHECK = {"adapter/inbound/api/v1/router", "adapter/inbound/api/v1/schema", "use_cases/dtos", "domain/constants", "tests"}
NO_CLASS_SUFFIX = re.compile(r"_controller$")

# Inner layers may import only these layers of the same feature (Clean Architecture dependency rule).
ALLOWED_LAYERS = {"domain": {"domain"}, "use_cases": {"domain", "use_cases"}}
FRAMEWORKS = {"fastapi", "starlette", "supabase", "sqlalchemy", "httpx", "requests", "imaplib", "smtplib"}

# File / network I/O belongs to adapter/outbound only. These calls inside domain, use_cases or
# adapter/inbound mean data access must move to a repository behind a port.
IO_CALLS = {"open", "read_csv", "read_excel", "read_json", "read_parquet", "read_text", "read_bytes",
            "write_text", "write_bytes", "to_csv", "to_excel", "savefig", "save"}
NO_IO_PREFIXES = ("domain", "use_cases", "adapter/inbound")
RUN_HINT = re.compile(r"python -m ([\w.]+)|python ((?:backend|frontend)/[\w/.-]+\.py)")


@dataclass
class Report:
    problems: dict[str, list[str]] = field(default_factory=dict)
    warnings: dict[str, list[str]] = field(default_factory=dict)

    def problem(self, section: str, line: str) -> None:
        self.problems.setdefault(section, []).append(line)

    def warn(self, section: str, line: str) -> None:
        self.warnings.setdefault(section, []).append(line)


def load_scaffold() -> ModuleType:
    spec = importlib.util.spec_from_file_location("solaude_clean_scaffold", SCAFFOLD)
    if spec is None or spec.loader is None:
        raise ValueError(f"Cannot load {SCAFFOLD}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def class_name(stem: str) -> str:
    return "".join(part.capitalize() for part in stem.split("_") if part)


def module_parts(root: Path, path: Path) -> list[str]:
    parts = list(path.relative_to(root).with_suffix("").parts)
    return parts[:-1] if parts[-1] == "__init__" else parts


def module_file(root: Path, parts: list[str]) -> Path | None:
    base = root.joinpath(*parts)
    if base.with_suffix(".py").is_file():
        return base.with_suffix(".py")
    if base.is_dir():
        return base / "__init__.py" if (base / "__init__.py").is_file() else base
    return None


def from_backend(root: Path, parts: list[str]) -> list[str]:
    """Absolute imports are written from backend/ (the Vercel deploy root): spokes.x lives at backend/spokes/x."""
    if parts and parts[0] != "backend" and module_file(root / "backend", parts[:1]) is not None:
        return ["backend", *parts]
    return parts


def top_level_names(path: Path) -> set[str] | None:
    """Names a module defines at top level; None when it re-exports with * (cannot tell)."""
    tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
    names: set[str] = set()
    for node in tree.body:
        if isinstance(node, (ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)):
            names.add(node.name)
        elif isinstance(node, (ast.Assign, ast.AnnAssign)):
            targets = node.targets if isinstance(node, ast.Assign) else [node.target]
            for target in targets:
                names.update(n.id for n in ast.walk(target) if isinstance(n, ast.Name))
        elif isinstance(node, (ast.Import, ast.ImportFrom)):
            for alias in node.names:
                if alias.name == "*":
                    return None
                names.add((alias.asname or alias.name).split(".")[0])
    return names


def file_base(node: ast.AST, path: Path) -> Path | None:
    """Evaluate Path(__file__)[.resolve()][.parent...|.parents[N]] statically; None for anything else."""
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id == "Path":
        is_file = len(node.args) == 1 and isinstance(node.args[0], ast.Name) and node.args[0].id == "__file__"
        return path.resolve() if is_file else None
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute) and node.func.attr in {"resolve", "absolute"}:
        return file_base(node.func.value, path)
    if isinstance(node, ast.Attribute) and node.attr == "parent":
        base = file_base(node.value, path)
        return base.parent if base else None
    if (isinstance(node, ast.Subscript) and isinstance(node.value, ast.Attribute) and node.value.attr == "parents"
            and isinstance(node.slice, ast.Constant) and isinstance(node.slice.value, int)):
        base = file_base(node.value.value, path)
        return base.parents[node.slice.value] if base and node.slice.value < len(base.parents) else None
    return None


def data_paths(tree: ast.AST, path: Path) -> list[tuple[int, Path]]:
    """Every `Path(__file__)... / "name"`: the first part right after the base must exist.

    Only the first part is checked ("frontend" of "frontend/public/x"): it proves the parents[N] depth is
    right for the file's current location, while output files that are not generated yet stay allowed.
    """
    found: dict[tuple[int, Path], None] = {}
    for node in ast.walk(tree):
        if not (isinstance(node, ast.BinOp) and isinstance(node.op, ast.Div)):
            continue
        segments: list[str] = []
        current: ast.AST = node
        while isinstance(current, ast.BinOp) and isinstance(current.op, ast.Div):
            if not (isinstance(current.right, ast.Constant) and isinstance(current.right.value, str)):
                segments = []
                break
            segments.insert(0, current.right.value)
            current = current.left
        base = file_base(current, path) if segments else None
        if base is not None:
            found[(node.lineno, base / segments[0].split("/")[0])] = None
    return list(found)


def io_calls(tree: ast.AST) -> list[tuple[int, str]]:
    calls = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Call):
            name = node.func.id if isinstance(node.func, ast.Name) else node.func.attr if isinstance(node.func, ast.Attribute) else ""
            if name in IO_CALLS:
                calls.append((node.lineno, name))
    return calls


def python_files(folder: Path) -> list[Path]:
    return sorted(
        path for path in folder.rglob("*.py") if not IGNORED_DIRS.intersection(path.relative_to(folder).parts)
    )


def audit(root: Path, target: Path, layout: tuple[str, ...], optional: tuple[str, ...] = ()) -> Report:
    report = Report()
    feature = module_parts(root, target)

    def rel(path: Path) -> str:
        return path.relative_to(root).as_posix()

    standard = {Path(*Path(leaf).parts[:i]).as_posix() for leaf in layout for i in range(1, len(Path(leaf).parts) + 1)}
    standard |= set(optional)

    # data/·tests/ exist only when needed: a dataset file, or a test_*.py file.
    for name in optional:
        folder = target / name
        if not folder.is_dir():
            continue
        needed = any(p.is_file() and p.name != "__init__.py" and "__pycache__" not in p.parts for p in folder.rglob("*"))
        if name == "tests":
            needed = any(folder.rglob("test_*.py"))
        if not needed:
            report.warn("필요 없는 폴더", f"{rel(folder)} ({'데이터셋' if name == 'data' else '테스트'} 없음 → 삭제 대상, 필요할 때만 만든다)")

    # 1. Folders: missing __init__.py, non-standard folders.
    for folder in sorted(p for p in target.rglob("*") if p.is_dir()):
        inner = folder.relative_to(target)
        if IGNORED_DIRS.intersection(inner.parts):
            continue
        if not (folder / "__init__.py").is_file():
            report.problem("__init__.py 없음", rel(folder))
        if inner.as_posix() not in standard:
            has_code = any(p.stat().st_size > 0 for p in folder.rglob("*.py") if "__pycache__" not in p.parts)
            label = "코드 있음 → 파일을 표준 폴더로 옮긴다" if has_code else "비어 있음 → 삭제 대상"
            report.warn("표준에 없는 폴더", f"{rel(folder)} ({label})")
    if not (target / "__init__.py").is_file():
        report.problem("__init__.py 없음", rel(target))

    # 2. Files: placement, file name, class name, imports, layer rule.
    for path in python_files(target):
        if path.name == "__init__.py":
            continue
        folder = path.parent.relative_to(target).as_posix()
        stem = path.stem
        source = path.read_text(encoding="utf-8")
        is_empty = not source.strip()
        role = next((dest for pattern, dest in ROLE_RULES if re.search(pattern, stem)), None)

        if folder in FOLDER_NAMES:
            expected = FOLDER_NAMES[folder]
            if expected and not re.search(expected, stem):
                hint = f" → {role}/ 로 옮긴다" if role and role != folder else " → 역할에 맞는 이름으로 바꾸거나 옮긴다"
                report.problem("폴더 이름 규칙 위반", f"{rel(path)}{hint}")
        elif role:
            report.problem("표준 위치가 아닌 파일", f"{rel(path)} → {role}/")
        else:
            report.warn("역할 판단 필요", f"{rel(path)} ({'빈 파일' if is_empty else '코드 있음'})")

        try:
            tree = ast.parse(source, filename=str(path))
        except SyntaxError as error:
            report.problem("문법 오류", f"{rel(path)}:{error.lineno} {error.msg}")
            continue

        classes = {node.name for node in tree.body if isinstance(node, ast.ClassDef)}
        # Only files already in a standard folder; unplaced files are judged first (역할 판단 필요).
        if folder in FOLDER_NAMES and not is_empty and folder not in NO_CLASS_CHECK and not NO_CLASS_SUFFIX.search(stem):
            if class_name(stem) not in classes:
                found = ", ".join(sorted(classes)) or "클래스 없음"
                report.problem("클래스명 불일치", f"{rel(path)}: {class_name(stem)} 기대, 실제 {found}")

        # Code that depends on the file's location: data paths and run hints in comments.
        for lineno, needed in data_paths(tree, path):
            if not needed.exists():
                shown = needed.relative_to(root).as_posix() if needed.is_relative_to(root) else str(needed)
                report.problem("데이터 경로 깨짐", f"{rel(path)}:{lineno} {shown} 없음 → Path(__file__) 단계를 새 위치에 맞게 고친다")
        for lineno, line in enumerate(source.splitlines(), 1):
            for match in RUN_HINT.finditer(line):
                module, script = match.groups()
                # A hint may run from the repo root (backend.x...) or from backend/ (x...): either must resolve.
                # Installed tools (python -m uvicorn, pytest, pip) are not project modules: skip them.
                installed = module and importlib.util.find_spec(module.split(".")[0]) is not None and not (root / module.split(".")[0]).exists()
                if module and module.startswith("backend."):
                    report.problem("실행 안내 경로 깨짐", f"{rel(path)}:{lineno} python -m {module} → backend 폴더에서 실행하도록 backend. 접두어를 뺀다")
                elif module and not installed and not any(module_file(base, module.split(".")) for base in (root, root / "backend")):
                    report.problem("실행 안내 경로 깨짐", f"{rel(path)}:{lineno} python -m {module} → 새 모듈 경로로 고친다")
                if script and not (root / script).exists():
                    report.problem("실행 안내 경로 깨짐", f"{rel(path)}:{lineno} python {script} → 새 파일 경로로 고친다")

        # Inner layers and inbound adapters must not touch files or the network.
        if folder.startswith(NO_IO_PREFIXES):
            for lineno, name in io_calls(tree):
                report.problem("계층 규칙 위반 (파일·네트워크 접근)", f"{rel(path)}:{lineno} {name}() → adapter/outbound/repository로 옮기고 포트로 주입한다")

        source_layer = Path(folder).parts[0] if folder != "." else ""
        package = module_parts(root, path)[:-1]
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                imports = [(alias.name.split("."), [], True) for alias in node.names]
            elif isinstance(node, ast.ImportFrom):
                if node.level:
                    if node.level - 1 >= len(package):
                        report.problem("깨진 import", f"{rel(path)}:{node.lineno} 상대 경로가 프로젝트 밖")
                        continue
                    base = package[: len(package) - (node.level - 1)]
                    parts = base + (node.module.split(".") if node.module else [])
                else:
                    parts = (node.module or "").split(".")
                imports = [(parts, [alias.name for alias in node.names], not node.level)]
            else:
                continue
            for parts, names, absolute in imports:
                if source_layer in ALLOWED_LAYERS and parts[0] in FRAMEWORKS:
                    report.problem("계층 규칙 위반", f"{rel(path)}:{node.lineno} {source_layer}가 프레임워크 {parts[0]} 사용")
                if absolute and parts[0] == "backend":
                    # Vercel deploys backend/ as the root, so a backend package does not exist there.
                    report.problem("깨진 import", f"{rel(path)}:{node.lineno} {'.'.join(parts)} → backend. 접두어를 빼고 {'.'.join(parts[1:])}로 쓴다 (배포 루트가 backend 폴더)")
                    continue
                if absolute:
                    parts = from_backend(root, parts)
                if parts[0] != "backend":
                    continue
                found_file = module_file(root, parts)
                if found_file is None:
                    report.problem("깨진 import", f"{rel(path)}:{node.lineno} {'.'.join(parts)} 없음")
                    continue
                if found_file.is_file() and found_file.suffix == ".py":
                    defined = top_level_names(found_file)
                    for name in names:
                        if defined is not None and name != "*" and name not in defined and module_file(root, parts + [name]) is None:
                            report.problem("깨진 import", f"{rel(path)}:{node.lineno} {'.'.join(parts)}에 {name} 없음")
                if parts[: len(feature)] == feature and len(parts) > len(feature) and source_layer in ALLOWED_LAYERS:
                    target_layer = parts[len(feature)]
                    if target_layer not in ALLOWED_LAYERS[source_layer] and target_layer in {"domain", "use_cases", "adapter"}:
                        report.problem("계층 규칙 위반", f"{rel(path)}:{node.lineno} {source_layer} → {target_layer} 의존")

    # 3. Code outside the feature that imports it (must be updated when files move).
    for path in python_files(root / "backend"):
        if path.is_relative_to(target):
            continue
        try:
            tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
        except (SyntaxError, UnicodeDecodeError):
            continue
        for node in ast.walk(tree):
            module = node.module if isinstance(node, ast.ImportFrom) and node.level == 0 else None
            if module and from_backend(root, module.split("."))[: len(feature)] == feature:
                report.warn("외부 참조 (옮기면 함께 고칠 곳)", f"{rel(path)}:{node.lineno} {module}")
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--target", required=True, help="Existing project-relative feature path under backend/spokes")
    args = parser.parse_args()
    try:
        scaffold = load_scaffold()
        root = scaffold.project_root().resolve(strict=True)
        target = scaffold.resolve_target(root, args.target.replace("\\", "/").strip("/"))
        report = audit(root, target, scaffold.LAYOUT, tuple(getattr(scaffold, "OPTIONAL_DIRS", {})))
    except (ValueError, OSError, SyntaxError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 2

    print(f"Target: {target.relative_to(root).as_posix()}")
    for title, sections in (("문제", report.problems), ("확인 필요", report.warnings)):
        for section, lines in sections.items():
            print(f"\n[{title}] {section} ({len(lines)})")
            for line in lines:
                print(f"  - {line}")
    problem_count = sum(len(lines) for lines in report.problems.values())
    warning_count = sum(len(lines) for lines in report.warnings.values())
    print(f"\nDone: 문제 {problem_count}건, 확인 필요 {warning_count}건")
    return 1 if problem_count else 0


if __name__ == "__main__":
    raise SystemExit(main())

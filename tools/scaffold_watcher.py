"""backend/ 아래에 새로 생긴 빈 .py 파일에 클래스 뼈대를 자동으로 넣는다 (.claude/rules/naming_convention.md)

예: crime_service.py → class CrimeService: / def __init__(self): / pass
제외: *_controller.py, __init__.py, 내용이 있는 파일
실행: 저장소 폴더에서 python tools/scaffold_watcher.py (VS Code는 폴더를 열 때 자동 실행)
"""
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "backend"
SKIP_DIRS = {"__pycache__", ".venv", "venv"}
INTERVAL_SECONDS = 0.5


class ScaffoldWatcher:

    def __init__(self, root: Path = ROOT):
        self.root = root
        # 시작할 때 있던 파일은 건드리지 않고, 그 뒤에 생긴 파일만 채운다
        self.known = set(self._python_files())

    def _python_files(self) -> list[Path]:
        return [
            path for path in self.root.rglob("*.py")
            if not SKIP_DIRS.intersection(path.relative_to(self.root).parts)
        ]

    @staticmethod
    def class_name(path: Path) -> str:
        return "".join(part.capitalize() for part in path.stem.split("_") if part)

    def scaffold(self, path: Path) -> bool:
        if path.name == "__init__.py" or path.stem.endswith("_controller"):
            return False
        if path.stat().st_size > 0:
            return False
        path.write_text(f"class {self.class_name(path)}:\n    def __init__(self):\n        pass\n", encoding="utf-8")
        return True

    def run(self):
        print(f"새 .py 파일 감시 중: {self.root}  (끝내려면 Ctrl+C)")
        while True:
            for path in self._python_files():
                if path in self.known:
                    continue
                self.known.add(path)
                try:
                    if self.scaffold(path):
                        print(f"뼈대 생성: {path.relative_to(self.root)} → {self.class_name(path)}")
                except OSError as error:
                    print(f"뼈대를 넣지 못했습니다: {path} ({error})")
            time.sleep(INTERVAL_SECONDS)


if __name__ == "__main__":
    try:
        ScaffoldWatcher().run()
    except KeyboardInterrupt:
        pass

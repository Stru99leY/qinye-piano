"""One entry point for the Windows build, checks and local release."""
import argparse
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
PYTHON = ROOT / ".venv" / "Scripts" / "python.exe"


def run(*command):
    print("+", *command, flush=True)
    subprocess.run(command, cwd=ROOT, check=True)


def main():
    parser = argparse.ArgumentParser(description="琴页本地工程任务")
    parser.add_argument("task", choices=("setup", "build", "test", "release"))
    task = parser.parse_args().task
    os.environ["PYTHONUTF8"] = "1"
    os.environ.pop("PYTHONOPTIMIZE", None)
    (ROOT / ".build").mkdir(exist_ok=True)
    if task == "setup":
        if not PYTHON.exists():
            run(sys.executable, "-m", "venv", ".venv")
        run(PYTHON, "-m", "pip", "install", "--disable-pip-version-check", "--only-binary=:all:", "-r", "requirements.txt")
        run(PYTHON, "-m", "pip", "check")
        run("npm.cmd", "ci", "--ignore-scripts", "--no-audit", "--no-fund", "--cache", ".build/cache")
        return

    if not PYTHON.is_file():
        raise SystemExit("请先在项目目录运行 python project.py setup")
    for script in ("build.py", "pack.py", "pack_tablet.py"):
        run(PYTHON, script)
    if task == "build":
        return

    run(PYTHON, "tablet.pyz", "--test")
    run("node", "--check", "app.js")
    for suite in ("check", "test", "in-love", "modes", "practice", "import", "discovery", "cloud"):
        run("node", f"tests/{suite}.cjs")
    run("node", "web/package.cjs")
    if task == "release":
        run("node", "print.cjs")
        run(PYTHON, "pdfs.py")
        run(PYTHON, "pack_zip.py")
    print(f"琴页 {task} 完成")


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as exc:
        raise SystemExit(exc.returncode) from exc

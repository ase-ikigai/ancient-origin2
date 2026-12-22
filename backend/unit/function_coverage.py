"""Backend function coverage, which coverage.py records but leaves out of its own totals.
Run from backend/ after the unit tests. As in Jest, a function counts once any of its body has run.
Fails under 95%, like the other three measures."""
import json
import subprocess
import sys

MINIMUM = 95


def main() -> int:
    out = subprocess.run([sys.executable, "-m", "coverage", "json", "-q", "-o", "-"], capture_output=True, text=True, check=True).stdout
    found = [(path, name, f["summary"]) for path, file in json.loads(out)["files"].items() for name, f in file["functions"].items()
             if name and f["summary"]["num_statements"]]
    missed = [f"{path}: {name}" for path, name, s in found if not s["covered_lines"]]
    if not found:
        print("Backend function coverage: no functions found")
        return 1
    percent = 100 * (len(found) - len(missed)) / len(found)
    print(f"Backend function coverage: {percent:.2f}% ({len(found) - len(missed)} of {len(found)})")
    for m in missed:
        print("  never called:", m)
    return int(percent < MINIMUM)


if __name__ == "__main__":
    sys.exit(main())

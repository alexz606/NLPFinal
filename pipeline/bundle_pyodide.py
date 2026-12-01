"""Bundle what the browser's Pyodide worker needs (owner: pyodide-engineer).

    python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site

Writes
  site/pyodide/nltk_data.zip   deterministic zip, entries under ``nltk_data/``:
                               tokenizers/punkt_tab/english/**, corpora/stopwords/english,
                               sentiment/vader_lexicon.zip (sorted, dated 1980-01-01, <= 1 MB)
  site/py/pipeline/*.py        copies of pipeline/{__init__,sections,nltk_features}.py
  site/py/pipeline/files.json  the PY_FILES list; site/worker.mjs and tests/pyodide/smoke.mjs read it,
                               so PY_FILES below is the only place the module list is written down

The worker unpacks the zip into /home/pyodide (giving /home/pyodide/nltk_data/...) and
writes the .py files to /home/pyodide/pipeline/. Never ships the review corpora.
"""
import argparse
import json
import os
import shutil
import sys
import zipfile
from pathlib import Path

MAX_ZIP_BYTES = 1_000_000
ZIP_DATE = (1980, 1, 1, 0, 0, 0)
# (relative path inside nltk_data, is_directory)
DATA_ENTRIES = [
    ("tokenizers/punkt_tab/english", True),
    ("corpora/stopwords/english", False),
    ("sentiment/vader_lexicon.zip", False),
]
# Modules the browser needs (everything nltk_features imports from pipeline/). Single source.
PY_FILES = ["__init__.py", "sections.py", "nltk_features.py"]
MANIFEST = "files.json"
PIPELINE_DIR = Path(__file__).resolve().parent


def collect_files(nltk_data: Path) -> list:
    """Return sorted posix paths (relative to nltk_data) of every file to ship."""
    files = []
    for rel, is_dir in DATA_ENTRIES:
        src = nltk_data / rel
        if is_dir:
            if not src.is_dir():
                raise FileNotFoundError(f"missing NLTK data directory: {src}")
            found = [p for p in src.rglob("*") if p.is_file()]
            if not found:
                raise FileNotFoundError(f"empty NLTK data directory: {src}")
            files.extend(p.relative_to(nltk_data).as_posix() for p in found)
        else:
            if not src.is_file():
                raise FileNotFoundError(f"missing NLTK data file: {src}")
            files.append(rel)
    return sorted(files)


def write_zip(nltk_data: Path, out: Path) -> int:
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(".zip.tmp")
    with zipfile.ZipFile(tmp, "w") as zf:
        for rel in collect_files(nltk_data):
            info = zipfile.ZipInfo("nltk_data/" + rel, date_time=ZIP_DATE)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.create_system = 3  # unix, regardless of build host
            info.external_attr = 0o100644 << 16
            zf.writestr(info, (nltk_data / rel).read_bytes(), compresslevel=9)
    os.replace(tmp, out)
    return out.stat().st_size


def copy_py(site: Path) -> list:
    missing = [f for f in PY_FILES if not (PIPELINE_DIR / f).is_file()]
    if missing:
        raise FileNotFoundError(f"missing pipeline modules: {', '.join(missing)}")
    dest = site / "py" / "pipeline"
    if dest.exists():
        shutil.rmtree(dest)
    dest.mkdir(parents=True)
    for name in PY_FILES:
        shutil.copyfile(PIPELINE_DIR / name, dest / name)
    (dest / MANIFEST).write_text(json.dumps(PY_FILES) + "\n", encoding="utf-8")
    return [dest / f for f in PY_FILES + [MANIFEST]]


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--nltk-data", default=os.environ.get("NLTK_DATA", "nltk_data"))
    ap.add_argument("--site", default="site")
    args = ap.parse_args(argv)
    nltk_data, site = Path(args.nltk_data), Path(args.site)
    out = site / "pyodide" / "nltk_data.zip"
    try:
        size = write_zip(nltk_data, out)
        copied = copy_py(site)
    except FileNotFoundError as e:
        print(f"bundle_pyodide: error: {e}", file=sys.stderr)
        return 1
    print(f"bundle_pyodide: {out}  {size:,} bytes (budget {MAX_ZIP_BYTES:,})")
    for p in copied:
        print(f"bundle_pyodide: {p}  {p.stat().st_size:,} bytes")
    if size > MAX_ZIP_BYTES:
        print(f"bundle_pyodide: error: {out} exceeds {MAX_ZIP_BYTES:,} bytes", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())

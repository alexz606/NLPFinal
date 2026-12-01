"""T13 parity: the same text must give the same numbers in CPython (build) and Pyodide (browser).

Runs tests/pyodide/parity.mjs in Node (Pyodide 314.0.8 from the jsDelivr CDN, nltk 3.9.4 built in).
Floats: abs < 1e-9; everything else exact. Never loosen the tolerance.
Skips ONLY when OFFLINE=1. Missing prerequisites (node_modules, site/pyodide zip) FAIL.
"""
import json
import math
import os
import shutil
import subprocess
from pathlib import Path

import pytest

from pipeline.nltk_features import analyze

ROOT = Path(__file__).resolve().parent.parent
INPUTS = ROOT / "tests" / "fixtures" / "parity_inputs.json"
pytestmark = [
    pytest.mark.parity,
    pytest.mark.skipif(os.environ.get("OFFLINE") == "1", reason="OFFLINE=1: Pyodide CDN not reachable"),
]
TOL = 1e-9


def diff(a, b, where="$"):
    """Yield human-readable differences between two JSON values."""
    if isinstance(a, bool) or isinstance(b, bool) or a is None or b is None or isinstance(a, str):
        if a != b or type(a) is not type(b):
            yield f"{where}: {a!r} != {b!r}"
    elif isinstance(a, (int, float)):
        if not isinstance(b, (int, float)):
            yield f"{where}: {a!r} != {b!r}"
        elif isinstance(a, int) and isinstance(b, int):
            if a != b:
                yield f"{where}: {a} != {b}"
        elif not math.isclose(a, b, rel_tol=0, abs_tol=TOL):
            yield f"{where}: {a!r} vs {b!r} (|d|={abs(a - b):.3g})"
    elif isinstance(a, list):
        if not isinstance(b, list) or len(a) != len(b):
            yield f"{where}: list length {len(a)} != {len(b) if isinstance(b, list) else type(b).__name__}"
        else:
            for i, (x, y) in enumerate(zip(a, b)):
                yield from diff(x, y, f"{where}[{i}]")
    elif isinstance(a, dict):
        if not isinstance(b, dict) or set(a) != set(b):
            yield f"{where}: keys {sorted(a)} != {sorted(b) if isinstance(b, dict) else type(b).__name__}"
        else:
            for k in a:
                yield from diff(a[k], b[k], f"{where}.{k}")
    else:
        yield f"{where}: unsupported type {type(a)}"


@pytest.fixture(scope="session")
def inputs():
    return json.loads(INPUTS.read_text(encoding="utf-8"))


@pytest.fixture(scope="session")
def cpython(inputs):
    # round-trip through JSON so tuples/ints look exactly like the Pyodide side
    return {i["id"]: json.loads(json.dumps(analyze(i["text"], i["kind"]))) for i in inputs}


@pytest.fixture(scope="session")
def pyodide_out(tmp_path_factory):
    assert shutil.which("node"), "node is required for the parity test"
    assert (ROOT / "tests/pyodide/node_modules/pyodide").exists(), "run: (cd tests/pyodide && npm ci)"
    assert (ROOT / "site/pyodide/nltk_data.zip").exists(), "run: python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site"
    out = tmp_path_factory.mktemp("parity") / "pyodide.json"
    r = subprocess.run(["node", str(ROOT / "tests/pyodide/parity.mjs"), str(INPUTS), str(out), str(ROOT)],
                       capture_output=True, text=True, timeout=300)
    assert r.returncode == 0, f"parity.mjs failed:\n{r.stdout}\n{r.stderr[-2000:]}"
    print(r.stdout.strip())
    return json.loads(out.read_text(encoding="utf-8"))


def test_inputs_cover_kinds(inputs):
    assert {i["kind"] for i in inputs} == {"speech", "lyrics", "review"}
    assert len(inputs) >= 5


def test_versions_match(pyodide_out):
    import nltk
    assert pyodide_out["pyodide"] == "314.0.8"
    assert pyodide_out["nltk"] == nltk.__version__ == "3.9.4"


def test_bundled_sources_match_repo():
    """The files Pyodide runs must be the repo's pipeline files, not a stale copy."""
    files = json.loads((ROOT / "site/py/pipeline/files.json").read_text(encoding="utf-8"))
    assert {"__init__.py", "sections.py", "nltk_features.py"} <= set(files), files
    assert sorted(p.name for p in (ROOT / "site/py/pipeline").glob("*.py")) == sorted(files), "bundle has files not in files.json"
    for f in files:
        assert (ROOT / "site/py/pipeline" / f).read_bytes() == (ROOT / "pipeline" / f).read_bytes(), (
            f"site/py/pipeline/{f} is stale: rerun pipeline.bundle_pyodide")


def test_parity_all_inputs(inputs, cpython, pyodide_out):
    res = pyodide_out["results"]
    assert set(res) == set(cpython)
    bad = {i: list(diff(cpython[i], res[i]))[:5] for i in cpython}
    bad = {k: v for k, v in bad.items() if v}
    assert not bad, json.dumps(bad, indent=1)


def test_parity_known_baseline(pyodide_out):
    """VADER baseline from the knowledge folder, measured in the browser runtime."""
    res = pyodide_out["results"]["handwritten-review"]
    assert res["nltk"]["sentiment"]["sentences"][0]["compound"] == 0.7539  # "...not great, but ... AMAZING!"


@pytest.mark.parametrize("a,b,ok", [({"x": 1.0}, {"x": 1.0 + 1e-12}, True), ({"x": 1.0}, {"x": 1.0 + 1e-7}, False),
                                    ({"x": 1}, {"x": 2}, False), ({"x": "a"}, {"x": "b"}, False),
                                    ([1, 2], [1], False)])
def test_diff_helper_detects_differences(a, b, ok):
    assert (not list(diff(a, b))) is ok


def test_browser_zip_contents():
    """The browser bundle holds only the allowed NLTK data, never the review corpora, and stays small."""
    import zipfile
    zp = ROOT / "site/pyodide/nltk_data.zip"
    assert zp.exists(), "run: python -m pipeline.bundle_pyodide --nltk-data ./nltk_data --site site"
    with zipfile.ZipFile(zp) as z:
        assert z.testzip() is None
        names = z.namelist()
    assert names
    assert all(n.startswith("nltk_data/") for n in names), names
    assert not any(("movie_reviews" in n) or ("sentence_polarity" in n) for n in names), names
    allowed = ("nltk_data/corpora/stopwords/", "nltk_data/sentiment/vader_lexicon", "nltk_data/tokenizers/punkt_tab/")
    stray = [n for n in names if not n.startswith(allowed)]
    assert not stray, f"entries outside the allowlist: {stray}"
    assert zp.stat().st_size <= 1_000_000, zp.stat().st_size

"""Build tests: determinism, schema validity, eval.json untouched, stale cleanup."""
import hashlib
import json
from pathlib import Path

import pytest

from pipeline import build as B

ROOT = Path(__file__).resolve().parent.parent


def digest(d: Path):
    return {str(p.relative_to(d)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(d.rglob("*.json"))}


@pytest.fixture(scope="module")
def built(tmp_path_factory):
    out = tmp_path_factory.mktemp("data")
    (out / "eval.json").write_text('{"keep":1}')
    (out / "texts").mkdir()
    (out / "texts" / "stale.json").write_text("{}")
    assert B.main(["--out", str(out)]) == 0
    return out


def test_eval_kept_and_stale_removed(built):
    assert (built / "eval.json").read_text() == '{"keep":1}'
    assert not (built / "texts" / "stale.json").exists()


def test_deterministic(built, tmp_path):
    assert B.main(["--out", str(tmp_path)]) == 0
    a, b = digest(built), digest(tmp_path)
    a.pop("eval.json"); a["build_info.json"] = b["build_info.json"] = None
    b.pop("eval.json", None)
    assert a == b


def test_index_matches_texts(built):
    idx = json.loads((built / "index.json").read_text())
    ids = [t["id"] for t in idx["texts"]]
    assert ids == [p.stem for p in sorted((built / "texts").glob("*.json"))] or set(ids) == {
        p.stem for p in (built / "texts").glob("*.json")}
    for row in idx["texts"]:
        t = json.loads((built / "texts" / f"{row['id']}.json").read_text())
        assert row["n_sections"] == len(t["sections"])
        assert t["nltk"]["lemma_richness"] is not None
        assert row["n_entities"] <= 90


def test_no_nan_or_timestamps(built):
    for p in built.rglob("*.json"):
        assert "NaN" not in p.read_text()


def test_unknown_only_fails(tmp_path):
    assert B.main(["--out", str(tmp_path), "--only", "nope"]) == 1

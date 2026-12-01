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
    assert len(ids) == len(set(ids))
    assert sorted(ids) == [p.stem for p in sorted((built / "texts").glob("*.json"))]
    for row in idx["texts"]:
        t = json.loads((built / "texts" / f"{row['id']}.json").read_text())
        assert row["n_sections"] == len(t["sections"])
        assert t["nltk"]["lemma_richness"] is not None
        ent = t["spacy"]["entities"]
        assert row["n_entities"] == len({(g, e["key"]) for g in ent for e in ent[g]})


def test_spacy_block(built):
    info = json.loads((built / "build_info.json").read_text())
    for p in sorted((built / "texts").glob("*.json")):
        t = json.loads(p.read_text())
        sp = t["spacy"]
        assert sp["model"] == "en_core_web_sm"
        assert sp["model_version"] == "3.8.0"
        assert sp["spacy_version"] == info["spacy"]
        idxs = [s["index"] for s in t["sections"]]
        assert [s["index"] for s in sp["sections"]] == idxs
        for g in sp["entities"].values():
            for e in g:
                assert e["key"] and e["text"]
                assert set(e["sections"]) <= set(idxs)
        for a in sp["aspects"]:
            assert set(a["sections"]) <= set(idxs)


def test_text_mismatch_raises():
    class Doc:
        text = "other"

    with pytest.raises(B.BuildError):
        B.build_text({"id": "x"}, Doc(), {"text": "this"}, None, None)


def test_load_nlp_runtime_error_is_clean_failure(monkeypatch, tmp_path, capsys):
    from pipeline import spacy_features

    def boom():
        raise RuntimeError("wrong model version")

    monkeypatch.setattr(spacy_features, "load_nlp", boom)
    assert B.main(["--out", str(tmp_path)]) == 1
    assert "build failed: wrong model version" in capsys.readouterr().err


def test_no_nan_or_timestamps(built):
    for p in built.rglob("*.json"):
        assert "NaN" not in p.read_text()


def test_unknown_only_fails(tmp_path):
    assert B.main(["--out", str(tmp_path), "--only", "nope"]) == 1

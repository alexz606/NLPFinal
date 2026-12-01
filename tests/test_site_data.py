"""T13 contract tests: the REAL generated site/data/ against schema/*.schema.json.

Needs: python -m pipeline.build --out site/data (and pipeline.evaluate for eval.json).
Missing generated data FAILS (not skips): the build is a prerequisite of the suite,
except eval.json which is produced by a separate command and is reported explicitly.
"""
import json
import re
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "site" / "data"
SCHEMA = ROOT / "schema"
EXPECTED_N = 13
GROUPS = {"speeches": 5, "songs": 4, "reviews": 4}


def load(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def validator(name):
    s = load(SCHEMA / f"{name}.schema.json")
    Draft202012Validator.check_schema(s)
    assert s["$schema"] == "https://json-schema.org/draft/2020-12/schema"
    return Draft202012Validator(s)


def errs(name, doc):
    return [f"{list(e.path)}: {e.message}" for e in validator(name).iter_errors(doc)][:5]


@pytest.fixture(scope="module")
def index():
    assert (DATA / "index.json").exists(), "run: python -m pipeline.build --out site/data"
    return load(DATA / "index.json")


TEXT_PATHS = sorted((DATA / "texts").glob("*.json"))


def test_text_files_exist():
    assert len(TEXT_PATHS) == EXPECTED_N, [p.name for p in TEXT_PATHS]


def test_index_valid(index):
    assert errs("index", index) == []
    assert index["schema_version"] == "1.0.0"


def test_index_matches_texts(index):
    ids = [t["id"] for t in index["texts"]]
    assert len(ids) == len(set(ids)) == EXPECTED_N
    assert sorted(ids) == sorted(p.stem for p in TEXT_PATHS)
    counts = {}
    for t in index["texts"]:
        counts[t["group"]] = counts.get(t["group"], 0) + 1
        assert re.fullmatch(r"[a-z0-9-]+", t["id"])
    assert counts == GROUPS
    assert {g["id"] for g in index["groups"]} == set(GROUPS)


@pytest.mark.parametrize("path", TEXT_PATHS, ids=lambda p: p.stem)
def test_text_valid(path):
    assert errs("text", load(path)) == []


@pytest.mark.parametrize("path", TEXT_PATHS, ids=lambda p: p.stem)
def test_text_semantics(path, index):
    d = load(path)
    assert d["id"] == path.stem
    # offset invariant
    text = d["text"]
    for s in d["sections"]:
        assert 0 <= s["char_start"] < s["char_end"] <= len(text)
        for se in s["sentences"]:
            assert text[se["char_start"]:se["char_end"]] == se["text"]
            assert s["char_start"] <= se["char_start"] and se["char_end"] <= s["char_end"]
    # sentence indexes global, 0-based, contiguous
    sent_idx = [se["index"] for s in d["sections"] for se in s["sentences"]]
    assert sent_idx == list(range(len(sent_idx)))
    assert [s["index"] for s in d["sections"]] == list(range(len(d["sections"])))
    n = d["nltk"]
    assert n["nltk_version"] == "3.9.4"
    assert n["counts"]["n_sentences"] == len(sent_idx) == len(n["sentiment"]["sentences"])
    assert len(n["sentiment"]["sections"]) == len(d["sections"])
    assert len(n["top_words"]) <= 25
    for x in n["sentiment"]["sentences"]:
        assert -1 <= x["compound"] <= 1
        assert x["label"] == ("positive" if x["compound"] >= 0.05 else "negative" if x["compound"] <= -0.05 else "neutral")
    # index row agrees with the detail file
    row = next(t for t in index["texts"] if t["id"] == d["id"])
    assert row["n_sentences"] == n["counts"]["n_sentences"]
    assert row["n_words"] == n["counts"]["n_words"]
    assert row["n_sections"] == len(d["sections"])
    assert row["compound_mean"] == n["sentiment"]["compound_mean"]
    assert row["sentiment_label"] == n["sentiment"]["label"]
    assert row["mattr"] == n["richness"]["overall"]["mattr"]
    # build side fills spaCy and lemma richness (live mode has both null)
    assert d["spacy"] is not None and n["lemma_richness"] is not None
    assert d["source"] is not None and d["source"]["license"]


def test_spacy_section_indexes_in_range():
    for p in TEXT_PATHS:
        d = load(p)
        k = len(d["sections"])
        sp = d["spacy"]
        for grp in sp["entities"].values():
            for e in grp:
                assert all(0 <= i < k for i in e["sections"]), (p.stem, e["key"])


def test_build_info():
    b = load(DATA / "build_info.json")
    assert errs("build_info", b) == []
    assert b["n_texts"] == EXPECTED_N and b["nltk"] == "3.9.4" and b["pyodide"] == "314.0.8"


def test_no_nan_or_timestamps_and_sorted_keys():
    for p in [DATA / "index.json", *TEXT_PATHS]:
        raw = p.read_text(encoding="utf-8")
        assert "NaN" not in raw and "Infinity" not in raw
        doc = json.loads(raw)
        assert list(doc) == sorted(doc), f"{p.name}: top-level keys not sorted"


def test_size_budgets():
    assert (DATA / "index.json").stat().st_size <= 100 * 1024
    for p in TEXT_PATHS:
        assert p.stat().st_size <= 80 * 1024, p.name
    total = sum(f.stat().st_size for f in DATA.rglob("*") if f.is_file())
    assert total <= 5 * 1024 * 1024


def test_eval_json():
    p = DATA / "eval.json"
    if not p.exists():
        pytest.fail("site/data/eval.json missing: run python -m pipeline.evaluate --out site/data/eval.json")
    e = load(p)
    assert errs("eval", e) == []
    ids = [r["id"] for r in e["results"]]
    assert ids == ["reviews_sample_document", "reviews_sample_sentence_mean", "reviews_full_document",
                   "reviews_full_sentence_mean", "sentence_polarity_full"]
    assert e["headline"] in ids
    byid = {r["id"]: r for r in e["results"]}
    # 0.638: evaluate.py scores the whole review on detokenized text (knowledge baseline 0.635 was on raw text; within the 0.01 gate)
    assert byid["reviews_full_document"]["accuracy"] == pytest.approx(0.638, abs=0.0005)
    assert byid["sentence_polarity_full"]["accuracy"] == pytest.approx(0.612, abs=0.0005)
    assert byid["reviews_full_sentence_mean"]["accuracy"] == pytest.approx(0.679, abs=0.02)
    for r in e["results"]:
        m = r["confusion"]["matrix"]
        assert sum(map(sum, m)) == r["n"]
        assert r["accuracy"] == pytest.approx((m[0][0] + m[1][1]) / r["n"], abs=0.001)
    assert len(e["errors"]) <= 8
    assert [x["fileid"] for x in e["errors"]] == sorted(x["fileid"] for x in e["errors"])

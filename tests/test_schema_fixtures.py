"""T4: every fixture validates against its schema; mutated copies are rejected."""
import copy
import json
from pathlib import Path

import pytest
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parent.parent
FIX = ROOT / "tests" / "fixtures"
SITE = FIX / "site_data"


def load(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def validator(name):
    schema = load(ROOT / "schema" / f"{name}.schema.json")
    Draft202012Validator.check_schema(schema)
    return Draft202012Validator(schema)


TEXT_FILES = [FIX / "text_fixture.json", FIX / "live_fixture.json", *sorted((SITE / "texts").glob("*.json"))]
CASES = [("index", SITE / "index.json"), ("eval", SITE / "eval.json"), ("build_info", SITE / "build_info.json")] + [
    ("text", p) for p in TEXT_FILES
]


@pytest.mark.parametrize("name,path", CASES, ids=lambda v: v.name if isinstance(v, Path) else v)
def test_fixture_valid(name, path):
    errors = sorted(validator(name).iter_errors(load(path)), key=lambda e: list(e.path))
    assert not errors, [f"{list(e.path)}: {e.message}" for e in errors[:5]]


def test_fixture_set():
    assert len(list((SITE / "texts").glob("*.json"))) == 3
    kinds = {load(p)["kind"] for p in (SITE / "texts").glob("*.json")}
    assert kinds == {"speech", "lyrics", "review"}
    assert len(load(FIX / "text_fixture.json")["sections"]) >= 3
    live = load(FIX / "live_fixture.json")
    assert live["spacy"] is None and live["source"] is None and live["nltk"]["lemma_richness"] is None


@pytest.mark.parametrize("p", TEXT_FILES, ids=lambda p: p.name)
def test_offsets_and_indexes(p):
    d = load(p)
    n = 0
    for s in d["sections"]:
        assert d["text"][s["char_start"]:s["char_end"]]
        for x in s["sentences"]:
            assert d["text"][x["char_start"]:x["char_end"]] == x["text"]
            assert x["index"] == n
            n += 1
    assert d["nltk"]["counts"]["n_sentences"] == n == len(d["nltk"]["sentiment"]["sentences"])
    assert len(d["nltk"]["sentiment"]["sections"]) == len(d["sections"]) == len(d["nltk"]["richness"]["sections"])


def test_index_matches_texts():
    idx = load(SITE / "index.json")
    for t in idx["texts"]:
        d = load(SITE / "texts" / f"{t['id']}.json")
        assert t["n_words"] == d["nltk"]["counts"]["n_words"]
        assert t["compound_mean"] == d["nltk"]["sentiment"]["compound_mean"]
        assert t["n_sections"] == len(d["sections"])


def test_eval_matrix_consistent():
    for r in load(SITE / "eval.json")["results"]:
        m = r["confusion"]["matrix"]
        assert sum(map(sum, m)) == r["n"]
        assert r["accuracy"] == pytest.approx((m[0][0] + m[1][1]) / r["n"], abs=5e-4)


def _mutations():
    def extra_top(d): d["bogus"] = 1
    def extra_nested(d): d["nltk"]["counts"]["bogus"] = 1
    def no_nltk(d): del d["nltk"]
    def no_spacy_key(d): del d["spacy"]
    def bad_version(d): d["schema_version"] = "9"
    def bad_compound(d): d["nltk"]["sentiment"]["compound_mean"] = 1.5
    def bad_label(d): d["nltk"]["sentiment"]["label"] = "good"
    return [extra_top, extra_nested, no_nltk, no_spacy_key, bad_version, bad_compound, bad_label]


@pytest.mark.parametrize("mut", _mutations(), ids=lambda f: f.__name__)
@pytest.mark.parametrize("p", [FIX / "text_fixture.json", FIX / "live_fixture.json"], ids=lambda p: p.name)
def test_text_mutation_rejected(p, mut):
    d = copy.deepcopy(load(p))
    mut(d)
    assert list(validator("text").iter_errors(d))


def test_spacy_block_required_shape():
    d = load(FIX / "text_fixture.json")
    del d["spacy"]["entities"]["people"]
    assert list(validator("text").iter_errors(d))


def test_other_schemas_reject_extras():
    for name, p in [("index", SITE / "index.json"), ("eval", SITE / "eval.json"), ("build_info", SITE / "build_info.json")]:
        d = load(p)
        d["bogus"] = 1
        assert list(validator(name).iter_errors(d)), name

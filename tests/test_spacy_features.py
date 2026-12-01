"""Tests for pipeline/spacy_features.py (build-time spaCy; needs en_core_web_sm 3.8.0)."""
import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from pipeline import spacy_features as sf  # noqa: E402

AMAZING = ("Amazing grace! How sweet the sound\nThat saved a wretch like me!\n\n"
           "The Lord has promised good to me,\nHis Word my hope secures.\n\n"
           "Amazing grace has brought me safe thus far.")
SPEECH = ("My fellow Americans, America will not fail.\n\n"
          "We honor Abraham Lincoln and the Union. In Gettysburg and Normandy we learned this. "
          "The United States and the United Nations stand together.\n\n"
          "She said it to me. I love it. It is free.")


@pytest.fixture(scope="session")
def nlp():
    return sf.load_nlp()


def paragraph_sections(text):
    out, pos = [], 0
    for i, para in enumerate(text.split("\n\n")):
        start = text.index(para, pos)
        out.append({"index": i, "char_start": start, "char_end": start + len(para)})
        pos = start + len(para)
    return out


def run(nlp, text):
    return sf.extract(nlp(text), paragraph_sections(text))


def test_load_nlp_pins_model_and_ruler_before_ner(nlp):
    assert nlp.meta["version"] == "3.8.0"
    assert nlp.pipe_names.index("entity_ruler") == nlp.pipe_names.index("ner") - 1


def test_patterns_file_has_ids_and_enough_patterns():
    lines = [json.loads(x) for x in (ROOT / "pipeline" / "entity_patterns.jsonl").read_text().splitlines() if x]
    assert len(lines) >= 15
    assert all(p.get("id") and p.get("label") and p.get("pattern") for p in lines)


def test_block_shape(nlp):
    r = run(nlp, SPEECH)
    assert set(r) == {"spacy_version", "model", "model_version", "entities", "noun_phrases", "aspects", "sections"}
    assert r["spacy_version"] == "3.8.18" and r["model"] == "en_core_web_sm" and r["model_version"] == "3.8.0"
    assert set(r["entities"]) == {"people", "places", "groups"}
    assert [s["index"] for s in r["sections"]] == [0, 1, 2]
    json.dumps(r, allow_nan=False)


def test_ruler_entities_have_source_ruler_and_map_to_sections(nlp):
    r = run(nlp, SPEECH)
    places = {e["key"]: e for e in r["entities"]["places"]}
    for key in ("america", "gettysburg", "normandy", "united states"):
        assert places[key]["source"] == "ruler"
    assert places["america"]["sections"] == [0]
    assert places["gettysburg"]["sections"] == [1]
    assert places["america"]["label"] == "GPE"
    groups = {e["key"]: e for e in r["entities"]["groups"]}
    assert groups["americans"]["label"] == "NORP" and groups["americans"]["sections"] == [0]
    assert groups["united nations"]["label"] == "ORG"


def test_model_entities_have_source_model(nlp):
    r = run(nlp, "Barack Obama met Angela Merkel in Berlin.")
    people = r["entities"]["people"]
    assert people and all(p["source"] == "model" for p in people)


def test_entity_key_strips_the_and_aggregates(nlp):
    r = run(nlp, "The Union held. The Union won. Union forces marched.")
    assert [e["key"] for e in r["entities"]["places"]].count("union") == 1
    union = next(e for e in r["entities"]["places"] if e["key"] == "union")
    assert union["text"] == "Union" and union["count"] >= 2


def test_section_counts_are_mentions(nlp):
    r = run(nlp, SPEECH)
    s0, s1 = r["sections"][0], r["sections"][1]
    assert s0["groups"] >= 1 and s0["places"] >= 1
    assert s1["places"] >= 3
    ent_total = sum(e["count"] for g in r["entities"].values() for e in g)
    assert ent_total == sum(s["people"] + s["places"] + s["groups"] for s in r["sections"])


def test_blocklist_drops_known_false_positive():
    assert "fellow-citizens" in sf.ENTITY_BLOCKLIST


def test_noun_phrases_drop_pronouns_and_determiners(nlp):
    r = run(nlp, SPEECH)
    texts = [n["text"] for n in r["noun_phrases"]]
    assert not set(texts) & {"she", "me", "i", "it"}
    assert all(t == t.lower() and not t.split()[0] in {"the", "a", "my", "his"} for t in texts)
    assert "fellow americans" in texts or "americans" in texts
    fa = next(n for n in r["noun_phrases"] if n["text"] in ("fellow americans", "americans"))
    assert fa["sections"] == [0] and fa["count"] >= 1


def test_aspect_amazing_grace(nlp):
    r = run(nlp, AMAZING)
    grace = next(a for a in r["aspects"] if a["aspect"] == "grace")
    assert grace["phrase"] == "amazing grace"
    assert grace["modifiers"] == [{"word": "amazing", "count": 2}]
    assert grace["count"] == 2 and grace["sections"] == [0, 2]


def test_aspect_from_copular_adjective(nlp):
    r = run(nlp, "The battery is excellent. The battery life is long.")
    aspects = {a["aspect"]: a for a in r["aspects"]}
    assert "excellent" in [m["word"] for m in aspects["battery"]["modifiers"]]


def test_aspect_compound_and_free_people(nlp):
    r = run(nlp, "We are a free people. Free people build strong nations.")
    phrases = {a["phrase"] for a in r["aspects"]}
    assert "free people" in phrases


def test_caps_and_sort_order(nlp):
    words = [f"Zed{chr(97 + i % 26)}{chr(97 + i // 26)}" for i in range(60)]
    text = " ".join(f"big {w.lower()} and good {w.lower()}s." for w in words)
    r = run(nlp, text)
    assert len(r["noun_phrases"]) <= 25 and len(r["aspects"]) <= 20
    for key, field in ((r["noun_phrases"], "text"), (r["aspects"], "aspect")):
        order = [(-x["count"], x[field]) for x in key]
        assert order == sorted(order)
    for g in r["entities"].values():
        assert len(g) <= 30
        order = [(-x["count"], x["key"]) for x in g]
        assert order == sorted(order)


def test_entity_cap_30(nlp):
    names = ["Paris", "London", "Berlin", "Madrid", "Rome", "Vienna", "Oslo", "Lisbon", "Dublin", "Athens",
             "Moscow", "Warsaw", "Prague", "Budapest", "Bern", "Cairo", "Tokyo", "Seoul", "Beijing", "Delhi",
             "Lima", "Quito", "Bogota", "Havana", "Ottawa", "Texas", "Ohio", "Utah", "Iowa", "Maine",
             "Nevada", "Oregon", "Idaho", "Alaska", "Kansas"]
    r = run(nlp, "He flew to " + ", ".join(names) + ".")
    assert len(r["entities"]["places"]) <= 30


def test_lemmas_lowercase_alpha_with_stopwords(nlp):
    out = sf.lemmas(nlp("The dogs were running, in 2 parks!"))
    assert out[:2] == ["the", "dog"] and "run" in out and "be" in out
    assert all(x.isalpha() and x == x.lower() for x in out)
    assert "2" not in out


def test_empty_and_no_sections(nlp):
    r = sf.extract(nlp("Hello."), [])
    assert r["sections"] == [] and r["entities"] == {"people": [], "places": [], "groups": []}


def test_deterministic(nlp):
    assert run(nlp, SPEECH) == run(nlp, SPEECH)


def test_inaugural_kennedy_demo(nlp):
    nltk = pytest.importorskip("nltk")
    try:
        from nltk.corpus import inaugural
        text = inaugural.raw("1961-Kennedy.txt")
    except LookupError:
        pytest.skip("inaugural corpus not available (set NLTK_DATA)")
    r = sf.extract(nlp(text), [{"index": 0, "char_start": 0, "char_end": len(text)}])
    for g in ("people", "places", "groups"):
        assert r["entities"][g]
    assert r["noun_phrases"] and r["aspects"]
    assert "americans" in {e["key"] for e in r["entities"]["groups"]}

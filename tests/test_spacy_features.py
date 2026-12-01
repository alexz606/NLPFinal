"""Tests for pipeline/spacy_features.py (build-time spaCy; needs en_core_web_sm 3.8.0)."""
import json
import os
import subprocess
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
    assert len(lines) >= 6
    assert all(p.get("id") and p.get("label") and p.get("pattern") for p in lines)


def test_block_shape(nlp):
    r = run(nlp, SPEECH)
    assert set(r) == {"spacy_version", "model", "model_version", "entities", "noun_phrases", "aspects", "sections"}
    assert r["spacy_version"] == "3.8.18" and r["model"] == "en_core_web_sm" and r["model_version"] == "3.8.0"
    assert set(r["entities"]) == {"people", "places", "groups"}
    assert [s["index"] for s in r["sections"]] == [0, 1, 2]
    json.dumps(r, allow_nan=False)


PATTERN_EXAMPLES = {   # every pattern id must fire on its example (catches dead patterns)
    "the-union": "The Union held firm.",
    "united-states": "The United States is large.",
    "khe-sahn": "We remember Khe Sahn.",
    "normandy": "They landed at Normandy.",
    "god": "We trust in God.",
    "the-lord": "The Lord has promised good to me.",
    "reese-witherspoon": "tracy flick (reese witherspoon) is great.",
}


def test_every_pattern_fires_on_its_example(nlp):
    ids = {json.loads(x)["id"] for x in (ROOT / "pipeline" / "entity_patterns.jsonl").read_text().splitlines() if x}
    assert ids == set(PATTERN_EXAMPLES)
    for pid, text in PATTERN_EXAMPLES.items():
        assert pid in {e.ent_id_ for e in nlp(text).ents}, pid


def test_ruler_entities_have_source_ruler_and_map_to_sections(nlp):
    r = run(nlp, SPEECH)
    places = {e["key"]: e for e in r["entities"]["places"]}
    for key in ("gettysburg", "normandy", "united states"):
        assert key in places
    assert places["normandy"]["source"] == "ruler" and places["united states"]["source"] == "ruler"
    assert places["normandy"]["sections"] == [1] and places["normandy"]["label"] == "GPE"
    groups = {e["key"]: e for e in r["entities"]["groups"]}
    assert groups["united nations"]["label"] == "ORG"


@pytest.mark.parametrize("text,whole", [
    ("The Soviet Union and the European Union met.", ["soviet union", "european union"]),
    ("He drove through West Virginia.", ["west virginia"]),
    ("We saw Lord Nelson at sea.", ["nelson"]),
])
def test_ruler_does_not_clip_longer_names(nlp, text, whole):
    keys = {e["key"] for g in run(nlp, text)["entities"].values() for e in g}
    assert set(whole) <= keys and not keys & {"union", "west", "lord", "soviet", "european"}


def test_the_union_and_the_lord_still_match(nlp):
    r = run(nlp, "The Union held. The Lord has promised good to me.")
    assert "union" in {e["key"] for e in r["entities"]["places"]}
    assert "lord" in {e["key"] for e in r["entities"]["people"]}


@pytest.mark.parametrize("raw,clean", [
    ("Stan Winston's", "Stan Winston"), ("Martin Childs'", "Martin Childs"),
    ("Tracy Flick (Reese Witherspoon", "Tracy Flick"), ("Flick)", "Flick"),
    ("(Reese", "Reese"), ("Tracy (Flick)", "Tracy (Flick)"), ("Joe  Gould\u2019s", "Joe Gould"),
])
def test_clean_entity(raw, clean):
    assert sf._clean_entity(raw) == clean


def test_possessive_and_bracket_keys_in_extract(nlp):
    r = run(nlp, "We loved Stan Winston's work. Stan Winston was great.")
    keys = [e["key"] for e in r["entities"]["people"]]
    assert keys.count("stan winston") == 1 and not any("'" in k for k in keys)


def test_label_override_and_states_alias(nlp):
    r = run(nlp, "baldwin was good. campbell was better.")
    people = {e["key"] for e in r["entities"]["people"]}
    assert {"baldwin", "campbell"} <= people
    r = run(nlp, "The United States grew. Across the States we built roads.")
    places = {e["key"]: e for e in r["entities"]["places"]}
    assert "states" not in places and places["united states"]["count"] >= 2


def test_per_section_counts_use_winning_label(nlp):
    r = run(nlp, SPEECH)
    for g in ("people", "places", "groups"):
        assert sum(s[g] for s in r["sections"]) == sum(e["count"] for e in r["entities"][g])


def test_model_entities_have_source_model(nlp):
    r = run(nlp, "Barack Obama met Angela Merkel in Berlin.")
    people = r["entities"]["people"]
    assert people and all(p["source"] == "model" for p in people)


def test_entity_key_strips_the_and_aggregates(nlp):
    r = run(nlp, "The Union held. The Union won. The Union marched.")
    assert [e["key"] for e in r["entities"]["places"]].count("union") == 1
    union = next(e for e in r["entities"]["places"] if e["key"] == "union")
    assert union["text"] == "Union" and union["count"] == 3


def test_section_counts_are_mentions(nlp):
    r = run(nlp, SPEECH)
    s0, s1 = r["sections"][0], r["sections"][1]
    assert s0["groups"] >= 1 and s0["places"] >= 1
    assert s1["places"] >= 3
    ent_total = sum(e["count"] for g in r["entities"].values() for e in g)
    assert ent_total == sum(s["people"] + s["places"] + s["groups"] for s in r["sections"])


def _keys(r):
    return {e["key"] for g in r["entities"].values() for e in g}


def test_blocklist_behaviour(nlp, monkeypatch):
    text = "Fellow-citizens, we meet. The critique was harsh and the gore was awful."
    assert not _keys(run(nlp, text)) & {"fellow-citizens", "critique", "gore"}
    # with an empty blocklist the filter must be what hides them
    seen = set()
    for t in ("Fellow-citizens, we meet.", "The critique was harsh.", "The gore was awful."):
        monkeypatch.setattr(sf, "ENTITY_BLOCKLIST", {})
        seen |= _keys(run(nlp, t))
    assert seen & {"fellow-citizens", "critique", "gore"}


def test_blocklist_entries_have_provenance():
    assert all(isinstance(v, str) and v for v in sf.ENTITY_BLOCKLIST.values())


def test_unsorted_sections_are_handled(nlp):
    text = "Paris is big. London is big too."
    secs = [{"index": 1, "char_start": 14, "char_end": 32}, {"index": 0, "char_start": 0, "char_end": 13}]
    r = sf.extract(nlp(text), secs)
    by = {e["key"]: e["sections"] for e in r["entities"]["places"]}
    assert by["paris"] == [0] and by["london"] == [1]
    assert [s["index"] for s in r["sections"]] == [1, 0]     # output keeps input order


def _validator():
    jsonschema = pytest.importorskip("jsonschema")
    schema = json.loads((ROOT / "schema" / "text.schema.json").read_text())
    defs = schema["$defs"]
    return jsonschema.Draft202012Validator({**defs["spacy"], "$defs": defs})


@pytest.mark.parametrize("text", ["", "Hi.", SPEECH, AMAZING])
def test_extract_validates_against_schema(nlp, text):
    v = _validator()
    for secs in (paragraph_sections(text) if text else [], [{"index": 0, "char_start": 0, "char_end": len(text)}], []):
        v.validate(sf.extract(nlp(text), secs))


def test_aspect_nits(nlp):
    r = run(nlp, "A man named Mary Kelly lived there. The grace giving doth flow.")
    phrases = {a["phrase"] for a in r["aspects"]}
    assert "named mary kelly" not in phrases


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
    assert len(r["entities"]["places"]) == 30


def test_lemmas_lowercase_alpha_with_stopwords(nlp):
    out = sf.lemmas(nlp("The dogs were running, in 2 parks!"))
    assert out[:2] == ["the", "dog"] and "run" in out and "be" in out
    assert all(x.isalpha() and x == x.lower() for x in out)
    assert "2" not in out


def test_empty_and_no_sections(nlp):
    empty = {"people": [], "places": [], "groups": []}
    for text, secs in (("Hello.", []), ("", []), ("", [{"index": 0, "char_start": 0, "char_end": 0}])):
        r = sf.extract(nlp(text), secs)
        assert r["entities"] == empty and len(r["sections"]) == len(secs)


def test_deterministic(nlp):
    assert run(nlp, SPEECH) == run(nlp, SPEECH)


def test_deterministic_across_hash_seeds():
    code = ("import json,sys; sys.path.insert(0, %r); from pipeline import spacy_features as sf\n"
            "nlp = sf.load_nlp(); t = %r\n"
            "secs = [{'index': 0, 'char_start': 0, 'char_end': len(t)}]\n"
            "print(json.dumps(sf.extract(nlp(t), secs), sort_keys=True))" % (str(ROOT), SPEECH))
    outs = []
    for seed in ("1", "2"):
        env = {**os.environ, "PYTHONHASHSEED": seed}
        outs.append(subprocess.run([sys.executable, "-c", code], env=env, capture_output=True,
                                   text=True, check=True, cwd=ROOT).stdout)
    assert outs[0] == outs[1] and outs[0].strip()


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

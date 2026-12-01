"""Build-time spaCy features: entities, noun phrases, aspects, lemmas.

Runs only in the Netlify build (spaCy has no browser build).  Pinned model:
en_core_web_sm 3.8.0.  Nothing here is imported by the NLTK/Pyodide code.
"""
from __future__ import annotations

import bisect
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

import spacy

MODEL_NAME = "en_core_web_sm"
MODEL_VERSION = "3.8.0"
PATTERNS_PATH = Path(__file__).with_name("entity_patterns.jsonl")

GROUPS = {
    "PERSON": "people",
    "GPE": "places", "LOC": "places", "FAC": "places",
    "NORP": "groups", "ORG": "groups",
}
CAPS = {"entities": 30, "noun_phrases": 25, "aspects": 20}
MAX_MODIFIERS = 5
COPULAS = {"be", "seem", "become", "remain", "look", "feel", "sound"}

# Systematic false positives of the small model on our texts (the ruler can
# add entities but cannot delete them).  Keys are normalised entity keys and
# the value is where it was seen.  Blocking is by exact key, so a genuine
# entity that is spelled the same (e.g. an ORG called "Government", or Al Gore
# as "gore") is hidden too; that trade-off is accepted for this corpus.
ENTITY_BLOCKLIST = {
    "fellow-citizens": "1789 salutation tagged ORG",
    "human race": "1789 ORG",
    "presidential": "1865 ORG",
    "government": "generic noun tagged ORG",
    "nation": "generic noun tagged ORG",
    "hemisphere": "1961 ORG",
    "divided": "1961 PERSON",
    "speaker": "title, not a name",
    "chief justice": "title, not a name",
    "north and south, east": "1961 run-on GPE",
    "north and south": "1865 LOC, weak",
    "west": "1961/2009 LOC, weak (West Virginia etc. keep their own key)",
    "nourish": "2009 NORP",
    "pilgrim feet": "America the Beautiful PERSON",
    "shield": "Amazing Grace ORG",
    "critique": "review cv000-29416 PERSON (common noun)",
    "creepy": "review cv000-29590 NORP (adjective)",
    "gore": "reviews PERSON (violence, not Al Gore)",
    "bee": "review cv001-18431 ORG (spelling bee)",
    "republican": "1789 NORP, lowercase adjective",
}

# Single-token surnames the model labels wrongly in lowercase reviews.
LABEL_OVERRIDES = {"baldwin": "PERSON", "campbell": "PERSON", "reese": "PERSON"}
# Fragments that duplicate a fuller key.
KEY_ALIASES = {"states": "united states"}

def load_nlp() -> "spacy.language.Language":
    """en_core_web_sm with an entity_ruler placed before ``ner``."""
    nlp = spacy.load(MODEL_NAME)   # MODEL_VERSION must match requirements.txt
    if nlp.meta["version"] != MODEL_VERSION:
        raise RuntimeError(
            f"{MODEL_NAME} {nlp.meta['version']} loaded; pinned version is {MODEL_VERSION}")
    ruler = nlp.add_pipe("entity_ruler", before="ner", config={"validate": True})
    ruler.from_disk(str(PATTERNS_PATH))
    return nlp


def lemmas(doc) -> list[str]:
    """Lowercase alphabetic lemmas (stopwords kept, punctuation/space dropped)."""
    out = []
    for t in doc:
        if t.is_punct or t.is_space:
            continue
        lemma = t.lemma_.lower()
        if lemma.isalpha():
            out.append(lemma)
    return out


# ---------------------------------------------------------------- helpers
def _section_finder(sections: list[dict]):
    """Map a char offset to a section index.  Sections are sorted by
    char_start first; text before the first start (or in a gap) belongs to the
    previous section, or to the first one."""
    ordered = sorted(sections, key=lambda s: s["char_start"])
    starts = [s["char_start"] for s in ordered]

    def find(char: int):
        if not ordered:
            return None
        i = bisect.bisect_right(starts, char) - 1
        return ordered[max(i, 0)]["index"]
    return find


def _norm_key(text: str) -> str:
    key = re.sub(r"\s+", " ", text).strip().lower()
    if key.startswith("the "):
        key = key[4:]
    return key


def _clean(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def _strip_brackets(text: str) -> str:
    """Cut an entity span at its first unbalanced bracket.  An unbalanced
    closer ends the span; an unbalanced opener keeps the part before it."""
    stack = []
    for i, ch in enumerate(text):
        if ch in "([{":
            stack.append(i)
        elif ch in ")]}":
            if not stack:
                return text[:i]
            stack.pop()
    if stack:
        head = text[:stack[0]]
        return head if head.strip() else text[stack[0] + 1:]
    return text


def _clean_entity(text: str) -> str:
    """Whitespace-normalised span without possessive 's / s' or stray brackets."""
    text = _strip_brackets(_clean(text))
    return _clean(re.sub(r"(?:['\u2019]s|['\u2019])$", "", text.strip()))


def _rank(items, key_fn):
    return sorted(items, key=lambda x: (-x["count"], key_fn(x)))


def _top(counter: Counter) -> str:
    """Most frequent item; ties broken alphabetically."""
    return sorted(counter.items(), key=lambda kv: (-kv[1], kv[0]))[0][0]


# --------------------------------------------------------------- entities
def _entities(doc, find):
    agg = {}
    mentions = []                      # (key, section) of every kept mention
    for ent in doc.ents:
        if ent.label_ not in GROUPS:
            continue
        text = _clean_entity(ent.text)
        key = _norm_key(text)
        if len(key) < 2 or not any(c.isalpha() for c in key) or key in ENTITY_BLOCKLIST:
            continue
        label = ent.label_
        if label == "GPE":
            key = KEY_ALIASES.get(key, key)
            if key == "united states":
                text = "United States"
        label = LABEL_OVERRIDES.get(key, label) if " " not in key else label
        sec = find(ent.start_char)
        a = agg.setdefault(key, {"texts": Counter(), "labels": Counter(),
                                 "count": 0, "sections": set(), "ruler": False})
        a["texts"][re.sub(r"^[Tt]he ", "", text)] += 1
        a["labels"][label] += 1
        a["count"] += 1
        a["ruler"] = a["ruler"] or bool(ent.ent_id_)
        mentions.append((key, sec))
        if sec is not None:
            a["sections"].add(sec)
    result = {"people": [], "places": [], "groups": []}
    winner = {}
    for key, a in agg.items():
        label = winner[key] = _top(a["labels"])
        result[GROUPS[label]].append({
            "key": key, "text": _top(a["texts"]), "label": label, "count": a["count"],
            "sections": sorted(a["sections"]), "source": "ruler" if a["ruler"] else "model"})
    # per-section counts use the key's winning label, so they agree with the lists
    per_section = defaultdict(Counter)
    for key, sec in mentions:
        per_section[sec][GROUPS[winner[key]]] += 1
    for g in result:
        result[g] = _rank(result[g], lambda x: x["key"])[:CAPS["entities"]]
    return result, per_section


# ----------------------------------------------------------- noun phrases
def _chunk_tokens(chunk):
    """Chunk tokens without leading determiners / possessives / wh-words."""
    toks = list(chunk)
    while toks and (toks[0].pos_ == "DET" or toks[0].tag_ in ("PRP$", "WDT", "WP$", "WP")
                    or toks[0].is_punct or toks[0].is_space):
        toks.pop(0)
    return toks


def _noun_phrases(chunks, find):
    counts, secs = Counter(), defaultdict(set)
    per_section = Counter()
    for chunk in chunks:
        root = chunk.root
        if (root.pos_ == "PRON" or root.is_stop or not root.is_alpha
                or not root.tag_.startswith("NN")):
            continue
        toks = _chunk_tokens(chunk)
        if not toks or root.i < toks[0].i:
            continue
        text = _clean("".join(t.text_with_ws for t in toks)).lower()
        if len(text) < 2 or not any(c.isalpha() for c in text):
            continue
        sec = find(chunk.start_char)
        counts[text] += 1
        per_section[sec] += 1
        if sec is not None:
            secs[text].add(sec)
    items = [{"text": t, "count": c, "sections": sorted(secs[t])} for t, c in counts.items()]
    return _rank(items, lambda x: x["text"])[:CAPS["noun_phrases"]], per_section


# ---------------------------------------------------------------- aspects
ASPECT_BLOCKLIST = {"american beauty"}   # film title in review cv000-29416
MODIFIER_VERB_STOPLIST = {"name", "call", "give"}


def _is_modifier(tok) -> bool:
    if tok.is_stop or not tok.is_alpha or tok.like_num:
        return False
    if tok.pos_ == "VERB" and (tok.lemma_.lower() in MODIFIER_VERB_STOPLIST
                               or any(c.dep_ in ("dobj", "oprd") for c in tok.children)):
        return False
    return tok.pos_ == "ADJ" or (tok.pos_ == "VERB" and tok.tag_ in ("VBG", "VBN"))


def _modifiers(root) -> list:
    mods = []
    for c in root.children:
        if c.dep_ == "amod":
            if _is_modifier(c):
                mods.append(c)
            mods.extend(x for x in c.conjuncts if _is_modifier(x))
    return mods


def _aspects(doc, chunks, find):
    ent_tokens = {t.i for e in doc.ents for t in e}
    mods = defaultdict(Counter)
    secs = defaultdict(set)

    def add(root, words, char):
        aspect_root = root.lemma_.lower()
        if not aspect_root.isalpha() or root.is_stop:
            return
        compounds = [c.text.lower() for c in root.children if c.dep_ == "compound" and c.i < root.i]
        aspect = " ".join(compounds + [aspect_root])
        if aspect in ASPECT_BLOCKLIST:
            return
        sec = find(char)
        for w in words:
            mods[aspect][w.text.lower()] += 1
            if sec is not None:
                secs[aspect].add(sec)

    for chunk in chunks:
        root = chunk.root
        if root.pos_ == "NOUN" or (root.pos_ == "PROPN" and root.i not in ent_tokens):
            words = _modifiers(root)
            if words:
                add(root, words, chunk.start_char)
    for tok in doc:                       # "the grace is amazing"
        if tok.dep_ == "acomp" and tok.head.lemma_ in COPULAS and _is_modifier(tok):
            for subj in (c for c in tok.head.children if c.dep_ == "nsubj"):
                if subj.pos_ in ("NOUN", "PROPN"):
                    add(subj, [tok] + [x for x in tok.conjuncts if _is_modifier(x)], subj.idx)
    items = []
    for aspect, counter in mods.items():
        top = sorted(counter.items(), key=lambda kv: (-kv[1], kv[0]))
        items.append({
            "aspect": aspect,
            "modifiers": [{"word": w, "count": c} for w, c in top[:MAX_MODIFIERS]],
            "phrase": f"{top[0][0]} {aspect}",
            "count": sum(counter.values()),
            "sections": sorted(secs[aspect])})
    return _rank(items, lambda x: x["aspect"])[:CAPS["aspects"]]


# ---------------------------------------------------------------- extract
def extract(doc, sections: list[dict]) -> dict:
    """The ``spacy`` block of the JSON contract. ``doc`` must be built from the
    same normalised text the ``sections`` offsets index into."""
    find = _section_finder(sections)
    chunks = list(doc.noun_chunks)
    entities, ent_by_sec = _entities(doc, find)
    phrases, np_by_sec = _noun_phrases(chunks, find)
    aspects = _aspects(doc, chunks, find)
    return {
        "spacy_version": spacy.__version__,
        "model": MODEL_NAME,
        "model_version": MODEL_VERSION,   # load_nlp() refuses any other version
        "entities": entities,
        "noun_phrases": phrases,
        "aspects": aspects,
        "sections": [{"index": s["index"],
                      "people": ent_by_sec[s["index"]]["people"],
                      "places": ent_by_sec[s["index"]]["places"],
                      "groups": ent_by_sec[s["index"]]["groups"],
                      "noun_phrases": np_by_sec[s["index"]]} for s in sections],
    }


if __name__ == "__main__":      # demo: python -m pipeline.spacy_features 1961-Kennedy.txt
    import sys
    from nltk.corpus import inaugural
    nlp = load_nlp()
    txt = inaugural.raw(sys.argv[1] if len(sys.argv) > 1 else "1961-Kennedy.txt")
    paras = [m for m in re.finditer(r"\S[\s\S]*?(?=\n\n|\Z)", txt)]
    secs = [{"index": i, "char_start": m.start(), "char_end": m.end()} for i, m in enumerate(paras)]
    print(json.dumps(extract(nlp(txt), secs), indent=1)[:6000])

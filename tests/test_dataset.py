"""Tests for pipeline/dataset.py and data/corpus.json (owner: dataset-curator)."""

import copy
import hashlib
import random
import re
from collections import Counter

import pytest

from pipeline import dataset
from pipeline.dataset import (
    REPO_ROOT,
    detokenize_review,
    eval_reviews,
    eval_sentences,
    library_review_fileids,
    load_library,
    load_manifest,
    validate_manifest,
)

LYRICS = ["amazing-grace", "star-spangled-banner", "america-the-beautiful", "home-on-the-range"]

# Pinned from the seeded draw (random.Random(42), sorted fileids) on the movie_reviews corpus in nltk_data/.
# If this changes, the 200 evaluation reviews changed: stop and tell the evaluation owner.
SAMPLE_SHA256 = "c1e95ff55f0ce008e297621edc569457c3eb22480a238bc2d7cc9deca2eed39a"
SAMPLE_FIRST_THREE = ["neg/cv011_13044.txt", "neg/cv032_23718.txt", "neg/cv048_18380.txt"]

# The two traditional verses that replaced stanzas 3-4 of Home on the Range (lead decision, S1).
HOME_STANZA_3 = (
    "How often at night when the heavens are bright\n"
    "With the light from the glittering stars,\n"
    "Have I stood here amazed and asked as I gazed\n"
    "If their glory exceeds that of ours."
)
HOME_STANZA_4 = (
    "Where the air is so pure, the zephyrs so free,\n"
    "The breezes so balmy and light,\n"
    "That I would not exchange my home on the range\n"
    "For all of the cities so bright."
)


@pytest.fixture(scope="module")
def manifest():
    return load_manifest()


def _stanzas(path):
    text = path.read_text(encoding="utf-8")
    return [s for s in text.strip().split("\n\n") if s.strip()]


def test_group_counts(manifest):
    counts = Counter(t["group"] for t in manifest["texts"])
    assert counts == {"speeches": 5, "songs": 4, "reviews": 4}


def test_every_text_has_license_and_credit(manifest):
    for t in manifest["texts"]:
        assert t["source"]["license"].strip(), t["id"]
        assert t["source"]["credit"].strip(), t["id"]


def test_validate_rejects_missing_license(manifest):
    bad = copy.deepcopy(manifest)
    bad["texts"][0]["source"]["license"] = ""
    with pytest.raises(ValueError, match="no recorded license"):
        validate_manifest(bad)


def test_validate_rejects_missing_credit(manifest):
    bad = copy.deepcopy(manifest)
    bad["texts"][0]["source"]["credit"] = " "
    with pytest.raises(ValueError, match="no recorded credit"):
        validate_manifest(bad)


def test_validate_rejects_duplicate_id(manifest):
    bad = copy.deepcopy(manifest)
    bad["texts"][1]["id"] = bad["texts"][0]["id"]
    with pytest.raises(ValueError, match="duplicate id"):
        validate_manifest(bad)


def test_validate_rejects_dataset_without_license_source(manifest):
    bad = copy.deepcopy(manifest)
    bad["datasets"][0]["license_source"] = ""
    with pytest.raises(ValueError, match="missing license_source"):
        validate_manifest(bad)


def test_validate_rejects_bad_caveats(manifest):
    bad = copy.deepcopy(manifest)
    bad["datasets"][0]["license_caveats"] = "not a list"
    with pytest.raises(ValueError, match="license_caveats"):
        validate_manifest(bad)
    bad = copy.deepcopy(manifest)
    bad["texts"][0]["source"]["caveats"] = [""]
    with pytest.raises(ValueError, match="caveats"):
        validate_manifest(bad)


def test_datasets_record_version_and_use(manifest):
    ids = {d["id"] for d in manifest["datasets"]}
    assert ids == {"inaugural", "movie_reviews", "sentence_polarity", "vader_lexicon"}
    for d in manifest["datasets"]:
        for key in ("name", "version", "license", "license_source", "citation", "url", "used_for"):
            assert d[key], (d["id"], key)


def test_license_caveats_recorded_where_unverified(manifest):
    datasets = {d["id"]: d for d in manifest["datasets"]}
    # The inaugural README has no license text; the public-domain status is our reading.
    assert datasets["inaugural"]["license_caveats"]
    # movie_reviews' CC BY 4.0 comes from the NLTK index, which is not in this checkout.
    assert datasets["movie_reviews"]["license_caveats"]
    assert "raw.githubusercontent.com/nltk/nltk_data/gh-pages/index.xml" in (
        datasets["movie_reviews"]["license_source"]
    )
    # VADER's MIT license was not checked locally.
    assert datasets["vader_lexicon"]["license_caveats"]
    # Every song is hand-typed, so every song carries the caveat.
    for t in manifest["texts"]:
        if t["kind"] == "lyrics":
            assert any("not checked against a scan" in c for c in t["source"]["caveats"]), t["id"]


def test_sentence_polarity_license_cites_readme(manifest):
    sp = {d["id"]: d for d in manifest["datasets"]}["sentence_polarity"]
    assert "sentence_polarity/README.txt" in sp["license_source"]
    assert "creativecommons.org/licenses/by/4.0" in sp["license_source"]


def test_nltk_fileids_exist(manifest):
    from nltk.corpus import inaugural, movie_reviews

    corpora = {"inaugural": inaugural, "movie_reviews": movie_reviews}
    for t in manifest["texts"]:
        src = t["source"]
        if src["type"] == "nltk":
            assert src["fileid"] in corpora[src["corpus"]].fileids(), t["id"]


def test_library_review_labels_match_nltk_categories(manifest):
    from nltk.corpus import movie_reviews

    for t in manifest["texts"]:
        if t["group"] == "reviews":
            fid = t["source"]["fileid"]
            assert movie_reviews.categories(fid) == [t["label"]], t["id"]
            assert fid.split("/", 1)[0] == t["label"], t["id"]


def test_lyrics_files_are_stanzaed_and_clean(manifest):
    for name in LYRICS:
        path = REPO_ROOT / "data" / "lyrics" / f"{name}.txt"
        text = path.read_text(encoding="utf-8")
        stanzas = [s for s in text.strip().split("\n\n") if s.strip()]
        assert len(stanzas) >= 2, name
        assert "\r" not in text, name
        assert not re.search(r"(?i)\[?chorus\]?\s*:?$", text, re.M), name
        assert not re.search(r"[ \t]+$", text, re.M), name


def test_amazing_grace_punctuation():
    # N1: stanza 2, line 3 keeps its trailing comma.
    text = (REPO_ROOT / "data" / "lyrics" / "amazing-grace.txt").read_text(encoding="utf-8")
    assert "How precious did that grace appear,\n" in text


def test_home_on_the_range_stanzas_are_the_traditional_verses():
    stanzas = _stanzas(REPO_ROOT / "data" / "lyrics" / "home-on-the-range.txt")
    assert len(stanzas) == 4
    assert stanzas[0].startswith("Oh, give me a home where the buffalo roam,")
    assert stanzas[1].startswith("Home, home on the range,")
    assert stanzas[2] == HOME_STANZA_3
    assert stanzas[3] == HOME_STANZA_4


def test_home_on_the_range_note_is_honest(manifest):
    entry = {t["id"]: t for t in manifest["texts"]}["song-home-on-the-range"]
    note = entry["source"]["note"]
    assert "typed by hand from the standard public-domain text, not checked against a scan" in note
    assert "This is not the 1873 text" in note
    assert "Traditional; words by Brewster M. Higley (1873, as 'My Western Home')" in (
        entry["source"]["credit"]
    )
    assert "John A. Lomax, Cowboy Songs and Other Frontier Ballads (1910)" in entry["source"]["credit"]


def test_lyrics_entries_point_to_existing_files(manifest):
    for t in manifest["texts"]:
        if t["kind"] == "lyrics":
            assert (REPO_ROOT / t["source"]["path"]).is_file(), t["id"]


def test_credits_md_is_honest_about_lyrics_and_credits():
    text = (REPO_ROOT / "data" / "CREDITS.md").read_text(encoding="utf-8")
    assert "standard texts" not in text
    assert "not checked against a scan" in text
    assert "Kathleen Ahrens" in text and "C-SPAN" in text
    assert "https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/index.xml" in text


def test_eval_sample_is_balanced_and_sorted():
    sample = eval_reviews("sample")
    assert len(sample) == 200
    assert sum(r["label"] == "pos" for r in sample) == 100
    fids = [r["fileid"] for r in sample]
    assert fids == sorted(fids)
    assert all(r["label"] == r["fileid"].split("/")[0] for r in sample)


def test_eval_sample_matches_seeded_draw():
    from nltk.corpus import movie_reviews

    rng = random.Random(42)
    pos = sorted(movie_reviews.fileids("pos"))
    neg = sorted(movie_reviews.fileids("neg"))
    expected = sorted(rng.sample(pos, 100) + rng.sample(neg, 100))
    assert [r["fileid"] for r in eval_reviews("sample")] == expected


def test_eval_sample_fingerprint_is_pinned():
    # S3: a literal hash, so the 200 reviews cannot drift silently across Python versions.
    fids = [r["fileid"] for r in eval_reviews("sample")]
    assert fids[:3] == SAMPLE_FIRST_THREE
    assert hashlib.sha256("\n".join(fids).encode("utf-8")).hexdigest() == SAMPLE_SHA256


def test_library_reviews_are_disjoint_from_eval_sample(manifest):
    # S2: the 4 library reviews are not among the 200 evaluation reviews.
    library = library_review_fileids(manifest)
    assert len(library) == 4
    sample = {r["fileid"] for r in eval_reviews("sample", manifest)}
    assert not (library & sample), sorted(library & sample)


def test_eval_sample_is_repeatable():
    first = [r["fileid"] for r in eval_reviews("sample")]
    second = [r["fileid"] for r in eval_reviews("sample")]
    assert first == second


def test_eval_full_has_all_reviews():
    full = eval_reviews("full")
    assert len(full) == 2000
    assert sum(r["label"] == "pos" for r in full) == 1000


def test_eval_unknown_subset_rejected():
    with pytest.raises(ValueError):
        eval_reviews("tiny")


def test_load_manifest_falls_back_to_repo_root(tmp_path, monkeypatch):
    # N5: a relative path that is not under the current directory resolves from the repo root.
    monkeypatch.chdir(tmp_path)
    assert load_manifest("data/corpus.json")["schema_version"] == "1.0.0"


def test_detokenized_review_has_no_space_before_punctuation():
    text = detokenize_review("pos/cv000_29590.txt")
    assert text.strip()
    assert "\n" not in text
    assert not re.search(r" [,.!?;:](?=\s|$)", text)
    assert "whether they're" in text


def test_eval_sentences_counts_and_labels():
    items = eval_sentences()
    assert len(items) == 10662
    assert Counter(x["label"] for x in items) == {"pos": 5331, "neg": 5331}
    assert all(x["text"] == x["text"].strip() and x["text"] for x in items)


def test_load_library_returns_13_normalized_texts(manifest):
    library = load_library(manifest)
    assert len(library) == 13
    assert [t["id"] for t in library] == [t["id"] for t in manifest["texts"]]
    for t in library:
        assert t["text"], t["id"]
        assert "\r" not in t["text"], t["id"]
        assert t["kind"] in dataset.KINDS


def test_load_library_reviews_are_detokenized(manifest):
    library = {t["id"]: t for t in load_library(manifest)}
    review = library["review-pos-cv000-29590"]["text"]
    assert "whether they're" in review
    assert not re.search(r" [,.!?;:](?=\s|$)", review)


def test_no_unseeded_random_in_dataset_module():
    src = (REPO_ROOT / "pipeline" / "dataset.py").read_text(encoding="utf-8")
    calls = re.findall(r"\brandom\.(\w+)", src)
    assert calls and set(calls) == {"Random"}, calls

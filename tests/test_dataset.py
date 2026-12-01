"""Tests for pipeline/dataset.py and data/corpus.json (owner: dataset-curator)."""

import copy
import random
import re
from collections import Counter
from pathlib import Path

import pytest

from pipeline import dataset
from pipeline.dataset import (
    REPO_ROOT,
    detokenize_review,
    eval_reviews,
    eval_sentences,
    load_library,
    load_manifest,
    validate_manifest,
)

LYRICS = ["amazing-grace", "star-spangled-banner", "america-the-beautiful", "home-on-the-range"]


@pytest.fixture(scope="module")
def manifest():
    return load_manifest()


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


def test_validate_rejects_duplicate_id(manifest):
    bad = copy.deepcopy(manifest)
    bad["texts"][1]["id"] = bad["texts"][0]["id"]
    with pytest.raises(ValueError, match="duplicate id"):
        validate_manifest(bad)


def test_datasets_record_version_and_use(manifest):
    ids = {d["id"] for d in manifest["datasets"]}
    assert ids == {"inaugural", "movie_reviews", "sentence_polarity"}
    for d in manifest["datasets"]:
        for key in ("name", "version", "license", "citation", "url", "used_for"):
            assert d[key], (d["id"], key)


def test_nltk_fileids_exist(manifest):
    from nltk.corpus import inaugural, movie_reviews

    corpora = {"inaugural": inaugural, "movie_reviews": movie_reviews}
    for t in manifest["texts"]:
        src = t["source"]
        if src["type"] == "nltk":
            assert src["fileid"] in corpora[src["corpus"]].fileids(), t["id"]


def test_lyrics_files_are_stanzaed_and_clean(manifest):
    for name in LYRICS:
        path = REPO_ROOT / "data" / "lyrics" / f"{name}.txt"
        text = path.read_text(encoding="utf-8")
        stanzas = [s for s in text.strip().split("\n\n") if s.strip()]
        assert len(stanzas) >= 2, name
        assert "\r" not in text, name
        assert not re.search(r"(?i)\[?chorus\]?\s*:?$", text, re.M), name
        assert not re.search(r"[ \t]+$", text, re.M), name


def test_lyrics_entries_point_to_existing_files(manifest):
    for t in manifest["texts"]:
        if t["kind"] == "lyrics":
            assert (REPO_ROOT / t["source"]["path"]).is_file(), t["id"]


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

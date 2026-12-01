"""Accuracy numbers quoted in site/content/about.json must match site/data/eval.json.

Strict on numbers, tolerant of wording: expected values are derived from eval.json, never typed here.
"""
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
ABOUT = ROOT / "site" / "content" / "about.json"
EVAL = ROOT / "site" / "data" / "eval.json"


@pytest.fixture(scope="module")
def ev():
    assert EVAL.exists(), "run: python -m pipeline.evaluate --out site/data/eval.json"
    return json.loads(EVAL.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def about_text():
    doc = json.loads(ABOUT.read_text(encoding="utf-8"))
    parts = []
    for s in doc["sections"]:
        parts.append(s.get("heading", ""))
        parts.extend(s.get("paragraphs", []))
    return " ".join(parts).replace(",", "")  # "2,000" -> "2000"


def dec3(x):
    """Acceptable 3-decimal spellings of x: round-half-up and the float repr rounding (0.6815 -> 0.681 / 0.682)."""
    return {f"{x:.3f}", f"{int(x * 1000 + 0.5 + 1e-9) / 1000:.3f}"}


def by_id(ev):
    return {r["id"]: r for r in ev["results"]}


def interval(r):
    m = re.search(r"95% interval (\d\.\d{3}) to (\d\.\d{3})", r["description"])
    assert m, r["id"]
    return m.group(1), m.group(2)


def test_headline_accuracy_n_and_correct_count(ev, about_text):
    h = by_id(ev)[ev["headline"]]
    assert dec3(h["accuracy"]) & set(re.findall(r"\d\.\d{3}", about_text)), f"headline accuracy {h['accuracy']} missing"
    assert f"{h['n']} " in about_text or f"{h['n']}." in about_text
    correct = round(h["accuracy"] * h["n"])
    assert re.search(rf"\b{correct} of {h['n']}\b", about_text), f"'{correct} of {h['n']}' missing"


def test_headline_interval_quoted_correctly(ev, about_text):
    lo, hi = interval(by_id(ev)[ev["headline"]])
    assert lo in about_text and hi in about_text, f"interval {lo}-{hi} missing"
    # the rounded two-decimal form used in the limitations paragraph must agree too
    lo2, hi2 = f"{float(lo):.2f}", f"{float(hi):.2f}"
    m = re.search(r"anywhere from (\d\.\d+) to (\d\.\d+)", about_text)
    if m:
        assert (m.group(1), m.group(2)) == (lo2, hi2)


def test_every_result_accuracy_is_quoted(ev, about_text):
    quoted = set(re.findall(r"\d\.\d{3}", about_text))
    for r in ev["results"]:
        assert dec3(r["accuracy"]) & quoted, f"{r['id']} accuracy {r['accuracy']} not in about.json"


def test_dataset_sizes_quoted(ev, about_text):
    res = by_id(ev)
    for rid in ("reviews_full_document", "sentence_polarity_full", "reviews_sample_document"):
        assert str(res[rid]["n"]) in about_text, f"n={res[rid]['n']} for {rid} not in about.json"


def test_headline_per_label_recall_and_error_counts(ev, about_text):
    h = by_id(ev)[ev["headline"]]
    pos_n = neg_n = h["n"] // 2  # balanced sample
    neg_pct = round(h["per_label"]["neg"]["recall"] * 100)
    pos_pct = round(h["per_label"]["pos"]["recall"] * 100)
    assert f"{neg_pct}% of the negative" in about_text, f"negative recall {neg_pct}%"
    assert f"{pos_pct}% of the positive" in about_text, f"positive recall {pos_pct}%"
    pos_wrong = round(pos_n * (1 - h["per_label"]["pos"]["recall"]))
    neg_wrong = round(neg_n * (1 - h["per_label"]["neg"]["recall"]))
    assert f"{pos_wrong} positive reviews were called negative" in about_text
    assert f"{neg_wrong} negative reviews were called positive" in about_text


def test_threshold_check_numbers_match_eval_descriptions(ev, about_text):
    desc = by_id(ev)["reviews_full_sentence_mean"]["description"]
    m = re.search(r"gives (\d\.\d+); on folds 6-10 \(n=\d+\) that scores (\d\.\d{3}) against (\d\.\d{3}) for (\d\.\d+)", desc)
    assert m, "threshold-check sentence missing from eval.json"
    for v in m.groups():
        assert v in about_text, f"threshold-check number {v} not in about.json"


def test_no_stray_three_decimal_numbers(ev, about_text):
    """Every x.xxx figure in about.json must be traceable to eval.json (an accuracy, or a number in a description)."""
    allowed = set()
    for r in ev["results"]:
        allowed |= dec3(r["accuracy"])
        allowed |= set(re.findall(r"\d\.\d{3}", r["description"]))
    stray = sorted(set(re.findall(r"(?<![\d.])\d\.\d{3}(?!\d)", about_text)) - allowed)
    assert not stray, f"numbers in about.json not found in eval.json: {stray}"

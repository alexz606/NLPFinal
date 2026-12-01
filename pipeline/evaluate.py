"""Evaluate VADER on labelled reviews and write eval.json (schema/eval.schema.json).

Run: python -m pipeline.evaluate --out site/data/eval.json

Methods
- document:      VADER compound of the whole detokenized review (the text the app scores) >= 0 -> pos.
- sentence_mean: the app's own path (nltk_features.sentiment_only on the detokenized
                 review, kind "review"); mean sentence compound >= THRESHOLD -> pos.
- sentence:      compound of one snippet >= 0 -> pos (sentence_polarity).

THRESHOLD (0.1) was chosen in earlier exploration on the same movie_reviews data.
`threshold_check` below re-picks it on folds 1-5 (cv000-cv499) and scores folds 6-10, and the
result is quoted in the description of the sentence_mean rows. Nothing is tuned on the data
reported unless the description says so.
"""
from __future__ import annotations

import argparse
import json
import math
import random
from pathlib import Path

import nltk
from nltk.metrics import ConfusionMatrix, accuracy, f_measure, precision, recall

from . import dataset, nltk_features

THRESHOLD = 0.1
LABELS = ["neg", "pos"]
ERROR_SEED = 42
MAX_ERRORS = 8

DATASETS = [
    {"id": "movie_reviews", "name": "Movie Review Data, Polarity Dataset v2.0 (NLTK movie_reviews)",
     "url": "https://www.cs.cornell.edu/people/pabo/movie-review-data/", "license": "CC BY 4.0",
     "citation": "Pang, B. and Lee, L. (2004). A Sentimental Education: Sentiment Analysis Using "
                 "Subjectivity Summarization Based on Minimum Cuts. ACL 2004."},
    {"id": "sentence_polarity", "name": "Sentence Polarity Dataset v1.0 (NLTK sentence_polarity)",
     "url": "https://www.cs.cornell.edu/people/pabo/movie-review-data/", "license": "CC BY 4.0",
     "citation": "Pang, B. and Lee, L. (2005). Seeing Stars: Exploiting Class Relationships for "
                 "Sentiment Categorization with Respect to Rating Scales. ACL 2005."},
]


def _wilson(k, n, z=1.96):
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return c - h, c + h


def _ci_text(acc, n):
    lo, hi = _wilson(round(acc * n), n)
    return f"95% interval {lo:.3f} to {hi:.3f}"


def _score(ref, test):
    cm = ConfusionMatrix(ref, test)
    matrix = [[cm[g, p] for p in LABELS] for g in LABELS]
    rs = {l: {i for i, x in enumerate(ref) if x == l} for l in LABELS}
    ts = {l: {i for i, x in enumerate(test) if x == l} for l in LABELS}
    per = {}
    for l in LABELS:
        per[l] = {"precision": round(precision(rs[l], ts[l]) or 0.0, 4),
                  "recall": round(recall(rs[l], ts[l]) or 0.0, 4),
                  "f1": round(f_measure(rs[l], ts[l]) or 0.0, 4)}
    return {"accuracy": round(accuracy(ref, test), 4), "n": len(ref),
            "confusion": {"labels": LABELS, "matrix": matrix}, "per_label": per}


def _label(x, thr):
    return "pos" if x >= thr else "neg"


def _review_scores(reviews):
    sia = nltk_features._sia()
    out = []
    for r in reviews:
        doc = sia.polarity_scores(r["text"])["compound"]
        mean = nltk_features.sentiment_only(r["text"], "review")["compound_mean"]
        out.append({**r, "doc": doc, "mean": mean})
    return out


def threshold_check(scored):
    """Pick the mean-threshold on folds 1-5 (cv000-cv499), report on folds 6-10."""
    def fold(r):
        return int(r["fileid"].split("cv")[1][:3])
    dev = [r for r in scored if fold(r) < 500]
    held = [r for r in scored if fold(r) >= 500]
    grid = [round(i * 0.01, 2) for i in range(-10, 31)]
    best = max(grid, key=lambda t: (accuracy([r["label"] for r in dev],
                                             [_label(r["mean"], t) for r in dev]), -abs(t)))
    held_ref = [r["label"] for r in held]
    return {"best": best,
            "dev_acc": accuracy([r["label"] for r in dev], [_label(r["mean"], best) for r in dev]),
            "held_acc": accuracy(held_ref, [_label(r["mean"], best) for r in held]),
            "held_acc_at_0.1": accuracy(held_ref, [_label(r["mean"], THRESHOLD) for r in held]),
            "n_dev": len(dev), "n_held": len(held)}


def build():
    sample = _review_scores(dataset.eval_reviews("sample"))
    full = _review_scores(dataset.eval_reviews("full"))
    snippets = dataset.eval_sentences()
    sia = nltk_features._sia()
    tc = threshold_check(full)
    tc_text = (f"Threshold check: re-choosing the cut-off on folds 1-5 (cv000-cv499, n={tc['n_dev']}) "
               f"gives {tc['best']:.2f}; on folds 6-10 (n={tc['n_held']}) that scores "
               f"{tc['held_acc']:.3f} against {tc['held_acc_at_0.1']:.3f} for 0.1.")
    cfg = dataset.load_manifest()["eval"]["movie_reviews"]
    results = []

    def add(rid, dataset_id, subset, method, unit, thr, ref, test, desc):
        s = _score(ref, test)
        s.update(id=rid, dataset=dataset_id, subset=subset, method=method, unit=unit,
                 threshold=thr,
                 description=f"{desc} {_ci_text(s['accuracy'], s['n'])}.")
        results.append(s)

    for rid, subset, rows in (("reviews_sample", "sample", sample), ("reviews_full", "full", full)):
        what = ((f"balanced sample of {2 * cfg['n_per_label']} reviews ({cfg['n_per_label']} pos, "
                f"{cfg['n_per_label']} neg, seed {cfg['seed']})") if subset == "sample"
                else f"full set of {len(full):,} reviews")
        ref = [r["label"] for r in rows]
        add(f"{rid}_document", "movie_reviews", subset, "document", "document", 0.0, ref,
            [_label(r["doc"], 0.0) for r in rows],
            f"VADER compound of the whole review, positive if >= 0, on the {what}.")
        add(f"{rid}_sentence_mean", "movie_reviews", subset, "sentence_mean", "document", THRESHOLD,
            ref, [_label(r["mean"], THRESHOLD) for r in rows],
            f"Mean of the sentence compounds, positive if >= {THRESHOLD}, on the {what}. "
            f"The cut-off {THRESHOLD} was chosen earlier on the same movie_reviews data, so this "
            f"is slightly optimistic. {tc_text}")
    add("sentence_polarity_full", "sentence_polarity", "full", "sentence", "sentence", 0.0,
        [s["label"] for s in snippets],
        [_label(sia.polarity_scores(s["text"])["compound"], 0.0) for s in snippets],
        f"VADER compound of each of the {len(snippets):,} Rotten Tomatoes snippets, positive if >= 0. "
        "Labels are the critics' fresh (positive) or rotten (negative) verdicts, not star ratings.")

    # error examples: headline method on the sample, seeded draw
    wrong = [r for r in sample if _label(r["mean"], THRESHOLD) != r["label"]]
    rng = random.Random(ERROR_SEED)
    pick = sorted(rng.sample(wrong, min(MAX_ERRORS, len(wrong))), key=lambda r: r["fileid"])
    errors = [{"fileid": r["fileid"], "gold": r["label"], "predicted": _label(r["mean"], THRESHOLD),
               "score": round(r["mean"], 4), "snippet": r["text"][:197].rstrip() + "..."
               if len(r["text"]) > 200 else r["text"]} for r in pick]
    return {"schema_version": "1.0.0", "nltk_version": nltk.__version__,
            "headline": "reviews_sample_sentence_mean", "datasets": DATASETS,
            "results": results, "errors": errors}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    args = ap.parse_args(argv)
    data = build()
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(data, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    for r in data["results"]:
        print(f"{r['id']:32s} n={r['n']:5d} acc={r['accuracy']:.3f}")
    print("wrote", out)


if __name__ == "__main__":
    main()

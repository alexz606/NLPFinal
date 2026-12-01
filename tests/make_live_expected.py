"""Regenerate tests/fixtures/live_expected.json from CPython (needs the venv + NLTK_DATA).

Run: python tests/make_live_expected.py   (from the repo root). test_live_expected.py fails if it is stale.
"""
import json
from pathlib import Path

from pipeline.nltk_features import analyze

TEXT = "The acting was not great, but the soundtrack is AMAZING! I loved it.\n\nWorst ending ever. Terrible plot!"


def build():
    n = analyze(TEXT, "review")["nltk"]
    return {
        "_comment": "CPython reference for the e2e live-analysis test. Regenerate: python tests/make_live_expected.py",
        "text": TEXT, "kind": "review", "nltk_version": n["nltk_version"],
        "compound_mean": n["sentiment"]["compound_mean"], "label": n["sentiment"]["label"],
        "n_sentences": n["counts"]["n_sentences"], "n_words": n["counts"]["n_words"],
        "sentence_compounds": [s["compound"] for s in n["sentiment"]["sentences"]],
        "section_compounds": [s["compound_mean"] for s in n["sentiment"]["sections"]],
    }


if __name__ == "__main__":
    Path(__file__).with_name("fixtures").joinpath("live_expected.json").write_text(
        json.dumps(build(), indent=2, sort_keys=True) + "\n", encoding="utf-8")

import json
from pathlib import Path

import jsonschema
import pytest

from pipeline import evaluate

ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture(scope="module")
def data():
    return evaluate.build()


def test_validates_schema(data):
    jsonschema.validate(data, json.loads((ROOT / "schema/eval.schema.json").read_text()))


def test_baselines(data):
    acc = {r["id"]: r["accuracy"] for r in data["results"]}
    assert acc["reviews_full_document"] == pytest.approx(0.635, abs=0.01)
    assert acc["reviews_full_sentence_mean"] == pytest.approx(0.679, abs=0.02)
    assert acc["sentence_polarity_full"] == pytest.approx(0.612, abs=0.01)
    assert data["headline"] in acc
    assert len(data["errors"]) <= 8


def test_confusion_sums(data):
    for r in data["results"]:
        assert sum(map(sum, r["confusion"]["matrix"])) == r["n"]

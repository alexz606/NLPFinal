"""The committed e2e reference (tests/fixtures/live_expected.json) must equal what CPython computes now."""
import json
from pathlib import Path

from tests.make_live_expected import build

FIX = Path(__file__).resolve().parent / "fixtures" / "live_expected.json"


def test_live_expected_is_current():
    assert json.loads(FIX.read_text(encoding="utf-8")) == build(), "stale: run python tests/make_live_expected.py"

import json
import math

import pytest

from pipeline import nltk_features as N

TEXT = (
    "I love this country. It is a great and good place!\n\n"
    "The war was terrible and cruel. We hate fear.\n\n"
    "Fellow citizens, we meet again. Fellow citizens, we build together."
)


def test_label_thresholds():
    assert N._label(0.05) == "positive"
    assert N._label(0.0499) == "neutral"
    assert N._label(-0.05) == "negative"
    assert N._label(-0.0499) == "neutral"


def test_vader_known_value():
    assert N._sia().polarity_scores("I love this.")["compound"] == 0.6369


def test_mattr_hand_computed():
    # window 3 over a b a b: windows aba, bab -> TTR 2/3 each
    assert N._mattr(list("abab"), 3) == pytest.approx(2 / 3)
    # a a b c: aab (2/3), abc (1) -> mean 5/6
    assert N._mattr(list("aabc"), 3) == pytest.approx(5 / 6)
    assert N._mattr(list("ab"), 3) is None


def test_richness_short_text_uses_ttr():
    r = N._richness(["a", "b", "a", "c"])
    assert r["n_words"] == 4 and r["n_types"] == 3
    assert r["ttr"] == 0.75 and r["mattr"] == 0.75 and r["mattr_window"] == 4
    assert r["root_ttr"] == round(3 / math.sqrt(4), 3)
    assert r["hapax_ratio"] == round(2 / 3, 3)


def test_richness_empty_is_null():
    r = N._richness([])
    assert r["n_words"] == 0 and r["ttr"] is None and r["mattr"] is None


def test_richness_window_50():
    toks = ["w%d" % (i % 10) for i in range(120)]
    r = N._richness(toks)
    assert r["mattr_window"] == 50
    assert r["mattr"] == pytest.approx(0.2)


def test_lemma_richness():
    r = N.lemma_richness(["The", "cat", "sat", ".", "the", "cat", "42", "x-y"])
    assert r["n_lemmas"] == 5 and r["n_lemma_types"] == 3
    assert r["ttr"] == 0.6 and r["mattr_window"] == 5
    assert set(r) == {"n_lemmas", "n_lemma_types", "ttr", "root_ttr", "mattr", "mattr_window"}
    assert N.lemma_richness([])["ttr"] is None


def test_analyze_shape_and_json():
    r = N.analyze(TEXT, "speech")
    nl = r["nltk"]
    assert nl["nltk_version"] == "3.9.4"
    assert nl["lemma_richness"] is None
    assert len(r["sections"]) == 3
    assert nl["counts"]["n_sentences"] == 6
    assert len(nl["sentiment"]["sentences"]) == 6
    assert len(nl["sentiment"]["sections"]) == len(nl["richness"]["sections"]) == 3
    assert [s["section"] for s in nl["sentiment"]["sentences"]] == [0, 0, 1, 1, 2, 2]
    json.dumps(r, allow_nan=False)
    assert N.analyze(TEXT, "speech") == r


def test_section_means_and_labels():
    r = N.analyze(TEXT, "speech")
    sen = r["nltk"]["sentiment"]
    comps = [s["compound"] for s in sen["sentences"]]
    assert sen["compound_mean"] == round(sum(comps) / len(comps), 4)
    assert sen["sections"][0]["compound_mean"] == round(sum(comps[:2]) / 2, 4)
    assert sen["sections"][0]["label"] == "positive"
    assert sen["sections"][1]["label"] == "negative"
    for sec in sen["sections"]:
        assert sec["pos_share"] + sec["neu_share"] + sec["neg_share"] == pytest.approx(1, abs=0.002)


def test_sentiment_only_matches_analyze():
    assert N.sentiment_only(TEXT, "speech") == N.analyze(TEXT, "speech")["nltk"]["sentiment"]


def test_top_words_and_collocations():
    r = N.analyze(TEXT, "speech")["nltk"]
    words = [w["word"] for w in r["top_words"]]
    assert "the" not in words and "we" not in words
    assert r["top_words"][0] == {"word": "citizens", "count": 2} or r["top_words"][0]["count"] == 2
    counts = [(-w["count"], w["word"]) for w in r["top_words"]]
    assert counts == sorted(counts)
    assert r["collocations"][0]["phrase"] == "fellow citizens"
    assert r["collocations"][0]["count"] == 2


def test_review_drops_film_movie():
    t = "The film was great. The movie was great. A great film and a great movie."
    words = [w["word"] for w in N.analyze(t, "review")["nltk"]["top_words"]]
    assert "film" not in words and "movie" not in words and "great" in words
    assert "film" in [w["word"] for w in N.analyze(t, "speech")["nltk"]["top_words"]]


def test_empty_raises():
    for t in ("", "   ", "123 !!! 456"):
        with pytest.raises(ValueError, match="empty"):
            N.analyze(t, "speech")


def test_lyrics_sections():
    r = N.analyze("Amazing grace\nHow sweet the sound\n\nI once was lost\nBut now am found", "lyrics")
    assert [s["label"] for s in r["sections"]] == ["Stanza 1", "Stanza 2"]
    assert r["nltk"]["counts"]["n_sentences"] == 4


def test_collocations_do_not_span_sentences():
    t = "I watched Spielberg. Movies are fun. I watched Spielberg. Movies are long."
    phrases = [c["phrase"] for c in N.analyze(t, "review")["nltk"]["collocations"]]
    assert "spielberg movies" not in phrases
    assert "watched spielberg" in phrases


def test_too_long_opt_in():
    t = "Great film. " * 10
    with pytest.raises(ValueError, match="too long"):
        N.analyze(t, "review", max_chars=20)
    with pytest.raises(ValueError, match="too long"):
        N.sentiment_only(t, "review", max_chars=20)
    assert N.analyze(t, "review", max_chars=len(t)) == N.analyze(t, "review")


def test_empty_message_exact():
    with pytest.raises(ValueError) as e:
        N.analyze("", "review")
    assert str(e.value) == "empty"


def test_browser_portable_imports():
    import ast
    import pathlib
    import sys
    allowed = set(sys.stdlib_module_names) | {"nltk"}
    banned = {"threading", "multiprocessing", "subprocess", "socket", "concurrent"}
    root = pathlib.Path(__file__).resolve().parent.parent
    for f in ("pipeline/nltk_features.py", "pipeline/sections.py"):
        for node in ast.walk(ast.parse((root / f).read_text())):
            if isinstance(node, ast.Import):
                names = [a.name for a in node.names]
            elif isinstance(node, ast.ImportFrom):
                if node.level:
                    assert node.module is None and [a.name for a in node.names] == ["sections"]
                    continue
                names = [node.module]
            else:
                continue
            for n in names:
                top = n.split(".")[0]
                assert top in allowed and top not in banned, (f, n)

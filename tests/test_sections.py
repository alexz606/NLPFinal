import pytest

from pipeline import sections as S

SPEECH = " ".join("Sentence number %d is here." % i for i in range(1, 17))


def check_invariants(text, secs):
    sents = [s for sec in secs for s in sec["sentences"]]
    assert [s["index"] for s in sents] == list(range(len(sents)))
    for sec in secs:
        assert text[sec["char_start"]:sec["char_end"]].strip()
        assert sec["char_start"] == sec["sentences"][0]["char_start"]
        assert sec["char_end"] == sec["sentences"][-1]["char_end"]
    for s in sents:
        assert text[s["char_start"]:s["char_end"]] == s["text"]


def test_normalize():
    raw = "  Hello  \r\nworld \r\r\n\n\n\nNext\t\n"
    out = S.normalize(raw)
    assert out == "Hello\nworld\n\nNext"
    assert S.normalize(out) == out


def test_empty():
    assert S.split("", "speech") == []
    assert S.split(S.normalize("  \n\n "), "lyrics") == []


def test_unknown_kind():
    with pytest.raises(ValueError):
        S.split("x", "poem")


@pytest.mark.parametrize("n,k", [(3, 1), (5, 1), (6, 2), (9, 3), (12, 4), (15, 5), (16, 5), (40, 5)])
def test_chunk_formula(n, k):
    text = " ".join("Sentence number %d is here." % i for i in range(n))
    secs = S.split(text, "speech")
    assert len(secs) == k
    assert all(s["rule"] == "equal_chunks" for s in secs)
    assert secs[0]["label"] == "Part 1"
    sizes = [len(s["sentences"]) for s in secs]
    assert sum(sizes) == n and max(sizes) - min(sizes) <= 1
    assert sizes == sorted(sizes, reverse=True)  # extras go to the first chunks
    check_invariants(text, secs)


def test_paragraphs():
    text = S.normalize("One. Two.\n\nThree is here. Four.\n\nFive.")
    secs = S.split(text, "speech")
    assert [s["label"] for s in secs] == ["Paragraph 1", "Paragraph 2", "Paragraph 3"]
    assert {s["rule"] for s in secs} == {"paragraphs"}
    assert [len(s["sentences"]) for s in secs] == [2, 2, 1]
    check_invariants(text, secs)


def test_lyrics_lines_and_stanzas():
    text = S.normalize("Amazing grace! How sweet the sound\nThat saved a wretch like me!\n\nI once was lost\nBut now am found")
    secs = S.split(text, "lyrics")
    assert [s["label"] for s in secs] == ["Stanza 1", "Stanza 2"]
    assert secs[0]["rule"] == "stanzas"
    assert [s["text"] for s in secs[0]["sentences"]] == [
        "Amazing grace! How sweet the sound", "That saved a wretch like me!"]
    assert secs[1]["sentences"][0]["index"] == 2
    check_invariants(text, secs)


def test_lyrics_single_stanza_chunks():
    text = "\n".join("line %d" % i for i in range(7))
    secs = S.split(text, "lyrics")
    assert len(secs) == 2 and [len(s["sentences"]) for s in secs] == [4, 3]
    check_invariants(text, secs)


def test_deterministic():
    assert S.split(SPEECH, "review") == S.split(SPEECH, "review")

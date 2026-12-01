"""NLTK features: tokens, richness, top words, collocations, VADER by sentence/section.

Imports only the standard library, nltk and pipeline.sections (runs in CPython and Pyodide).
"""
import math
from collections import Counter

import nltk
from nltk import FreqDist, word_tokenize
from nltk.collocations import BigramAssocMeasures, BigramCollocationFinder
from nltk.corpus import stopwords
from nltk.sentiment import SentimentIntensityAnalyzer

from . import sections

MATTR_WINDOW = 50
TOP_WORDS = 25
SECTION_TOP_WORDS = 5
N_COLLOCATIONS = 10

_SIA = None
_STOP = None


def _sia():
    global _SIA
    if _SIA is None:
        _SIA = SentimentIntensityAnalyzer()
    return _SIA


def _stop():
    global _STOP
    if _STOP is None:
        _STOP = frozenset(stopwords.words("english"))
    return _STOP


def _label(compound):
    if compound >= 0.05:
        return "positive"
    if compound <= -0.05:
        return "negative"
    return "neutral"


def _words(sentence_text):
    return [w for w in (t.lower() for t in word_tokenize(sentence_text)) if w.isalpha()]


def _mattr(tokens, window=MATTR_WINDOW):
    """Mean TTR over every window of `window` tokens (Covington & McFall 2010)."""
    n = len(tokens)
    if n < window:
        return None
    counts = Counter(tokens[:window])
    total = len(counts)
    for i in range(window, n):
        out = tokens[i - window]
        counts[out] -= 1
        if counts[out] == 0:
            del counts[out]
        counts[tokens[i]] += 1
        total += len(counts)
    return total / (window * (n - window + 1))


def _richness(tokens, with_hapax=True):
    n = len(tokens)
    if n == 0:
        out = {"n_words": 0, "n_types": 0, "ttr": None, "root_ttr": None,
               "mattr": None, "mattr_window": None}
        if with_hapax:
            out["hapax_ratio"] = None
        return out
    fd = FreqDist(tokens)
    types = fd.B()
    ttr = types / n
    m = _mattr(tokens)
    out = {
        "n_words": n,
        "n_types": types,
        "ttr": round(ttr, 3),
        "root_ttr": round(types / math.sqrt(n), 3),
        "mattr": round(ttr if m is None else m, 3),
        "mattr_window": n if m is None else MATTR_WINDOW,
    }
    if with_hapax:
        out["hapax_ratio"] = round(len(fd.hapaxes()) / types, 3)
    return out


def lemma_richness(lemmas: list) -> dict:
    """Richness over spaCy lemmas (lowercased, alphabetic only; stopwords kept)."""
    toks = [l.lower() for l in lemmas if isinstance(l, str) and l.isalpha()]
    r = _richness(toks, with_hapax=False)
    return {
        "n_lemmas": r["n_words"],
        "n_lemma_types": r["n_types"],
        "ttr": r["ttr"],
        "root_ttr": r["root_ttr"],
        "mattr": r["mattr"],
        "mattr_window": r["mattr_window"],
    }


def _top(tokens, limit, kind):
    drop = set(_stop())
    if kind == "review":
        drop |= {"film", "movie"}
    counts = Counter(w for w in tokens if len(w) >= 3 and w not in drop)
    ranked = sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:limit]
    return [{"word": w, "count": c} for w, c in ranked]


def _collocations(tokens):
    if len(tokens) < 2:
        return []
    sw = _stop()
    finder = BigramCollocationFinder.from_words(tokens)
    finder.apply_freq_filter(2)
    finder.apply_word_filter(lambda w: len(w) < 3 or w in sw)
    scored = finder.score_ngrams(BigramAssocMeasures.likelihood_ratio)
    rows = [
        {"phrase": " ".join(p), "words": list(p), "count": finder.ngram_fd[p],
         "score": round(s, 3)}
        for p, s in scored
    ]
    rows.sort(key=lambda r: (-r["score"], r["phrase"]))
    return rows[:N_COLLOCATIONS]


def _sentiment(secs):
    sia = _sia()
    sent_rows, sec_rows, all_c = [], [], []
    for s in secs:
        comps, labels = [], []
        for sen in s["sentences"]:
            c = sia.polarity_scores(sen["text"])["compound"]
            lab = _label(c)
            comps.append(c)
            labels.append(lab)
            sent_rows.append({"index": sen["index"], "section": s["index"],
                              "compound": c, "label": lab})
        all_c.extend(comps)
        n = len(comps)
        mean = round(sum(comps) / n, 4) if n else 0.0
        sec_rows.append({
            "index": s["index"], "compound_mean": mean, "label": _label(mean),
            "n_sentences": n,
            "pos_share": round(labels.count("positive") / n, 3) if n else 0.0,
            "neu_share": round(labels.count("neutral") / n, 3) if n else 0.0,
            "neg_share": round(labels.count("negative") / n, 3) if n else 0.0,
        })
    overall = round(sum(all_c) / len(all_c), 4) if all_c else 0.0
    return {"method": "vader_sentence_mean", "compound_mean": overall,
            "label": _label(overall), "sentences": sent_rows, "sections": sec_rows}


def sentiment_only(text: str, kind: str) -> dict:
    """The nltk["sentiment"] block, same code path as analyze()."""
    return _sentiment(sections.split(sections.normalize(text), kind))


def analyze(text: str, kind: str) -> dict:
    norm = sections.normalize(text)
    secs = sections.split(norm, kind)
    sec_tokens = [[w for sen in s["sentences"] for w in _words(sen["text"])] for s in secs]
    tokens = [w for st in sec_tokens for w in st]
    if not tokens:
        raise ValueError("empty")
    n_sent = sum(len(s["sentences"]) for s in secs)
    nltk_block = {
        "nltk_version": nltk.__version__,
        "counts": {"n_sentences": n_sent, "n_words": len(tokens),
                   "n_types": len(set(tokens))},
        "sentiment": _sentiment(secs),
        "richness": {
            "overall": _richness(tokens),
            "sections": [dict(index=s["index"], **_richness(st))
                         for s, st in zip(secs, sec_tokens)],
        },
        "top_words": _top(tokens, TOP_WORDS, kind),
        "section_top_words": [{"index": s["index"], "words": _top(st, SECTION_TOP_WORDS, kind)}
                              for s, st in zip(secs, sec_tokens)],
        "collocations": _collocations(tokens),
        "lemma_richness": None,
    }
    return {"text": norm, "sections": secs, "nltk": nltk_block}

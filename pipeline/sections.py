"""Deterministic sectioning shared by the NLTK and spaCy code (stdlib + nltk only)."""
import re

from nltk.tokenize import PunktTokenizer

_PUNKT = None


def _punkt():
    global _PUNKT
    if _PUNKT is None:
        _PUNKT = PunktTokenizer("english")
    return _PUNKT


def normalize(text: str) -> str:
    """CRLF/CR -> LF, strip trailing spaces per line, 3+ newlines -> 2, strip ends. Idempotent."""
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = "\n".join(line.rstrip() for line in text.split("\n"))
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _block_units(text, start, end, kind):
    """Return (char_start, char_end) spans of units inside text[start:end]."""
    block = text[start:end]
    spans = []
    if kind == "lyrics":
        pos = 0
        for line in block.split("\n"):
            stripped = line.strip()
            if stripped:
                s = pos + (len(line) - len(line.lstrip()))
                spans.append((start + s, start + s + len(stripped)))
            pos += len(line) + 1
    else:
        for s, e in _punkt().span_tokenize(block):
            if block[s:e].strip():
                spans.append((start + s, start + e))
    return spans


def _blocks(text):
    """Spans of blocks separated by blank lines (offsets into text)."""
    spans, pos = [], 0
    for part in text.split("\n\n"):
        if part.strip():
            spans.append((pos, pos + len(part)))
        pos += len(part) + 2
    return spans


def split(text: str, kind: str) -> list:
    """Split a normalize()d text into sections; see docs/plan.md section 3.1."""
    if kind not in ("speech", "lyrics", "review"):
        raise ValueError("unknown kind: %r" % (kind,))
    if not text.strip():
        return []
    per_block = []  # list of lists of unit spans
    for bs, be in _blocks(text):
        units = _block_units(text, bs, be, kind)
        if units:
            per_block.append(units)
    if not per_block:
        return []
    flat = [u for block in per_block for u in block]
    sentences = [
        {"index": i, "char_start": s, "char_end": e, "text": text[s:e]}
        for i, (s, e) in enumerate(flat)
    ]
    if len(per_block) >= 2:
        rule = "stanzas" if kind == "lyrics" else "paragraphs"
        word = "Stanza" if kind == "lyrics" else "Paragraph"
        groups, i = [], 0
        for block in per_block:
            groups.append(sentences[i:i + len(block)])
            i += len(block)
    else:
        rule, word = "equal_chunks", "Part"
        n = len(sentences)
        k = min(5, max(1, n // 3))
        base, extra = divmod(n, k)
        groups, i = [], 0
        for c in range(k):
            size = base + (1 if c < extra else 0)
            groups.append(sentences[i:i + size])
            i += size
    return [
        {
            "index": idx,
            "label": "%s %d" % (word, idx + 1),
            "rule": rule,
            "char_start": g[0]["char_start"],
            "char_end": g[-1]["char_end"],
            "sentences": g,
        }
        for idx, g in enumerate(groups)
    ]

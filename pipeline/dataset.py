"""Loading, validation and seeded sampling for the review dataset.

Owner: dataset-curator (Dana). Every text comes from `data/corpus.json`, which records a
license and a credit for each entry. Nothing here touches the network: all data is read
from the local NLTK data folder (`NLTK_DATA`) or from `data/lyrics/`.

Sampling is seeded: `random.Random(seed)` on sorted fileids, never the module-level RNG.

Naming: `kind` is the content type used in code (`speech`, `lyrics`, `review`). `group` is the
section shown to readers (`speeches`, `songs`, `reviews`). The `lyrics` kind is the `songs` group.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_MANIFEST = "data/corpus.json"
KINDS = ("speech", "lyrics", "review")
_ID_RE = re.compile(r"^[a-z0-9-]+$")


def load_manifest(path: str = DEFAULT_MANIFEST) -> dict:
    """Read and validate `data/corpus.json`. A relative path that is missing from the
    current directory is also looked up under the repo root."""
    p = Path(path)
    if not p.is_absolute() and not p.exists():
        p = REPO_ROOT / p
    with open(p, encoding="utf-8") as f:
        manifest = json.load(f)
    validate_manifest(manifest)
    return manifest


def validate_manifest(manifest: dict) -> None:
    """Raise ValueError if the manifest breaks a curator rule (license, credit, ids)."""
    if manifest.get("schema_version") != "1.0.0":
        raise ValueError("schema_version must be 1.0.0")
    groups = {g["id"] for g in manifest["groups"]}
    if len(groups) != len(manifest["groups"]):
        raise ValueError("duplicate group id")
    seen = set()
    for t in manifest["texts"]:
        tid = t["id"]
        if not _ID_RE.match(tid):
            raise ValueError(f"bad id {tid!r}")
        if tid in seen:
            raise ValueError(f"duplicate id {tid!r}")
        seen.add(tid)
        if t["group"] not in groups:
            raise ValueError(f"{tid}: unknown group {t['group']!r}")
        if t["kind"] not in KINDS:
            raise ValueError(f"{tid}: unknown kind {t['kind']!r}")
        src = t["source"]
        if not (isinstance(src.get("license"), str) and src["license"].strip()):
            raise ValueError(f"{tid}: no recorded license")
        if not (isinstance(src.get("credit"), str) and src["credit"].strip()):
            raise ValueError(f"{tid}: no recorded credit")
        if src.get("type") not in ("nltk", "file"):
            raise ValueError(f"{tid}: unknown source type {src.get('type')!r}")
        if not _is_str_list(src.get("caveats", [])):
            raise ValueError(f"{tid}: caveats must be a list of strings")
    for d in manifest["datasets"]:
        for key in ("id", "name", "license", "license_source", "citation", "url", "version", "used_for"):
            if not d.get(key):
                raise ValueError(f"dataset {d.get('id')!r}: missing {key}")
        if not _is_str_list(d.get("license_caveats")):
            raise ValueError(f"dataset {d.get('id')!r}: license_caveats must be a list of strings")
    seed = manifest["eval"]["movie_reviews"]["seed"]
    if not isinstance(seed, int) or isinstance(seed, bool):
        raise ValueError("eval.movie_reviews.seed must be an int")


def _is_str_list(value) -> bool:
    return isinstance(value, list) and all(isinstance(v, str) and v.strip() for v in value)


def library_review_fileids(manifest: dict | None = None) -> set[str]:
    """movie_reviews fileids used by the library's review entries (e.g. `pos/cv000_29590.txt`)."""
    manifest = manifest if manifest is not None else load_manifest()
    return {
        t["source"]["fileid"]
        for t in manifest["texts"]
        if t["source"]["type"] == "nltk" and t["source"]["corpus"] == "movie_reviews"
    }


def _read_source(source: dict) -> str:
    if source["type"] == "nltk":
        import nltk.corpus

        corpus = getattr(nltk.corpus, source["corpus"])
        return corpus.raw(source["fileid"])
    return (REPO_ROOT / source["path"]).read_text(encoding="utf-8")


def _display_source(text_entry: dict) -> str:
    """Raw text for a manifest entry. movie_reviews files are shipped tokenized
    (`it 's , film .`), so they are detokenized for display, as the manifest note says."""
    source = text_entry["source"]
    if source["type"] == "nltk" and source["corpus"] == "movie_reviews":
        return detokenize_review(source["fileid"])
    return _read_source(source)


def load_library(manifest: dict | None = None) -> list[dict]:
    """All library texts in manifest order. `text` is `sections.normalize(raw)`, where raw is
    the file text, or the detokenized review for movie_reviews entries.

    Imports `pipeline.sections` lazily, so the eval helpers work without it.
    """
    from . import sections

    manifest = manifest if manifest is not None else load_manifest()
    library = []
    for t in manifest["texts"]:
        library.append(
            {
                "id": t["id"],
                "group": t["group"],
                "kind": t["kind"],
                "title": t["title"],
                "author": t["author"],
                "year": t["year"],
                "label": t["label"],
                "text": sections.normalize(_display_source(t)),
                "source": dict(t["source"]),
            }
        )
    return library


def detokenize_review(fileid: str) -> str:
    """Display form of a movie_reviews file: each line detokenized, lines joined by a space."""
    from nltk.corpus import movie_reviews
    from nltk.tokenize.treebank import TreebankWordDetokenizer

    detok = TreebankWordDetokenizer()
    lines = [ln for ln in movie_reviews.raw(fileid).splitlines() if ln.strip()]
    return " ".join(detok.detokenize(ln.split()) for ln in lines)


def eval_reviews(subset: str = "sample", manifest: dict | None = None) -> list[dict]:
    """movie_reviews for evaluation, sorted by fileid.

    subset="sample": `n_per_label` pos and `n_per_label` neg, drawn with
    `random.Random(seed)` from the sorted fileids of each label (seed and n from the manifest).
    subset="full": all 2,000 reviews.
    Each item: {"fileid", "label", "raw", "text"}.
    """
    import random

    from nltk.corpus import movie_reviews

    if subset not in ("sample", "full"):
        raise ValueError(f"unknown subset {subset!r}")
    cfg = (manifest if manifest is not None else load_manifest())["eval"]["movie_reviews"]
    pos = sorted(movie_reviews.fileids("pos"))
    neg = sorted(movie_reviews.fileids("neg"))
    if subset == "full":
        chosen = pos + neg
    else:
        rng = random.Random(cfg["seed"])
        n = cfg["n_per_label"]
        chosen = rng.sample(pos, n) + rng.sample(neg, n)
    return [
        {
            "fileid": fid,
            "label": fid.split("/", 1)[0],
            "raw": movie_reviews.raw(fid),
            "text": detokenize_review(fid),
        }
        for fid in sorted(chosen)
    ]


def eval_sentences() -> list[dict]:
    """All sentence_polarity snippets: [{"text", "label"}], neg file then pos file, file order.

    `text` is the raw line (stripped). VADER on these lines gives the 0.612 baseline.
    """
    from nltk.corpus import sentence_polarity

    items = []
    for label, fileid in (("neg", "rt-polarity.neg"), ("pos", "rt-polarity.pos")):
        for line in sentence_polarity.raw(fileid).splitlines():
            if line.strip():
                items.append({"text": line.strip(), "label": label})
    return items

"""Build step: run NLTK + spaCy over the corpus and write deterministic JSON.

    python -m pipeline.build --out site/data [--manifest data/corpus.json] [--only ID]

Writes ``index.json``, ``texts/<id>.json`` and ``build_info.json`` under ``--out``.
Never touches ``eval.json`` or anything else in ``--out`` (the evaluator and the Pyodide
bundler write their own files).  Every file is validated against ``schema/*.schema.json``
and the size budgets are enforced; any failure exits non-zero.

Output is byte-identical across runs except ``build_info.git_sha``.  No timestamps.
"""
from __future__ import annotations

import argparse
import json
import os
import platform
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
SCHEMA_DIR = REPO_ROOT / "schema"
SCHEMA_VERSION = "1.0.0"
PYODIDE_VERSION = "314.0.8"
CHARTJS_VERSION = "4.6.1"

BUDGET_INDEX = 100 * 1024
BUDGET_TEXT = 80 * 1024
BUDGET_TOTAL = 5 * 1024 * 1024

SPACY_BATCH_SIZE = 64

SOURCE_DROP = ("type", "corpus", "fileid", "path")


class BuildError(RuntimeError):
    pass


def dumps(obj) -> str:
    return json.dumps(obj, sort_keys=True, ensure_ascii=False,
                      separators=(",", ":"), allow_nan=False)


def write_json(path: Path, obj) -> int:
    data = (dumps(obj) + "\n").encode("utf-8")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    return len(data)


def _validators():
    from jsonschema import Draft202012Validator

    out = {}
    for name in ("index", "text", "build_info"):
        schema = json.loads((SCHEMA_DIR / f"{name}.schema.json").read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(schema)
        out[name] = Draft202012Validator(schema)
    return out


def validate(validator, obj, what: str) -> None:
    errors = sorted(validator.iter_errors(obj), key=lambda e: list(map(str, e.absolute_path)))
    if errors:
        e = errors[0]
        where = "/".join(map(str, e.absolute_path)) or "<root>"
        raise BuildError(f"{what}: schema violation at {where}: {e.message[:200]} "
                         f"({len(errors)} error(s))")


def git_sha() -> str:
    ref = os.environ.get("COMMIT_REF")
    if ref:
        return ref[:7]
    try:
        out = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=REPO_ROOT,
                             capture_output=True, text=True, timeout=10)
        if out.returncode == 0 and out.stdout.strip():
            return out.stdout.strip()
    except (OSError, subprocess.SubprocessError):
        pass
    return "unknown"


def public_source(source: dict) -> dict:
    s = {k: v for k, v in source.items() if k not in SOURCE_DROP}
    for k in ("url", "note"):
        s.setdefault(k, None)
    return s


def build_text(entry: dict, doc, r: dict, nltk_features, spacy_features) -> dict:
    """One ``texts/<id>.json`` object.

    ``r`` is the single ``nltk_features.analyze`` result for this text and ``doc`` the spaCy
    Doc of ``r["text"]``; offsets are only valid when both saw the same string.
    """
    if doc.text != r["text"]:
        raise BuildError(f"{entry['id']}: spaCy doc text differs from the NLTK-normalised text")
    r["nltk"]["lemma_richness"] = nltk_features.lemma_richness(spacy_features.lemmas(doc))
    sp = spacy_features.extract(doc, r["sections"])
    want = [s["index"] for s in r["sections"]]
    got = [s["index"] for s in sp["sections"]]
    if got != want:
        raise BuildError(f"{entry['id']}: spacy.sections indexes {got} != sections indexes {want}")
    return {
        "schema_version": SCHEMA_VERSION,
        "id": entry["id"], "group": entry["group"], "kind": entry["kind"],
        "title": entry["title"], "author": entry["author"], "year": entry["year"],
        "label": entry["label"],
        "source": public_source(entry["source"]),
        "text": r["text"], "sections": r["sections"], "nltk": r["nltk"], "spacy": sp,
    }


def index_row(t: dict) -> dict:
    ent = t["spacy"]["entities"]
    n_entities = len({(g, e["key"]) for g in ("people", "places", "groups") for e in ent[g]})
    nl = t["nltk"]
    return {
        "id": t["id"], "group": t["group"], "kind": t["kind"], "title": t["title"],
        "author": t["author"], "year": t["year"], "label": t["label"],
        "n_words": nl["counts"]["n_words"], "n_sentences": nl["counts"]["n_sentences"],
        "n_sections": len(t["sections"]),
        "compound_mean": nl["sentiment"]["compound_mean"],
        "sentiment_label": nl["sentiment"]["label"],
        "mattr": nl["richness"]["overall"]["mattr"],
        "n_entities": n_entities,
    }


def human(n: int) -> str:
    return f"{n / 1024:.1f} KB"


def build(out_dir: Path, manifest_path: str = "data/corpus.json", only: str | None = None) -> dict:
    import nltk
    import spacy

    from . import dataset, nltk_features, spacy_features

    validators = _validators()
    manifest = dataset.load_manifest(manifest_path)
    library = dataset.load_library(manifest)
    if only is not None:
        library = [e for e in library if e["id"] == only]
        if not library:
            raise BuildError(f"--only {only!r}: no such id in manifest")

    nlp = spacy_features.load_nlp()
    # NLTK first (it fixes the normalised text), then spaCy in one batched pass.
    results = [nltk_features.analyze(e["text"], e["kind"]) for e in library]
    docs = list(nlp.pipe([r["text"] for r in results], batch_size=SPACY_BATCH_SIZE))

    texts = []
    for entry, r, doc in zip(library, results, docs):
        t = build_text(entry, doc, r, nltk_features, spacy_features)
        validate(validators["text"], t, f"texts/{t['id']}.json")
        texts.append(t)

    out_dir.mkdir(parents=True, exist_ok=True)
    texts_dir = out_dir / "texts"
    texts_dir.mkdir(exist_ok=True)
    sizes = {}
    for t in texts:
        n = write_json(texts_dir / f"{t['id']}.json", t)
        if n > BUDGET_TEXT:
            raise BuildError(f"texts/{t['id']}.json is {human(n)}, budget {human(BUDGET_TEXT)}")
        sizes[f"texts/{t['id']}.json"] = n

    if only is None:
        keep = {f"{t['id']}.json" for t in texts}
        for stale in sorted(texts_dir.glob("*.json")):
            if stale.name not in keep:
                stale.unlink()
        index = {"schema_version": SCHEMA_VERSION,
                 "groups": manifest["groups"],
                 "texts": [index_row(t) for t in texts]}
        validate(validators["index"], index, "index.json")
        n = write_json(out_dir / "index.json", index)
        if n > BUDGET_INDEX:
            raise BuildError(f"index.json is {human(n)}, budget {human(BUDGET_INDEX)}")
        sizes["index.json"] = n

        info = {"schema_version": SCHEMA_VERSION, "python": platform.python_version(),
                "nltk": nltk.__version__, "spacy": spacy.__version__,
                "model": f"{spacy_features.MODEL_NAME} {spacy_features.MODEL_VERSION}",
                "pyodide": PYODIDE_VERSION, "chartjs": CHARTJS_VERSION,
                "git_sha": git_sha(), "n_texts": len(texts)}
        validate(validators["build_info"], info, "build_info.json")
        sizes["build_info.json"] = write_json(out_dir / "build_info.json", info)

    total = sum(p.stat().st_size for p in out_dir.rglob("*") if p.is_file())
    print_report(sizes, total)
    if total > BUDGET_TOTAL:
        raise BuildError(f"{out_dir} is {human(total)}, budget {human(BUDGET_TOTAL)}")
    return {"texts": texts, "sizes": sizes, "total": total}


def print_report(sizes: dict, total: int) -> None:
    print("size report")
    width = max((len(k) for k in sizes), default=10)
    for name in sorted(sizes):
        budget = BUDGET_INDEX if name == "index.json" else BUDGET_TEXT if name.startswith("texts/") else None
        extra = f"  (budget {human(budget)})" if budget else ""
        print(f"  {name:<{width}}  {sizes[name]:>8} B  {human(sizes[name]):>9}{extra}")
    print(f"  {'TOTAL (out dir)':<{width}}  {total:>8} B  {human(total):>9}  (budget {human(BUDGET_TOTAL)})")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--out", required=True, help="output directory, e.g. site/data")
    ap.add_argument("--manifest", default="data/corpus.json")
    ap.add_argument("--only", default=None, help="build a single text id (skips index/build_info)")
    args = ap.parse_args(argv)
    try:
        build(Path(args.out), args.manifest, args.only)
    except (BuildError, RuntimeError, ValueError, OSError, KeyError) as exc:
        print(f"build failed: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())

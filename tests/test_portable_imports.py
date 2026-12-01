"""Browser-portable modules import only stdlib + nltk + the sibling `.sections` (CLAUDE.md rule 3).

One stray `import numpy` / `import regex` / `import spacy` would pass CPython tests and only fail in Pyodide.
"""
import ast
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
ALLOWED_TOP = set(sys.stdlib_module_names) | {"nltk"}


def imports(path):
    for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
        if isinstance(node, ast.Import):
            for a in node.names:
                yield a.name.split(".")[0], None, node.lineno
        elif isinstance(node, ast.ImportFrom):
            yield (node.module or "").split(".")[0] if not node.level else "", node, node.lineno


@pytest.mark.parametrize("name", ["nltk_features", "sections"])
def test_browser_portable_imports(name):
    f = ROOT / "pipeline" / f"{name}.py"
    bad = []
    for top, node, line in imports(f):
        if node is not None and node.level:  # relative import: only `.sections` (or `from . import sections`)
            ok = node.level == 1 and ((node.module == "sections") or (node.module is None and {a.name for a in node.names} <= {"sections"}))
            if not ok:
                bad.append(f"line {line}: relative import {'.' * node.level}{node.module or ''}")
        elif top not in ALLOWED_TOP:
            bad.append(f"line {line}: {top}")
    assert not bad, f"{f.name} must import only stdlib + nltk + .sections: {bad}"


def test_import_checker_catches_violations(tmp_path):
    f = tmp_path / "m.py"
    f.write_text("import numpy\nimport regex as re\nfrom spacy import x\nimport json\nfrom . import sections\n")
    tops = [t for t, _, _ in imports(f)]
    assert [t for t in tops if t and t not in ALLOWED_TOP] == ["numpy", "regex", "spacy"]

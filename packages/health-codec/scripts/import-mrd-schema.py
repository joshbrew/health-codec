"""Import inert schema/docs from an explicitly supplied pinned upstream checkout.

python import-mrd-schema.py PATH_TO_ISMRMRD_MRD_CHECKOUT [--check]
No downloads, vendor imports, code execution, or non-stdlib dependencies.
"""

import ast
import hashlib
import json
from pathlib import Path
import sys

upstream = Path(sys.argv[1]).resolve()
target = Path(__file__).resolve().parents[1] / "src/integrations/mrd/schema"
expected = {
    "python/mrd/protocols.py": "1f765886b107150b217b8f7b6cca3192d7172c1e643315b1d63bac84b3359877",
    "python/mrd/types.py": "cd7e1c9d2766bd5f217d9ac7f8c0e0037680971f96cdd06e99b1cd34d405fda6",
    "LICENSE": "7513aa59a5773dd243aeba5663f4fe2fe1529d6f7c9a169300bdcdfbc2608c86",
}
for name, digest in expected.items():
    if hashlib.sha256((upstream / name).read_bytes()).hexdigest() != digest:
        raise SystemExit("Source differs from the pinned MRD2.2.1 checkout: " + name)
outputs = {}
tree = ast.parse((upstream / "python/mrd/protocols.py").read_text(encoding="utf-8"))
for node in tree.body:
    if isinstance(node, ast.ClassDef) and node.name in (
        "MrdWriterBase",
        "MrdNoiseCovarianceWriterBase",
    ):
        assignment = next(
            n
            for n in node.body
            if isinstance(n, ast.Assign)
            and any(isinstance(t, ast.Name) and t.id == "schema" for t in n.targets)
        )
        raw = ast.literal_eval(assignment.value)
        outputs["mrd.json" if node.name == "MrdWriterBase" else "noise.json"] = (
            raw.encode("utf-8")
        )
definitions = {d["name"]: d for d in json.loads(outputs["mrd.json"])["types"]}
docs = {}
tree = ast.parse((upstream / "python/mrd/types.py").read_text(encoding="utf-8"))
for node in tree.body:
    if not isinstance(node, ast.ClassDef) or node.name not in definitions:
        continue
    fields = definitions[node.name].get("fields", [])
    annotations = [
        (i, n) for i, n in enumerate(node.body) if isinstance(n, ast.AnnAssign)
    ]
    for field, (i, annotation) in zip(fields, annotations):
        if (
            i + 1 < len(node.body)
            and isinstance(node.body[i + 1], ast.Expr)
            and isinstance(node.body[i + 1].value, ast.Constant)
            and isinstance(node.body[i + 1].value.value, str)
        ):
            docs.setdefault(node.name, {})[field["name"]] = node.body[i + 1].value.value
outputs["field-docs.json"] = (json.dumps(docs, indent=2) + "\n").encode("utf-8")
outputs["LICENSE"] = (upstream / "LICENSE").read_bytes()
for name, content in outputs.items():
    if "--check" in sys.argv:
        if (target / name).read_bytes() != content:
            raise SystemExit("Bundled MRD source differs: " + name)
    else:
        (target / name).write_bytes(content)
print(
    json.dumps(
        {
            "sourceFilesVerified": len(expected),
            "bundledOutputs": len(outputs),
            "executedVendorCode": False,
            "check": "--check" in sys.argv,
        }
    )
)

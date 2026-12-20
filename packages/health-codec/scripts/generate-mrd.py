"""Generate inert MRD descriptors/types from the pinned, bundled protocol JSON.

No imports of vendor code, YAML parser, schema fetching or runtime Python dependency.
--check detects drift without writing. Protocol schema must remain byte-for-byte pinned.
"""

import json
import hashlib
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
OWNED = ROOT / "src/integrations/mrd"
raw = (OWNED / "schema/mrd.json").read_text(encoding="utf-8")
noise_raw = (OWNED / "schema/noise.json").read_text(encoding="utf-8")
model = json.loads(raw)
noise = json.loads(noise_raw)
types = {}
for item in model["types"] + noise["types"]:
    name = item["name"]
    if name in types:
        assert types[name] == item, "Conflicting type " + name
    types[name] = item
docs = json.loads((OWNED / "schema/field-docs.json").read_text(encoding="utf-8"))
numeric = {
    "int8",
    "uint8",
    "int16",
    "uint16",
    "int32",
    "uint32",
    "int64",
    "uint64",
    "float32",
    "float64",
    "complexfloat32",
    "complexfloat64",
}
primitives = {
    k: ("bigint" if k in ("int64", "uint64", "size", "time") else "number")
    for k in numeric | {"size", "time"}
}
primitives.update(
    {
        "string": "string",
        "bool": "boolean",
        "date": "MrdDate",
        "datetime": "MrdDateTime",
    }
)


def shape(dimensions):
    if dimensions is None:
        return "readonly bigint[]"
    if isinstance(dimensions, int):
        return "readonly [" + ", ".join(["bigint"] * dimensions) + "]"
    return (
        "readonly ["
        + ", ".join(
            str(d["length"]) + "n" if "length" in d else "bigint" for d in dimensions
        )
        + "]"
    )


def ts(t, env=None):
    env = env or {}
    if t is None:
        return "null"
    if isinstance(t, str):
        if t in env:
            return ts(env[t])
        if t in primitives:
            return primitives[t]
        if t.startswith("Generic:"):
            return t[8:]
        assert t.startswith("Mrd."), t
        return "Mrd" + t[4:]
    if isinstance(t, list):
        if len(t) == 2 and t[0] is None:
            return ts(t[1], env) + " | null"
        return " | ".join(
            (
                "null"
                if v is None
                else "{readonly kind: "
                + json.dumps(v["tag"])
                + "; readonly value: "
                + ts(v["type"], env)
                + "}"
            )
            for v in t
        )
    if "name" in t:
        definition = types[t["name"][4:]]
        bindings = {
            k: env.get(v, v) if isinstance(v, str) else v
            for k, v in zip(definition.get("typeParameters", []), t["typeArguments"])
        }
        # Fully resolve generic records/arrays, keeping concrete aliases readable.
        return (
            ts(definition["type"], bindings)
            if "type" in definition
            else "Mrd"
            + definition["name"]
            + "<"
            + ", ".join(ts(v, env) for v in t["typeArguments"])
            + ">"
        )
    if "vector" in t:
        return "readonly (" + ts(t["vector"]["items"], env) + ")[]"
    if "map" in t:
        assert t["map"]["keys"] == "string"
        return "ReadonlyMap<string, " + ts(t["map"]["values"], env) + ">"
    if "array" in t:
        a = t["array"]
        it = (
            env.get(a["items"], a["items"])
            if isinstance(a["items"], str)
            else a["items"]
        )
        if it in numeric if isinstance(it, str) else False:
            return (
                "MrdNumericArray<"
                + json.dumps(it)
                + ", "
                + shape(a.get("dimensions"))
                + ">"
            )
        if isinstance(it, str) and it.startswith("Generic:"):
            return "MrdNumericArray<" + it[8:] + ", " + shape(a.get("dimensions")) + ">"
        return "MrdObjectArray<" + ts(it, env) + ", " + shape(a.get("dimensions")) + ">"
    raise ValueError(t)


lines = [
    'import type {MrdNumericType,MrdNumericArray,MrdObjectArray,MrdDate,MrdDateTime} from "./types.js";'
]
for name, definition in types.items():
    parameters = definition.get("typeParameters", [])
    # Generic types use numeric datatype tokens, not number values; aliases instantiate them below.
    env = {p: "Generic:" + p for p in parameters}
    suffix = (
        "<" + ", ".join(p + " extends MrdNumericType" for p in parameters) + ">"
        if parameters
        else ""
    )
    if "fields" in definition:
        lines.append("export interface Mrd" + name + suffix + " {")
        for field in definition["fields"]:
            note = docs.get(name, {}).get(field["name"], "")
            if note:
                lines.append(
                    "/** " + note.replace("*/", "* /").replace("\n", " ") + " */"
                )
            lines.append(
                "readonly " + field["name"] + ": " + ts(field["type"], env) + ";"
            )
        lines.append("}")
    elif "values" in definition:
        integer = (
            "bigint" if definition.get("base") in ("uint64", "int64") else "number"
        )
        lines.append(
            "/** Native enum/flag value, including unrecognized producer values; see the named constant map. */"
        )
        lines.append("export type Mrd" + name + " = " + integer + ";")
        vals = ", ".join(
            json.dumps(v["symbol"])
            + ": "
            + str(v["value"])
            + ("n" if integer == "bigint" else "")
            for v in definition["values"]
        )
        lines.append("export const mrd" + name + " = {" + vals + "} as const;")
    elif isinstance(definition.get("type"), dict) and "name" in definition["type"]:
        t = definition["type"]
        base = types[t["name"][4:]]
        env = dict(zip(base["typeParameters"], t["typeArguments"]))
        if "fields" in base:
            lines.append("export interface Mrd" + name + " {")
            for field in base["fields"]:
                note = docs.get(base["name"], {}).get(field["name"], "")
                if note:
                    lines.append(
                        "/** " + note.replace("*/", "* /").replace("\n", " ") + " */"
                    )
                lines.append(
                    "readonly " + field["name"] + ": " + ts(field["type"], env) + ";"
                )
            lines.append("}")
        else:
            lines.append("export type Mrd" + name + " = " + ts(base["type"], env) + ";")
    else:
        lines.append(
            "export type Mrd"
            + name
            + suffix
            + " = "
            + ts(definition["type"], env)
            + ";"
        )
digest = hashlib.sha256(raw.encode()).hexdigest()
banner = (
    "/** Generated by scripts/generate-mrd.py from pinned MRD2.2.1 protocol JSON.\n * Schema SHA-256 "
    + digest
    + ". Schema license: src/integrations/mrd/schema/LICENSE. */\n"
)
output = {
    OWNED / "model.ts": banner + "\n".join(lines) + "\n",
    OWNED / "schema.ts": banner
    + "export const mrdProtocolSchema = "
    + json.dumps(raw)
    + ";\nexport const mrdNoiseSchema = "
    + json.dumps(noise_raw)
    + ";\nexport const mrdTypes = "
    + json.dumps(types, indent=2)
    + " as const;\n",
}
for file, content in output.items():
    if "--check" in sys.argv:
        assert file.read_text(encoding="utf-8") == content, "Stale " + file.name
    else:
        file.write_text(content, encoding="utf-8", newline="\n")
print(
    json.dumps(
        {
            "namedTypes": len(types),
            "streamVariants": len(types["StreamItem"]["type"]),
            "schemaSha256": digest,
            "check": "--check" in sys.argv,
        }
    )
)

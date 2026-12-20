"""Generate BICEPS type hints and inert schema from the pinned sdc11073 3.0.0 wheel.
Stdlib only. No network/schema imports executed. --check compares without writing.
"""

import json, hashlib, sys
from pathlib import Path
import xml.etree.ElementTree as E

ROOT = Path(__file__).resolve().parents[1]
OWNED = ROOT / "src/integrations/sdc"
X = "{http://www.w3.org/2001/XMLSchema}"
URIS = {
    p: "http://standards.ieee.org/downloads/11073/11073-10207-2017/" + v
    for p, v in [("pm", "participant"), ("msg", "message"), ("ext", "extension")]
}
URIS["xsd"] = "http://www.w3.org/2001/XMLSchema"
T = {}
G = {}
EL = {}
hashes = {}


def doc(n):
    return "\n".join(
        "".join(e.itertext()).strip()
        for e in n.findall(X + "annotation/" + X + "documentation")
    )


def ann(n):
    d = doc(n)
    return {"doc": d} if d else {}


def q(s):
    return s.replace("tns:", "ext:")


def simple(n):
    out = {"kind": "simple", **ann(n)}
    for c in n:
        k = c.tag.removeprefix(X)
        if k == "annotation":
            continue
        if k == "list":
            out.update(list=q(c.attrib["itemType"]))
            continue
        if k == "union":
            out.update(union=[q(x) for x in c.attrib["memberTypes"].split()])
            continue
        assert k == "restriction", k
        out["base"] = q(c.attrib["base"])
        for f in c:
            key = f.tag.removeprefix(X)
            assert key in [
                "enumeration",
                "minInclusive",
                "maxInclusive",
                "minLength",
            ], key
            if key == "enumeration":
                out.setdefault("enum", []).append(f.attrib["value"])
            else:
                out[key] = f.attrib["value"]
    return out


def typ(n, key):
    if n.tag == X + "simpleType":
        T[key] = simple(n)
        return
    out = {"kind": "complex", "attributes": [], "elements": [], **ann(n)}
    T[key] = out
    ext = n.find(X + "complexContent/" + X + "extension")
    if ext is None:
        ext = n.find(X + "simpleContent/" + X + "extension")
    body = ext if ext is not None else n
    if ext is not None:
        out["base"] = q(ext.attrib["base"])
        if n.find(X + "simpleContent") is not None:
            out["text"] = True
    for c in body:
        k = c.tag.removeprefix(X)
        if k == "annotation":
            continue
        if k == "attributeGroup":
            out.setdefault("groups", []).append(q(c.attrib["ref"]))
            continue
        if k == "attribute":
            out["attributes"].append(field(c, key, False))
            continue
        assert k == "sequence", (key, k)
        pending = list(c)
        while pending:
            e = pending.pop(0)
            if e.tag == X + "sequence":
                assert not e.attrib
                pending = list(e) + pending
                continue
            ek = e.tag.removeprefix(X)
            if ek == "any":
                assert e.attrib == {
                    "namespace": "##other",
                    "processContents": "lax",
                    "minOccurs": "0",
                    "maxOccurs": "unbounded",
                }
                out["any"] = True
                continue
            assert ek == "element", ek
            out["elements"].append(field(e, key, True))


def field(n, parent, element, global_element=False):
    a = n.attrib
    if "ref" in a:
        ref = q(a["ref"])
        return {
            "name": ref.split(":")[1],
            "ref": ref,
            "min": int(a.get("minOccurs", "1")),
            "max": (
                None
                if a.get("maxOccurs") == "unbounded"
                else int(a.get("maxOccurs", "1"))
            ),
            **ann(n),
        }
    name = a["name"]
    out = {"name": name, **ann(n)}
    if element:
        out.update(
            min=int(a.get("minOccurs", "1")),
            max=(
                None
                if a.get("maxOccurs") == "unbounded"
                else int(a.get("maxOccurs", "1"))
            ),
        )
    else:
        out["required"] = a.get("use") == "required"
    if "type" in a:
        out["type"] = q(a["type"])
    else:
        inline = n.find(X + "simpleType")
        inline = inline if inline is not None else n.find(X + "complexType")
        assert inline is not None
        out["type"] = parent if global_element else parent + "_" + name
        typ(inline, out["type"])
    return out


for file, p in [
    ("BICEPS_ParticipantModel.xsd", "pm"),
    ("BICEPS_MessageModel.xsd", "msg"),
    ("ExtensionPoint.xsd", "ext"),
]:
    raw = (OWNED / "schema" / file).read_bytes()
    hashes[file] = hashlib.sha256(raw).hexdigest()
    r = E.fromstring(raw)
    assert r.attrib["targetNamespace"] == URIS[p]
    for n in r:
        k = n.tag.removeprefix(X)
        if k in ["annotation", "import"]:
            continue
        key = p + ":" + n.attrib["name"]
        if k == "attribute":
            assert key == "ext:MustUnderstand"
            continue
        if k == "attributeGroup":
            G[key] = [field(a, key, False) for a in n if a.tag == X + "attribute"]
            continue
        if k == "element":
            f = field(n, key, True, True)
            EL[key] = {"type": f["type"], "namespace": URIS[p], **ann(n)}
            continue
        assert k in ["simpleType", "complexType"], k
        typ(n, key)


# Flatten inheritance and attribute groups deterministically; simple-content base stays explicit.
def flattened(key, seen=()):
    assert key not in seen
    o = T[key]
    if o["kind"] == "simple":
        return o
    out = dict(o)
    attrs = []
    elements = []
    if "base" in o and o["base"] in T and T[o["base"]]["kind"] == "complex":
        b = flattened(o["base"], (*seen, key))
        attrs += b["attributes"]
        elements += b["elements"]
        out["text"] = b.get("text", False)
    for g in o.get("groups", []):
        attrs += G[g]
    out["attributes"] = attrs + o["attributes"]
    out["elements"] = elements + o["elements"]
    for what in ["attributes", "elements"]:
        assert len({v["name"] for v in out[what]}) == len(out[what]), (key, what)
    return out


T = {k: flattened(k) for k in T}
# Resolve element references, retaining their distinct namespaces.
for key, t in T.items():
    if t["kind"] == "simple":
        continue
    for f in t["elements"]:
        if "ref" in f:
            f.update(type=EL[f["ref"]]["type"], namespace=EL[f["ref"]]["namespace"])
        else:
            f["namespace"] = URIS[key.split(":")[0]]


def tsname(k):
    return "Sdc" + "".join(x[0].upper() + x[1:] for x in k.replace(":", "_").split("_"))


def isdesc(k, b):
    return k == b or T[k].get("base") in T and isdesc(T[k]["base"], b)


def ts(k, poly=True):
    if k.startswith("xsd:"):
        return "string"
    t = T[k]
    if t["kind"] == "simple":
        return tsname(k)
    keys = [x for x in T if T[x]["kind"] == "complex" and isdesc(x, k)] if poly else [k]
    return " | ".join(tsname(x) for x in keys)


def hint(d):
    return (
        "/** "
        + d.replace("*/", "* /").replace("\r", "").replace("\n", "\n * ")
        + " */\n"
        if d
        else ""
    )


lines = [
    "// Generated by scripts/generate-sdc.py; do not edit. Exact XML lexical scalars: no rounding/defaults.",
    'import type {XmlNode} from "../../files/xml.js";',
]
for k, t in T.items():
    lines.append(hint(t.get("doc", "")))
    if t["kind"] == "simple":
        value = (
            " | ".join(json.dumps(x) for x in t["enum"])
            if "enum" in t
            else f"readonly ({ts(t['list'])})[]" if "list" in t else "string"
        )
        lines.append(f"export type {tsname(k)} = {value};")
        continue
    lines.extend(
        [
            f"export interface {tsname(k)} {{",
            f" readonly type: {json.dumps(k)};",
            " readonly attributes: {",
        ]
    )
    for f in t["attributes"]:
        lines.extend(
            [
                hint(f.get("doc", "")),
                f' readonly {json.dumps(f["name"])}'
                + ("" if f["required"] else "?")
                + ": "
                + ts(f["type"])
                + ";",
            ]
        )
    lines.extend([" };", " readonly elements: {"])
    for f in t["elements"]:
        value = ts(f["type"])
        multi = f["max"] is None or f["max"] > 1
        if multi:
            value = f"readonly ({value})[]"
        lines.extend(
            [
                hint(f.get("doc", "")),
                f' readonly {json.dumps(f["name"])}'
                + ("?" if f["min"] == 0 and not multi else "")
                + ": "
                + value
                + ";",
            ]
        )
    lines.append(" };")
    if t.get("text"):
        lines.append(" readonly text: string;")
    if t.get("any"):
        lines.append(
            " /** Opaque foreign extensions. MustUnderstand remains explicit. */ readonly extensions: readonly XmlNode[];"
        )
    lines.append("}")
lines.append(
    "export const sdcStateTypes = Object.freeze("
    + json.dumps(
        [
            k
            for k, t in T.items()
            if t["kind"] == "complex" and isdesc(k, "pm:AbstractState")
        ]
    )
    + " as const);"
)
lines.append("export interface SdcTypeMap {")
for k, t in T.items():
    lines.append(f" readonly {json.dumps(k)}: {tsname(k)};")
lines.extend(["}", "export interface SdcMessageMap {"])
for k, e in EL.items():
    if k.startswith("msg:"):
        lines.append(f' readonly {json.dumps(k.split(":")[1])}: {ts(e["type"])};')
lines.extend(
    [
        "}",
        "export type SdcStateType = "
        + " | ".join(
            json.dumps(k)
            for k, t in T.items()
            if t["kind"] == "complex" and isdesc(k, "pm:AbstractState")
        )
        + ";",
        "export type SdcDescriptorType = "
        + " | ".join(
            json.dumps(k)
            for k, t in T.items()
            if t["kind"] == "complex" and isdesc(k, "pm:AbstractDescriptor")
        )
        + ";",
        "export type SdcMessageName = keyof SdcMessageMap;",
        "export type SdcMessage = SdcMessageMap[SdcMessageName];",
    ]
)
schema = {"namespaces": URIS, "hashes": hashes, "types": T, "elements": EL}


def compact(v):
    if isinstance(v, dict):
        return {k: compact(x) for k, x in v.items() if k != "doc"}
    if isinstance(v, list):
        return [compact(x) for x in v]
    return v


outputs = {
    OWNED / "model.ts": "\n".join(lines) + "\n",
    OWNED / "schema/model.json": json.dumps(schema, indent=2, ensure_ascii=True) + "\n",
    OWNED
    / "schema.ts": "// Generated by scripts/generate-sdc.py; do not edit.\nexport const sdcSchema = "
    + json.dumps(compact(schema), separators=(",", ":"), ensure_ascii=True)
    + " as const;\n",
}
for path, text in outputs.items():
    if "--check" in sys.argv:
        assert path.read_text(encoding="utf-8") == text, path
    else:
        path.write_text(text, encoding="utf-8", newline="\n")
print(
    json.dumps(
        {
            "types": len(T),
            "elements": len(EL),
            "complex": sum(t["kind"] == "complex" for t in T.values()),
            "sha256": hashes,
        }
    )
)

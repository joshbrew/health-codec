"""Independent stdlib XML-vs-IDL-model audit. No DDS runtime/generator import or network."""

import json
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
MODEL = json.loads((ROOT / "src/integrations/openice/schema/types.json").read_text())
MODULE = (
    ET.parse(ROOT / "src/integrations/openice/schema/published-types.xml")
    .getroot()
    .find("module")
)


def attributes(shape):
    kind = shape["kind"]
    if kind == "ref":
        return {"type": "nonBasic", "nonBasicTypeName": "ice::" + shape["name"]}
    if kind == "sequence":
        return {**attributes(shape["item"]), "sequenceMaxLength": str(shape["max"])}
    if kind in ("string", "wstring"):
        return {"type": kind, "stringMaxLength": str(shape["max"])}
    return {
        "type": {
            "long": "int32",
            "float": "float32",
            "octet": "byte",
            "boolean": "boolean",
        }[kind]
    }


structs = aliases = enums = fields = 0
for name, definition in MODEL["definitions"].items():
    kind = definition["kind"]
    tag = {"struct": "struct", "alias": "typedef", "enum": "enum"}[kind]
    node = MODULE.find(f"./{tag}[@name='{name}']")
    assert node is not None, name
    if kind == "alias":
        assert node.attrib == {"name": name, **attributes(definition["value"])}, name
        aliases += 1
    elif kind == "enum":
        assert [
            (x.attrib["name"], int(x.attrib.get("value", i)))
            for i, x in enumerate(node.findall("enumerator"))
        ] == list(zip(definition["values"], range(len(definition["values"])))), name
        enums += 1
    else:
        expected = {"name": name}
        ext = definition["extensibility"]
        if name == "Time_t":
            assert ext == "final"
            expected["nested"] = (
                "true"  # Explicitly audited published-XML profile difference.
            )
        elif ext == "nested":
            expected["nested"] = "true"
        elif ext != "default":
            expected["extensibility"] = ext
        assert node.attrib == expected, name
        actual = node.findall("member")
        assert len(actual) == len(definition["fields"]), name
        for field, element in zip(definition["fields"], actual):
            attrs = {"name": field["name"], **attributes(field["type"])}
            if field["key"]:
                attrs["key"] = "true"
            assert element.attrib == attrs, (name, field["name"])
            fields += 1
        structs += 1
assert (structs, aliases, enums) == (26, 9, 4)
print(
    json.dumps(
        {
            "definitions": 39,
            "structs": structs,
            "aliases": aliases,
            "enums": enums,
            "fields": fields,
            "documentedTimestampProfileDifferences": 1,
            "runtimeDependencies": 0,
        }
    )
)

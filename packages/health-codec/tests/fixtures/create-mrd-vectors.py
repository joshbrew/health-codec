"""Independent compatibility fixtures from pinned upstream generated Python writers.

Run: python create-mrd-vectors.py PATH_TO_AUDITED_MRD_PYTHON_PACKAGE
Uses existing NumPy; never downloads anything or imports production health-codec.
The bundled test JSON removes any runtime need for Python or upstream MRD.
"""

import sys, pathlib, json, inspect, typing, io, datetime, hashlib, base64
import numpy as np
import struct

source = pathlib.Path(sys.argv[1]).resolve()
sys.path.insert(0, str(source.parent))
import mrd.types as m
import mrd.binary as binary
import mrd.ndjson as ndjson
from mrd import yardl_types as yardl
from mrd.protocols import MrdWriterBase, MrdNoiseCovarianceWriterBase

schema = json.loads(MrdWriterBase.schema)
definitions = {d["name"]: d for d in schema["types"]}
definitions.update(
    {d["name"]: d for d in json.loads(MrdNoiseCovarianceWriterBase.schema)["types"]}
)
numeric = {
    "float32": np.float32,
    "float64": np.float64,
    "complexfloat32": np.complex64,
    "complexfloat64": np.complex128,
    "int8": np.int8,
    "uint8": np.uint8,
    "int16": np.int16,
    "uint16": np.uint16,
    "int32": np.int32,
    "uint32": np.uint32,
    "int64": np.int64,
    "uint64": np.uint64,
}


def sub(t, env):
    return env.get(t, t) if isinstance(t, str) else t


def construct(d, env):
    if "fields" in d:
        cls = getattr(m, d["name"])
        names = [k for k in inspect.signature(cls.__init__).parameters if k != "self"]
        assert len(names) == len(d["fields"]), d["name"]
        return cls(**{k: build(f["type"], env) for k, f in zip(names, d["fields"])})
    if "values" in d:
        cls = getattr(m, d["name"])
        return (
            cls((1 << 63) | 1)
            if d.get("base") == "uint64"
            else cls(d["values"][0]["value"])
        )
    return build(d["type"], env)


def numpy_value(t, value, env):
    t = sub(t, env)
    if isinstance(t, str) and t.startswith("Mrd."):
        d = definitions[t[4:]]
        if "fields" in d:
            names = [
                k
                for k in inspect.signature(getattr(m, d["name"]).__init__).parameters
                if k != "self"
            ]
            return tuple(
                numpy_value(f["type"], getattr(value, k), env)
                for k, f in zip(names, d["fields"])
            )
        if "values" in d:
            return value.value
        return numpy_value(d["type"], value, env)
    if isinstance(t, list) and t[0] is None:
        return (True, numpy_value(t[1], value, env))
    if t == "date":
        return np.datetime64(value.isoformat(), "D")
    if t == "time":
        return value.numpy_value
    return value


def build(t, env=None):
    env = env or {}
    t = sub(t, env)
    if t is None:
        return None
    if isinstance(t, str):
        if t.startswith("Mrd."):
            return construct(definitions[t[4:]], env)
        if t == "string":
            return "synthetic λ"
        if t == "date":
            return datetime.date(2000, 2, 29)
        if t == "time":
            return yardl.Time.from_components(12, 34, 56, 123456789)
        if t == "size":
            return 9007199254740993
        if t in ("int64", "uint64"):
            return 9007199254740993 if t == "int64" else 18446744073709551615
        if t.startswith("uint"):
            return 3
        if t.startswith("int"):
            return -2
        if t.startswith("complex"):
            return complex(-0.0, 1.25)
        if t.startswith("float"):
            return 0.125
        raise ValueError(t)
    if isinstance(t, list):
        if t[0] is None:
            return build(t[1], env)
        entry = t[0]
        return getattr(m.ImageMetaValue, "String")(build(entry["type"], env))
    if "name" in t:
        d = definitions[t["name"][4:]]
        return construct(
            d,
            dict(
                zip(
                    d.get("typeParameters", []),
                    [sub(v, env) for v in t["typeArguments"]],
                )
            ),
        )
    if "vector" in t:
        return [build(t["vector"]["items"], env)]
    if "map" in t:
        return {
            "__proto__": build(t["map"]["values"], env),
            "custom": build(t["map"]["values"], env),
        }
    if "array" in t:
        a = t["array"]
        dims = a.get("dimensions", 1)
        shape = (
            (2, 3)
            if dims is None
            else (
                (3,) * dims
                if isinstance(dims, int)
                else tuple(
                    d.get("length", 3 if d.get("name") in ("samples", "x") else 1)
                    for d in dims
                )
            )
        )
        item = sub(a["items"], env)
        # Pinned Python binary RecordSerializer.write_numpy calls object write on NumPy enum fields.
        # Its nonempty header arrays fail upstream; do not patch the reference to manufacture acceptance.
        # NDJSON fixtures exercise populated structured header arrays; binary retains explicit empty shapes.
        if CURRENT_FORMAT == "binary" and item in (
            "Mrd.AcquisitionHeader",
            "Mrd.ImageHeader",
        ):
            shape = (0,) + shape[1:]
        if item in numeric if isinstance(item, str) else False:
            result = (
                np.arange(np.prod(shape), dtype=np.float64)
                .astype(numeric[item])
                .reshape(shape)
            )
            if item.startswith("complex"):
                result = result + np.asarray(1.25j, dtype=numeric[item])
            elif item.startswith("float"):
                result.flat[0] = -0.0
                if result.size > 1:
                    result.flat[1] = np.inf
                if result.size > 2:
                    result.flat[2] = np.nan
            elif item.startswith("uint") and result.size:
                result.flat[-1] = np.iinfo(numeric[item]).max
            elif item.startswith("int") and result.size:
                result.flat[0] = np.iinfo(numeric[item]).min
            return result
        # Generated NumPy model/serializer layouts can differ in nested optional alignment.
        # Use each unmodified reference writer's declared dtype, never a production-code layout.
        module = binary if CURRENT_FORMAT == "binary" else ndjson
        factory = getattr(
            module,
            item[4:] + ("Serializer" if CURRENT_FORMAT == "binary" else "Converter"),
            None,
        )
        dtype = factory().overall_dtype() if factory else np.dtype(object)
        result = np.empty(shape, dtype=dtype)
        for i in range(result.size):
            result.flat[i] = numpy_value(item, build(item, env), env)
        return result
    raise ValueError(t)


vectors = []
for format in ("binary", "ndjson"):
    CURRENT_FORMAT = format
    header = build("Mrd.Header")
    items = []
    for entry in definitions["StreamItem"]["type"]:
        case = next(
            v
            for v in vars(m.StreamItem).values()
            if isinstance(v, type) and getattr(v, "tag", None) == entry["tag"]
        )
        items.append(case(build(entry["type"])))
    for item in items:
        if item.tag.startswith("image") and item.tag != "imageArray":
            item.value.meta = {
                "custom": [
                    m.ImageMetaValue.String("native λ"),
                    m.ImageMetaValue.Int64(9007199254740993),
                    m.ImageMetaValue.Float64(-0.0),
                ]
            }
    noise = build("Mrd.NoiseCovariance")
    for name, head, data, protocol in [
        ("all22", header, items, "Mrd"),
        ("iterator", None, [items[2]], "Mrd"),
        ("empty", None, [], "Mrd"),
        ("noise", None, noise, "MrdNoiseCovariance"),
    ]:
        stream = io.BytesIO() if format == "binary" else io.StringIO()
        cls = getattr(
            binary if format == "binary" else ndjson,
            ("Binary" if format == "binary" else "NDJson") + protocol + "Writer",
        )
        with cls(stream) as writer:
            if protocol == "Mrd":
                writer.write_header(head)
                writer.write_data(iter(data) if name == "iterator" else data)
            else:
                writer.write_noise_covariance(data)
        raw = stream.getvalue()
        raw = raw.encode("utf-8") if isinstance(raw, str) else raw
        reader_cls = getattr(
            binary if format == "binary" else ndjson,
            ("Binary" if format == "binary" else "NDJson") + protocol + "Reader",
        )
        with reader_cls(
            io.BytesIO(raw) if format == "binary" else io.StringIO(raw.decode("utf-8"))
        ) as reader:
            if protocol == "Mrd":
                reader.read_header()
                assert len(list(reader.read_data())) == len(data)
            else:
                assert reader.read_noise_covariance().sample_count == 9007199254740993
        vectors.append(
            {
                "name": name,
                "format": format,
                "protocol": protocol,
                "raw": base64.b64encode(raw).decode(),
                "bytes": len(raw),
                "sha256": hashlib.sha256(raw).hexdigest(),
            }
        )

# Populated binary header arrays cannot be written by the pinned complete Python writer.
# Independently assemble this one protocol record using audited framing and unmodified
# reference scalar/field writers on Python objects. Do not patch upstream NumPy code.
from mrd import _binary as wire

stream = io.BytesIO()
coded = wire.CodedOutputStream(stream)
coded.write_bytes(b"yardl" + struct.pack("<i", 1))
wire.string_serializer.write(coded, MrdWriterBase.schema)
wire.OptionalSerializer(binary.HeaderSerializer()).write(coded, None)
coded.write_unsigned_varint(1)
coded.write_byte_no_check(12)  # one reconData union member
coded.write_unsigned_varint(1)  # one ReconAssembly
for rank, dtype, serializer in [
    (7, np.complex64, wire.complexfloat32_serializer),
    (7, np.float32, wire.float32_serializer),
]:
    wire.NDArraySerializer(serializer, rank).write(
        coded, np.ones((1,) * rank, dtype=dtype)
    )
coded.write_byte_no_check(0)  # no density
for i in range(5):
    coded.write_unsigned_varint(1)
binary.AcquisitionHeaderSerializer().write(coded, build("Mrd.AcquisitionHeader"))
binary.SamplingDescriptionSerializer().write(coded, build("Mrd.SamplingDescription"))
coded.write_byte_no_check(0)  # no reference ReconBuffer
coded.write_byte_no_check(0)  # protocol stream terminator
coded.close()
raw = stream.getvalue()
vectors.append(
    {
        "name": "recon-headers",
        "format": "binary",
        "protocol": "Mrd",
        "oracle": "independent framing plus unmodified reference field writers;complete upstream NumPy header-array writer is broken",
        "raw": base64.b64encode(raw).decode(),
        "bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
    }
)
target = pathlib.Path(__file__).with_name("mrd-vectors.json")
target.write_text(
    json.dumps(
        {
            "pin": "5ca61525e776a2b374c0350ac4a5f2fd46ccb827",
            "referenceVersion": "2.2.1",
            "sourceSha256": {
                p.name: hashlib.sha256(p.read_bytes()).hexdigest()
                for p in source.glob("*.py")
            },
            "streamTags": [i.tag for i in items],
            "vectors": vectors,
        },
        indent=2,
    )
    + "\n",
    encoding="utf-8",
    newline="\n",
)
print(
    json.dumps(
        {
            "vectors": len(vectors),
            "variants": len(items),
            "bytes": target.stat().st_size,
        }
    )
)

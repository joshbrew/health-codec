"""Owned read-only OpenICE/RTI compatibility process. No downloads or arbitrary XML/SDK paths."""

import importlib.metadata
import json
import math
import os
import re
import struct
import sys
from pathlib import Path

WIRE = os.fdopen(os.dup(sys.stdout.fileno()), "wb", buffering=0)
NULL = open(os.devnull, "w")
os.dup2(NULL.fileno(), sys.stdout.fileno())
sys.stdout = NULL  # Native/SDK diagnostics cannot corrupt the framed pipe or leak data.
MAX_JSON = 1048576
MAX_BODY = 16777216


class Failure(Exception):
    def __init__(self, code):
        self.code = code


def command(limit=MAX_JSON):
    raw = sys.stdin.buffer.readline(limit + 1)
    if not raw:
        return None
    if len(raw) > limit or not raw.endswith(b"\n"):
        raise Failure("bounds")
    return json.loads(raw)


def send(meta, body=b""):
    raw = json.dumps(
        meta, ensure_ascii=True, allow_nan=False, separators=(",", ":")
    ).encode("ascii")
    if len(raw) > MAX_JSON or len(body) > MAX_BODY:
        raise Failure("bounds")
    WIRE.write(struct.pack("<II", len(raw), len(body)))
    WIRE.write(raw)
    WIRE.write(body)


def exact_int(value):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise Failure("schema")
    if isinstance(value, float) and (
        not math.isfinite(value) or not value.is_integer() or abs(value) > 2**53
    ):
        raise Failure("schema")
    return int(value)


def native_bool(value):
    if not isinstance(value, (bool, int)) or value not in (0, 1):
        raise Failure("schema")
    return bool(value)


def sample_info(sample):
    def identity(value):
        if value is None:
            return None
        return {
            "writer_guid": value["writer_guid"],
            "sequence_number": str(exact_int(value["sequence_number"])),
        }

    info = sample.info
    return {
        "valid_data": native_bool(sample.valid_data),
        "source_timestamp": str(exact_int(info["source_timestamp"])),
        "reception_timestamp": str(exact_int(info["reception_timestamp"])),
        "sample_identity": identity(info["sample_identity"]),
        "related_sample_identity": identity(info["related_sample_identity"]),
        "instance_state": info["instance_state"],
        "view_state": info["view_state"],
        "sample_state": info["sample_state"],
    }


def batch(reader_name, reader, spec, model, maximum):
    body = bytearray()
    snapshot = None

    def binary(raw, count):
        if len(body) + len(raw) > MAX_BODY:
            raise Failure("bounds")
        ref = {"offset": len(body), "length": count}
        body.extend(raw)
        return ref

    def extract(sample, shape, path="", keys=False):
        nonlocal snapshot
        kind = shape["kind"]
        if kind == "ref":
            definition = model["definitions"][shape["name"]]
            if definition["kind"] == "alias":
                return extract(sample, definition["value"], path, keys)
            if definition["kind"] == "enum":
                return exact_int(sample.get_number(path))
            return {
                field["name"]: extract(
                    sample, field["type"], path + ("." if path else "") + field["name"]
                )
                for field in definition["fields"]
                if not keys or field["key"]
            }
        if kind == "wstring":
            # Connector 1.2.4's string accessor treats UTF-32 as char*,truncating
            # ASCII and misdecoding non-ASCII. Its whole-sample JSON path is UTF-8.
            if snapshot is None:
                snapshot = sample.get_dictionary()
            value = snapshot
            for part in filter(None, re.split(r"\.|\[|\]", path)):
                value = value[int(part)] if isinstance(value, list) else value[part]
            return value
        if kind == "string":
            return sample.get_string(path)
        if kind == "long":
            return exact_int(sample.get_number(path))
        if kind == "boolean":
            return native_bool(sample.get_boolean(path))
        if kind == "float":
            return binary(struct.pack("<f", sample.get_number(path)), 1)
        if kind == "sequence":
            count = exact_int(sample.get_number(path + "#"))
            if count < 0 or count > shape["max"]:
                raise Failure("bounds")
            item = shape["item"]
            if item["kind"] == "float":
                # Bulk JSON saves one FFI call per ordinary value. Recover zero/exceptional
                # values through numeric accessors because a JSON codec can lose -0/NaN.
                try:
                    values = sample.get_dictionary(path)
                except Exception:
                    values = [None] * count
                if not isinstance(values, list) or len(values) != count:
                    raise Failure("schema")
                for i, value in enumerate(values):
                    if (
                        not isinstance(value, (int, float))
                        or value == 0
                        or not math.isfinite(value)
                    ):
                        values[i] = sample.get_number(f"{path}[{i}]")
                return binary(struct.pack("<" + str(count) + "f", *values), count)
            if item["kind"] == "octet":
                values = sample.get_dictionary(path)
                if len(values) != count:
                    raise Failure("schema")
                return binary(bytes(values), count)
            return [extract(sample, item, f"{path}[{i}]") for i in range(count)]
        raise Failure("schema")

    reader.take()
    try:
        if reader.samples.length > maximum:
            raise Failure("bounds")
        samples = []
        native_type = {"kind": "ref", "name": model["topics"][spec["topic"]]}
        for sample in reader.samples:
            snapshot = None
            info = sample_info(sample)
            data = extract(sample, native_type) if info["valid_data"] else None
            keys = (
                extract(sample, native_type, keys=True)
                if not info["valid_data"]
                and info["instance_state"] == "NOT_ALIVE_DISPOSED"
                else None
            )
            samples.append({"info": info, "data": data, "keys": keys})
        return {"reader": reader_name, "topic": spec["topic"], "samples": samples}, body
    finally:
        reader.return_samples()


def main():
    connector = None
    config = None
    try:
        config = command()
        if config is None:
            return
        if sys.version_info < (3, 11):
            raise Failure("backend-version")
        try:
            version = importlib.metadata.version("rticonnextdds-connector")
        except importlib.metadata.PackageNotFoundError:
            raise Failure("backend-missing")
        if version != "1.2.4":
            raise Failure("backend-version")
        try:
            import rticonnextdds_connector as rti
        except ImportError:
            raise Failure("backend-missing")
        connector = rti.Connector("HealthCodec::Reader", config["xmlPath"])
        selection = config["selection"]
        readers = {
            name: connector.get_input("Selected::" + name)
            for name in selection["readers"]
        }
        send(
            {
                "type": "ready",
                "backend": {
                    "kind": "rti-connector-python",
                    "version": version,
                    "nativeVersion": rti.Connector.get_version(),
                },
            }
        )
        while True:
            request = command(4096)
            if request is None or request.get("operation") == "close":
                break
            if request["operation"] == "all":
                wait = request.get("waitMs", 0)
                if not isinstance(wait, int) or wait < 0 or wait > 30000:
                    raise Failure("input")
                if wait:
                    try:
                        connector.wait(wait)
                    except rti.TimeoutError:
                        pass  # Still return every configured reader with an empty/native batch.
                rows = []
                payload = bytearray()
                for name, reader in readers.items():
                    value, raw = batch(
                        name,
                        reader,
                        selection["readers"][name],
                        config["model"],
                        selection["maxCacheSamples"],
                    )
                    if len(payload) + len(raw) > MAX_BODY:
                        raise Failure("bounds")
                    rows.append({"value": value, "bytes": len(raw)})
                    payload.extend(raw)
                send(
                    {"type": "reply", "id": request["id"], "value": {"batches": rows}},
                    payload,
                )
                continue
            name = request.get("reader")
            if name not in readers:
                raise Failure("input")
            reader = readers[name]
            if request["operation"] == "publications":
                result = reader.matched_publications
                if len(result) > 256:
                    raise Failure("bounds")
                send({"type": "reply", "id": request["id"], "value": result})
            elif request["operation"] == "take":
                wait = request.get("waitMs", 0)
                if not isinstance(wait, int) or wait < 0 or wait > 30000:
                    raise Failure("input")
                if wait:
                    try:
                        reader.wait(wait, return_samples=True)
                    except rti.TimeoutError:
                        send(
                            {
                                "type": "reply",
                                "id": request["id"],
                                "value": {
                                    "reader": name,
                                    "topic": selection["readers"][name]["topic"],
                                    "samples": [],
                                },
                            }
                        )
                        continue
                value, body = batch(
                    name,
                    reader,
                    selection["readers"][name],
                    config["model"],
                    selection["maxCacheSamples"],
                )
                send({"type": "reply", "id": request["id"], "value": value}, body)
            else:
                raise Failure("input")
    except Failure as error:
        send({"type": "failed", "code": error.code})
    except Exception:
        send({"type": "failed", "code": "backend"})
    finally:
        if connector is not None:
            connector.close()
        # Redundant exact-path cleanup also covers parent pipe loss while the
        # native wait eventually returns. Never recurse or accept a dataset path.
        if config is not None:
            path = Path(config["xmlPath"])
            if path.name == "reader.xml" and path.parent.name.startswith(
                "health-codec-openice-"
            ):
                try:
                    path.unlink(missing_ok=True)
                    path.parent.rmdir()
                except OSError:
                    pass


if __name__ == "__main__":
    main()

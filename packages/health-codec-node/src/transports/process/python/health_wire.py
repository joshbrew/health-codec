"""Python boundary for the existing health-codec/rpc/wire version1 graph.

No second application format: supported native values are encoded as the same
atoms/nodes consumed by decodeHealthWire. A four-byte LE pipe length is framing.
"""
import base64
import json
import math
import struct


class Typed:
    def __init__(self, fmt, raw):
        self.fmt, self.raw = fmt, raw


class BigInt(int):
    """Preserve a source's integer type even when its value fits JS Number.
    Uses the existing canonical bigint atom,not a second wire representation.
    """
    pass


def encode(value, maximum=8388608):
    nodes, active, seen = [], set(), {}
    count = 0

    def atom(v, depth=0):
        nonlocal count
        count += 1
        if depth > 32 or count > 32768 or len(nodes) > 4096:
            raise ValueError("capacity")
        if v is None or isinstance(v, (bool, str)):
            return v
        if isinstance(v, BigInt):
            return {"s": "bigint", "v": str(v)}
        if isinstance(v, int):
            return v if abs(v) <= 9007199254740991 else {"s": "bigint", "v": str(v)}
        if isinstance(v, float):
            if v == 0 and math.copysign(1, v) < 0:
                return {"s": "number", "v": "-0"}
            if not math.isfinite(v):
                return {"s": "number", "v": "NaN" if math.isnan(v) else "Infinity" if v > 0 else "-Infinity"}
            return v
        key = id(v)
        if key in active:
            raise ValueError("cycle")
        if key in seen:
            return {"r": seen[key]}
        n = len(nodes)
        seen[key] = n
        nodes.append(None)
        active.add(key)
        if isinstance(v, Typed):
            node = {"t": "typed", "f": v.fmt, "v": base64.b64encode(v.raw).decode("ascii")}
        elif isinstance(v, (bytes, bytearray)):
            node = {"t": "typed", "f": "u8", "v": base64.b64encode(v).decode("ascii")}
        elif isinstance(v, (tuple, list)):
            node = {"t": "array", "v": [atom(x, depth+1) for x in v]}
        elif isinstance(v, dict):
            if all(isinstance(k, str) for k in v):
                node = {"t": "object", "p": 0, "v": [[k, atom(x, depth+1)] for k, x in v.items()]}
            else:
                node = {"t": "map", "v": [[atom(k, depth+1), atom(x, depth+1)] for k, x in v.items()]}
        else:
            raise ValueError("unsupported")
        nodes[n] = node
        active.remove(key)
        return {"r": n}

    root = atom(value)
    raw = json.dumps({"version": 1, "root": root, "nodes": nodes}, ensure_ascii=True, allow_nan=False, separators=(",", ":")).encode("ascii")
    if len(raw) > maximum:
        raise ValueError("capacity")
    return raw


def decode(raw):
    """Bounded command subset:objects/arrays/scalars/typed bytes,never SDK classes."""
    d = json.loads(raw)
    if d.get("version") != 1 or not isinstance(d.get("nodes"), list) or len(d["nodes"]) > 4096:
        raise ValueError("format")
    nodes, active, cache = d["nodes"], set(), {}
    count = 0

    def atom(v, depth=0):
        nonlocal count
        count += 1
        if count > 32768 or depth > 32:
            raise ValueError("capacity")
        if v is None or isinstance(v, (bool, str)):
            return v
        if isinstance(v, (float, int)):
            if not math.isfinite(v):
                raise ValueError("format")
            return v
        if not isinstance(v, dict):
            raise ValueError("format")
        if v.get("s") == "bigint" and set(v) == {"s", "v"}:
            return BigInt(v["v"])
        if v.get("s") == "undefined" and set(v) == {"s"}:
            return None
        if v.get("s") == "number" and set(v) == {"s", "v"}:
            token = v["v"]
            if type(token) is not str or token not in ("-0", "NaN", "Infinity", "-Infinity"):
                raise ValueError("format")
            return float(token)
        if set(v) != {"r"} or type(v["r"]) is not int or not 0 <= v["r"] < len(nodes):
            raise ValueError("format")
        i = v["r"]
        if i in active:
            raise ValueError("cycle")
        if i in cache:
            return cache[i]
        active.add(i)
        n = nodes[i]
        if n["t"] == "object":
            out = {}
            for k, x in n["v"]:
                if not isinstance(k, str) or k in out:
                    raise ValueError("format")
                out[k] = atom(x, depth+1)
        elif n["t"] == "array":
            out = [atom(x, depth+1) for x in n["v"]]
        elif n["t"] == "typed" and n.get("f") == "u8":
            out = base64.b64decode(n["v"], validate=True)
        else:
            raise ValueError("unsupported")
        active.remove(i)
        cache[i] = out
        return out

    return atom(d["root"])


def read(stream, maximum=1048576):
    def exact(n):
        out = bytearray()
        while len(out) < n:
            b = stream.read(n-len(out))
            if not b:
                if not out:
                    return None
                raise EOFError()
            out.extend(b)
        return out
    head = exact(4)
    if head is None:
        return None
    n = struct.unpack("<I", head)[0]
    if n < 1 or n > maximum:
        raise ValueError("capacity")
    body = exact(n)
    if body is None:
        raise EOFError()
    return decode(body)


def write(stream, value, maximum=8388608):
    raw = encode(value, maximum)
    stream.write(struct.pack("<I", len(raw)))
    stream.write(raw)

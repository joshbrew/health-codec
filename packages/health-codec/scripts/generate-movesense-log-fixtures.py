"""Development-only fixtures from pinned public data and an independent C encoder.

Requires host-installed heatshrink2==0.15.0; installs nothing. The separate reference
JSONL files must be produced by the vendor converter from its OWN trusted fixtures.
Do not use that reference converter on untrusted descriptors: it evaluates MOD text.
Usage: python generate-movesense-log-fixtures.py <sbem-tools> <expected-jsonl-dir> <output.json>
"""
import hashlib
import importlib.metadata
import json
from pathlib import Path
import struct
import subprocess
import sys

import heatshrink2

reference, expected_dir, output_path = map(Path, sys.argv[1:4])
commit = subprocess.check_output(["git", "-C", str(reference), "rev-parse", "HEAD"], text=True).strip()
assert commit == "0dad8d899debeabff7ebeac88ee47ebefacda6a9"
assert importlib.metadata.version("heatshrink2") == "0.15.0"


def chunks(data):
    p = 8
    while p < len(data):
        begin = p
        item_id = data[p]
        p += 1
        if item_id == 255:
            item_id = struct.unpack_from("<H", data, p)[0]
            p += 2
        size = data[p]
        p += 1
        if size == 255:
            size = struct.unpack_from("<I", data, p)[0]
            p += 4
        assert p + size <= len(data)
        yield item_id, data[begin:p + size]
        p += size


def leaves(value):
    if isinstance(value, dict):
        return [leaf for item in value.values() for leaf in leaves(item)]
    if isinstance(value, list):
        return [leaf for item in value for leaf in leaves(item)]
    return [value]


raw = b"SBEM0112" + bytes(range(256)) * 3 + b"XYZ" * 4096 + b"\0" * 100
compression = []
for window, lookahead in [(4, 3), (8, 4), (11, 4), (15, 14)]:
    compressed = heatshrink2.compress(raw, window_sz2=window, lookahead_sz2=lookahead)
    assert heatshrink2.decompress(compressed, window_sz2=window, lookahead_sz2=lookahead) == raw
    compression.append(dict(windowBits=window, lookaheadBits=lookahead, inputHex=compressed.hex(), outputHex=raw.hex()))

files = []
for name in ["AlgoECGRR.sbem", "IMU_measurement.sbem", "MeasECGmV.sbem", "MeasHR.sbem", "test_1.sbem", "test2_data.bin"]:
    original = (reference / "tests" / name).read_bytes()
    parts, records = [original[:8]], 0
    for item_id, chunk in chunks(original):
        parts.append(chunk)
        records += item_id != 0
        if records == 3:
            break
    descriptors = (reference / "tests" / "test2_desc.bin").read_bytes() if name == "test2_data.bin" else None
    expected_lines = (expected_dir / ("movesense-expected-" + name + ".jsonl")).read_text(encoding="utf-8").splitlines()[:3]
    files.append(dict(file=name, sourceSha256=hashlib.sha256(original).hexdigest(), inputHex=b"".join(parts).hex(), descriptorsHex=descriptors.hex() if descriptors else None, expectedValues=[leaves(json.loads(line)) for line in expected_lines]))

result = dict(schemaVersion=1, reference="https://bitbucket.org/movesense/sbem-tools/src/" + commit + "/", heatshrinkEncoder="heatshrink2 0.15.0 (independent C encoder)", files=files, compression=compression)
output_path.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
print("Generated bounded public log fragments and four compression fixtures")

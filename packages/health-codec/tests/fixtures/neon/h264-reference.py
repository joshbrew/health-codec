"""Independent standard-library RTP/H264 packetizer; original synthetic NALs.
No vendor runtime or encoder is imported. Real encoded media has a separate browser proof.
"""
import base64
import json
import struct
from pathlib import Path


def rtp(sequence, payload, timestamp=90000, marker=False, ssrc=42):
    return list(struct.pack("!BBHII", 0x80, 96 | (0x80 if marker else 0), sequence & 65535, timestamp, ssrc) + bytes(payload))


def fua(nal, cuts, first_sequence=1, reserved=False):
    header = nal[0]
    parts = []
    offsets = [0] + cuts + [len(nal) - 1]
    for index, (start, end) in enumerate(zip(offsets, offsets[1:])):
        fu_header = (header & 31) | (128 if index == 0 else 0) | (64 if index == len(offsets) - 2 else 0) | (32 if reserved else 0)
        payload = bytes([(header & 224) | 28, fu_header]) + bytes(nal[1 + start:1 + end])
        parts.append(rtp(first_sequence + index, payload, marker=index == len(offsets) - 2))
    return parts


nal = [0x65] + list(range(64))
sps = [0x67, 0x42, 0, 31, 1, 2]
pps = [0x68, 3, 4, 5]
stap = bytes([0x78]) + struct.pack("!H", len(sps)) + bytes(sps) + struct.pack("!H", len(pps)) + bytes(pps)
vectors = [
    {"name": "single", "packets": [rtp(1, nal, marker=True)], "nals": [nal]},
    {"name": "stap-a", "packets": [rtp(1, stap, marker=True)], "nals": [sps, pps]},
    {"name": "fu-a", "packets": fua(nal, [4, 31]), "nals": [nal]},
    {"name": "empty-fu-and-wrap", "packets": fua(nal, [0, 16, 64], 65534), "nals": [nal]},
    {"name": "ignored-reserved-fu-bit", "packets": fua(nal, [4, 31], reserved=True), "nals": [nal]},
]
for cut in range(1, 64):
    vectors.append({"name": f"every-cut-{cut}", "packets": fua(nal, [cut]), "nals": [nal]})
output = {"source": "Independent original Python stdlib RFC6184 framing vectors", "vectors": vectors, "sprop": ",".join(base64.b64encode(bytes(n)).decode("ascii") for n in [sps, pps]), "parameterSets": [sps, pps]}
Path(__file__).with_suffix(".json").write_text(json.dumps(output, indent=2) + "\n", encoding="utf8")
print(json.dumps({"vectors": len(vectors), "packets": sum(len(v["packets"]) for v in vectors)}))

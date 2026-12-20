"""Independent stdlib OSC vectors;not a runtime dependency or device capture."""
import json
import struct
from pathlib import Path


def string(value):
    data = value.encode("ascii") + b"\0"
    return data + b"\0" * (-len(data) % 4)


message = string("/EmotiBit/0/PPG:IR") + string(",fffff") + struct.pack(">IIIII", 0x3FA00000, 0x7FC00077, 0x7F800000, 0xFF800000, 0x80000000)
time = 0xFEDCBA9876543210
bundle = string("#bundle") + struct.pack(">QI", time, len(message)) + message
Path(__file__).with_name("emotibit-osc-python.json").write_text(json.dumps({"generator": "Python stdlib struct,not physical capture", "message": message.hex(), "bundle": bundle.hex(), "time": str(time)}, indent=2) + "\n", encoding="utf-8")

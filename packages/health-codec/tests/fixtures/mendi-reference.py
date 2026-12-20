"""Original synthetic V4 vectors using Python integers and struct; no vendor code/runtime."""
import json
import struct


def varint(value):
    value &= (1 << 64) - 1
    out = bytearray()
    while value >= 128:
        out.append((value & 127) | 128)
        value >>= 7
    out.append(value)
    return bytes(out)


def word(field, value):
    return varint(field << 3) + varint(value)


def fixed(field, value):
    return varint((field << 3) | 5) + struct.pack("<I", value)


def real(field, value):
    return varint((field << 3) | 5) + struct.pack("<f", value)


def blob(field, value):
    return varint((field << 3) | 2) + varint(len(value)) + value


vectors = []


def add(kind, data, expected):
    vectors.append({"kind": kind, "hex": data.hex(), "expected": expected})


for value in [-2147483648, -2147483647, -16385, -128, -1, 0, 1, 127, 128, 16383, 16384, 268435455, 2147483647]:
    add("frame", word(1, value) + word(16, value), {"acc_x": value, "amb_p": value})
for value in [0, 127, 128, 65535, 268435455, 4294967295]:
    add("adc", word(1, value) + word(2, 1), {"voltage": value, "charging": True, "usb": False})
for value in [0, 1, 0x00FFFFFF, 0x80000000, 0xFFFFFFFF]:
    add("sensor", word(1, 1) + word(2, 255) + fixed(3, value), {"read": True, "address": 255, "data": value})
add("imu", word(1, 4) + word(2, 128) + blob(3, bytes([0, 127, 128, 255])), {"read": 4, "address": 128, "data": [0, 127, 128, 255]})
add("calibration", real(1, -127) + real(2, 127) + real(3, 0.5) + word(4, 1) + word(5, 1), {"offset_l": -127, "offset_r": 127, "offset_p": 0.5, "enable": True, "low_power_mode": True})
add("diagnostics", blob(1, word(1, 3900) + word(3, 1)) + word(2, 1), {"adc": {"voltage": 3900, "charging": False, "usb": True}, "imu_ok": True, "sensor_ok": False})
add("frame", real(7, 36.5) + word(8, -1700000) + word(9, 900000), {"temp": 36.5, "ir_l": -1700000, "red_l": 900000})
print(json.dumps(vectors, separators=(",", ":")))

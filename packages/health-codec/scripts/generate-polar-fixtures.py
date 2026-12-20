"""Synthetic PMD wire fixtures. Independent bit-string encoder; no vendor SDK required."""
import json
import struct
from pathlib import Path

cases = []


def raw(name, kind, frame, rows, width):
    wire = bytes([kind]) + struct.pack('<Q', 599616023171427291) + bytes([frame])
    wire += b''.join(value.to_bytes(width, 'little', signed=True) for row in rows for value in row)
    cases.append(dict(name=name, hex=wire.hex(), expected=list(map(list, zip(*rows))), factor=1))


def compressed(name, kind, frame, reference, blocks, width, factor=1):
    wire = bytes([kind]) + struct.pack('<Q', 599616023171427291) + bytes([frame | 128])
    wire += b''.join(value.to_bytes(width, 'little', signed=True) for value in reference)
    rows, previous = [reference[:]], reference[:]
    for bits, deltas in blocks:
        # Build a string of low-to-high bits, then pack each group of eight.
        bit_string = ''.join(format(delta % (1 << bits), f'0{bits}b')[::-1] for row in deltas for delta in row)
        bit_string += '0' * (-len(bit_string) % 8)
        wire += bytes([bits, len(deltas)]) + bytes(int(bit_string[i:i + 8][::-1], 2) for i in range(0, len(bit_string), 8))
        for delta in deltas:
            previous = [a + b for a, b in zip(previous, delta)]
            rows.append(previous)
    scale = factor * (1000 if kind == 2 and frame == 0 else 1)
    cases.append(dict(name=name, hex=wire.hex(), factor=factor, expected=[[v * scale for v in ch] for ch in zip(*rows)]))


raw('signed ECG extrema and zero', 0, 0, [[-8388608], [-1], [0], [8388607]], 3)
raw('8-bit acceleration', 2, 0, [[-128, 127, 0], [1, -1, 64]], 1)
raw('16-bit acceleration', 2, 1, [[-32768, 32767, 0], [100, -100, 1000]], 2)
raw('24-bit acceleration', 2, 2, [[-8388608, 8388607, 0], [65536, -65536, 1000]], 3)
raw('four PPG channels including signed ambient', 1, 0, [[1, 2, 3, -1], [1000, -2000, 3000, -4000]], 3)
compressed('ACC multiple delta blocks and byte padding', 2, 1, [-82, -62, 998], [(6, [[15, -25, -10], [-14, 4, -1], [-25, -31, 8]]), (3, [[-4, 3, 0], [1, -1, 2]])], 2)
compressed('ACC type zero uses G factor converted to milliG', 2, 0, [100, -200, 300], [(9, [[-256, 255, -1], [7, -8, 9]])], 2, 0.125)
compressed('PPG multiple blocks, four channels, fractional factor', 1, 0, [100, 200, -300, 400], [(2, [[-2, 1, 0, -1], [1, -2, 1, 0]]), (17, [[-65536, 65535, 128, -129]])], 3, 1.75)
compressed('32-bit signed delta boundaries', 2, 1, [0, 0, 0], [(32, [[-2147483648, 2147483647, 0], [2147483647, -2147483648, -1]])], 2)
compressed('reference-only compressed PPG', 1, 0, [-1, 2, -3, 4], [], 3)

target = Path(__file__).resolve().parents[1] / 'tests/fixtures/polar-synthetic.json'
target.write_text(json.dumps(dict(source='Independent Python standard-library synthetic encoder; protocol formats reviewed against Polar official SDK, not a hardware capture', deviceTimeNs='599616023171427291', cases=cases), indent=2) + '\n', encoding='utf-8')
print(f'{len(cases)} synthetic Polar fixtures written')

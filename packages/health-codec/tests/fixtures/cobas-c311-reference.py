"""Independent stdlib synthetic c311 New Mode vectors. No patient data/vendor code.
Run from any directory; writes the neighboring JSON deterministically.
"""
import hashlib
import json
from pathlib import Path


def record(kind, fields):
    end = max(fields, default=1)
    return "|".join([kind] + [fields.get(i, "") for i in range(2, end + 1)]) + "\r"


def header(meaning, mode="REAL"):
    return record("H", {2: "\\^&", 5: "SYNTH-C311^1", 10: "SYNTH-HOST", 11: meaning + "^" + mode, 12: "P", 13: "1"})


def order(sequence, sample, action="N"):
    return record("O", {2: str(sequence), 3: sample, 4: "1^50001^001^^S1^SC", 5: "^^^10^3\\^^^989^", 6: "R", 8: "20261025010101", 12: action, 16: "1", 23: "20261025010203", 26: "F"})


def result(sequence, test, value, status="F"):
    return record("R", {2: str(sequence), 3: "^^^" + test, 4: value, 5: "nmol/L", 7: "N", 9: status, 11: "SYNTH", 12: "20261025010304", 14: "P1"})


def message(name, text):
    text += "L|1|N\r"
    data = text.encode("ascii")
    frames = []
    for i, offset in enumerate(range(0, len(data), 240)):
        chunk = data[offset:offset + 240]
        sequence = ((i + 1) % 8)
        ending = 3 if offset + 240 >= len(data) else 23
        body = bytes([48 + sequence]) + chunk + bytes([ending])
        checksum = f"{sum(body) & 255:02X}".encode("ascii")
        frames.append(bytes([2]) + body + checksum + b"\r\n")
    capture = b"\x05" + b"".join(frames) + b"\x04"
    return {"name": name, "text": text, "bytes": list(data), "frames": [list(f) for f in frames], "capture": list(capture), "sha256": hashlib.sha256(data).hexdigest()}


reports = [
    message("results", header("RSUPL", "BATCH") + "P|1||||||20000101|U||||||26^Y\r" + order(1, "  SYNTH-SAMPLE") + "C|1|I| padded &F& comment ^b^c^d^e|G\r" + result(1, "0010/3//extra", "0^8.60") + "C|1|I|16|I\r" + result(2, "989/", "      ", "C") + "P|2\r" + order(1, "SYNTH-QC-LOT", "Q") + result(1, "00010/Dec/1", "9007199254740993", "X")),
    message("photometric-calibration", header("PCUPL") + record("M", {2: "1", 3: "PCR", 4: "SYNTH", 5: "^^^00714", 6: "P1", 7: "16", 8: "0.001", 9: "1^2^3^4^16^6\\7^8^9^10^^", 10: "00000001^^00000002^", 11: "00001^^00002^", 12: "1", 13: "00000003^00000004^^^^", 14: "20261025010405", 15: "NATIVE-EXTENSION"})),
    message("ise-calibration", header("ICUPL") + record("M", {2: "1", 3: "ICR", 4: "SYNTH", 5: "ISE11", 6: "16", 7: "", 8: "0", 9: "1^2^3^4^5^6^7^8", 10: "^^^^^^^", 11: "^^^^^^^", 12: "-32.4^-35.1^-28.1^-32.2^56.0^134.2^135.2^-0.7", 13: "-34.9^-46.3^-25.8^-33.7^55.7^4.8^5.04^-0.06", 14: "121.4^125.8^118.4^121.9^-42.0^102.0^99.5^-3.7"})),
    message("absorbance", header("ABUPL", "BATCH") + "P|1\r" + order(1, "SYNTH-OPTICAL") + result(1, "0010/", "1.0") + "C|1|I|42|I\r" + record("M", {2: "1", 3: "ABS", 4: "P1", 5: "1", 7: "10", 8: "57", 9: "0\\1497\\1499\\1499", 10: "\\".join(str(13000 - i) for i in range(57))})),
    message("query", header("TSREQ") + "Q|1|^^SYNTH-SAMPLE^1^50001^001^^S1^SC^R2||ALL||||||||O\r"),
]
output = {"source": "Roche c311 New Mode v1.3 factual layout; independent synthetic stdlib frame generation", "manualSha256": "17e584dd515eda16b9c7f571a84030fdfbcda68b5c3714a1bbb0ad1a6824633e", "messages": reports}
Path(__file__).with_suffix(".json").write_text(json.dumps(output, indent=2) + "\n", encoding="utf8")
print(json.dumps({"messages": len(reports), "frames": sum(len(m["frames"]) for m in reports), "maxFrameTextBytes": 240}))

"""Optional local FLAC range bridge. Original code; no codecs or patient files bundled."""
import collections
import json
import os
import stat
import struct
import sys

out = sys.stdout.buffer

def send(meta, body=b""):
    encoded = json.dumps(meta, separators=(",", ":")).encode("utf-8")
    out.write(struct.pack("<II", len(encoded), len(body)))
    out.write(encoded)
    out.write(body)
    out.flush()

try:
    import numpy as np
    import soundfile as sf
except Exception:
    send({"type": "failed", "code": "unsupported"})
    sys.exit(1)

handles = collections.OrderedDict()
allowed = set()
max_bytes = 0
max_file = 0

def close_handle(item):
    try:
        item[1].close()
    finally:
        item[0].close()

def selected(path):
    if path not in allowed:
        raise ValueError("input")
    if path in handles:
        item = handles.pop(path)
        handles[path] = item
        current = os.fstat(item[0].fileno())
        if (current.st_size, current.st_mtime_ns) != item[2]:
            raise ValueError("io")
        return item
    if len(handles) >= 16:
        _, item = handles.popitem(last=False)
        close_handle(item)
    raw = open(path, "rb")
    try:
        info = os.fstat(raw.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_size > max_file:
            raise ValueError("bounds")
        if raw.read(4) != b"fLaC":
            raise ValueError("format")
        # Bound native metadata parsing before handing the file to libsndfile.
        total = 4
        for block in range(4096):
            header = raw.read(4)
            if len(header) != 4:
                raise ValueError("truncated")
            kind = header[0] & 127
            size = int.from_bytes(header[1:], "big")
            total += 4 + size
            if total > max_metadata:
                raise ValueError("bounds")
            if total > info.st_size:
                raise ValueError("truncated")
            if kind == 127 or (block == 0 and (kind != 0 or size != 34)) or (block > 0 and kind == 0):
                raise ValueError("format")
            raw.seek(size, 1)
            if header[0] & 128:
                break
        else:
            raise ValueError("bounds")
        raw.seek(0)
        audio = sf.SoundFile(raw)
        if audio.format != "FLAC" or audio.subtype not in ("PCM_S8", "PCM_16", "PCM_24"):
            audio.close()
            raise ValueError("unsupported")
        item = (raw, audio, (info.st_size, info.st_mtime_ns))
        handles[path] = item
        return item
    except Exception:
        raw.close()
        raise

try:
    first = sys.stdin.buffer.readline(1048577)
    if len(first) > 1048576 or not first.endswith(b"\n"):
        raise ValueError("bounds")
    config = json.loads(first)
    allowed = set(config["files"])
    max_metadata = config["maxMetadataBytes"]
    max_bytes = config["maxReadBytes"]
    max_file = config["maxFileBytes"]
    send({"type": "ready", "soundfile": sf.__version__, "libsndfile": sf.__libsndfile_version__})
    while True:
        line = sys.stdin.buffer.readline(32769)
        if not line:
            break
        if len(line) > 32768 or not line.endswith(b"\n"):
            break
        request = json.loads(line)
        ident = request["id"]
        try:
            raw, audio, stamp = selected(request["path"])
            if request["method"] == "open":
                bits = {"PCM_S8": 8, "PCM_16": 16, "PCM_24": 24}[audio.subtype]
                send({"type": "reply", "id": ident, "value": {"channels": audio.channels, "bits": bits, "samples": str(audio.frames)}})
            elif request["method"] == "read":
                start = int(request["start"])
                count = request["count"]
                if type(count) is not int or count < 0 or start < 0 or count * audio.channels * 4 > max_bytes:
                    raise ValueError("bounds")
                if start + count > audio.frames:
                    raise ValueError("truncated")
                audio.seek(start)
                data = audio.read(count, dtype="int32", always_2d=True)
                if data.shape != (count, audio.channels):
                    raise ValueError("truncated")
                # libsndfile returns left-justified integers. Undo scaling exactly.
                shift = {"PCM_S8": 24, "PCM_16": 16, "PCM_24": 8}[audio.subtype]
                np.right_shift(data, shift, out=data)
                body = data.astype("<i4", copy=False).tobytes(order="C")
                send({"type": "reply", "id": ident}, body)
                data = None
                body = b""
            else:
                raise ValueError("input")
        except Exception as exc:
            code = str(exc) if isinstance(exc, ValueError) else "io"
            if code not in ("bounds", "truncated", "format", "input", "unsupported", "io"):
                code = "io"
            send({"type": "reply", "id": ident, "code": code})
except Exception:
    send({"type": "failed", "code": "io"})
finally:
    for item in handles.values():
        close_handle(item)

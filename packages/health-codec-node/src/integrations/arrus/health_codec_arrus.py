"""Explicit, receive-only exporter for an already-owned ARRUS CPU output.

No ARRUS import, pickle, device session, scanner command, GPU transfer or listener.
The host supplies a connected (optionally TLS) socket and a single ConstMetadata.
NumPy is imported only when an exporter or metadata snapshot is constructed.
"""
import dataclasses
import json
import math
import socket
import struct
import threading
from collections import deque


class ExportError(Exception):
    """Fixed diagnostics without native paths, metadata or sensor values."""


def _text(value, maximum):
    return isinstance(value, str) and 0 < len(value.encode("utf-16-le")) <= maximum * 2 and not any(ord(c) < 32 or ord(c) == 127 for c in value)


def snapshot(value, *, max_values=100000, max_depth=32, max_bytes=1048576):
    """Bounded JSON value projection. Unknown classes fail; no repr/str/pickle fallback.

    Dataclasses retain qualified class names, arrays become value lists, sets are
    tagged, nonfinite numbers and integers beyond JS's exact range are tagged.
    This preserves values, not Python object identity or every ndarray attribute.
    """
    import numpy as np
    if any(type(v) is not int or v < 1 for v in (max_values, max_depth, max_bytes)):
        raise ExportError("input")
    remaining, bytes_left = max_values, max_bytes

    def walk(v, depth):
        nonlocal remaining, bytes_left
        remaining -= 1
        if remaining < 0 or depth > max_depth:
            raise ExportError("metadata-bounds")
        if isinstance(v, np.generic):
            v = v.item()
        if isinstance(v, str):
            if len(v) > bytes_left:
                raise ExportError("metadata-bounds")
            bytes_left -= len(v.encode("utf-8"))
            if bytes_left < 0:
                raise ExportError("metadata-bounds")
            return v
        if v is None or isinstance(v, bool):
            return v
        if isinstance(v, int):
            if v.bit_length() > 850:
                raise ExportError("metadata-integer")
            return v if abs(v) <= 9007199254740991 else {"$integer": str(v)}
        if isinstance(v, float):
            if math.isfinite(v) and v.is_integer() and abs(v) > 9007199254740991:
                return {"$float64": v.hex()}
            return v if math.isfinite(v) else {"$float": "nan" if math.isnan(v) else "inf" if v > 0 else "-inf"}
        if isinstance(v, np.dtype):
            return v.str
        if isinstance(v, np.ndarray):
            if v.size > remaining or v.dtype.kind not in "biuf":
                raise ExportError("metadata-array")
            return walk(v.tolist(), depth + 1)
        if dataclasses.is_dataclass(v) and not isinstance(v, type):
            result = {"$type": type(v).__module__ + "." + type(v).__qualname__}
            for f in dataclasses.fields(v):
                remaining -= 1
                result[f.name] = walk(getattr(v, f.name), depth + 1)
            # The audited ProbeModel computes these outside its dataclass fields.
            if result["$type"] == "arrus.devices.probe.ProbeModel":
                for key in ("element_pos_x", "element_pos_z", "element_angle"):
                    result[key] = walk(getattr(v, key), depth + 1)
            return result
        if type(v).__module__ == "arrus.framework.constant" and type(v).__name__ == "Constant":
            return {"$type": "arrus.framework.constant.Constant", **{k: walk(getattr(v, k), depth + 1) for k in ("value", "placement", "name")}}
        if isinstance(v, dict):
            if len(v) > remaining or any(not isinstance(k, str) for k in v):
                raise ExportError("metadata-map")
            result = {}
            for k, item in v.items():
                remaining -= 1
                walk(k, depth + 1)
                result[k] = walk(item, depth + 1)
            return result
        if isinstance(v, (list, tuple, set, frozenset)):
            if len(v) > remaining:
                raise ExportError("metadata-bounds")
            items = [walk(item, depth + 1) for item in v]
            return {"$set": items} if isinstance(v, (set, frozenset)) else items
        raise ExportError("metadata-type")

    return walk(value, 0)


def metadata_snapshot(metadata, **limits):
    """ConstMetadata properties from source pin 09799e6b (v0.14.x); no SDK dependency."""
    import numpy as np
    values = {k: getattr(metadata, k) for k in ("context", "data_description", "input_shape", "is_iq_data", "version", "name")}
    values["dtype"] = np.dtype(metadata.dtype).str
    return snapshot(values, **limits)


class ArrusSender:
    """One owned connected socket and one CPU RF/IQ pipeline output.

    enqueue() makes one owned C-order/little-endian array copy before returning;
    a dedicated thread writes it. Limits include queued AND in-flight frames.
    Default overflow raises; explicit drop-newest returns False and increments
    counters. Observe stats/error in the host; ARRUS callback wrappers may catch
    callback exceptions themselves. No reconnect or hidden scanner control.
    """
    def __init__(self, sock, metadata, *, axes, kind, layout, source_version,
                 sample_rate_hz=None, unit=None, clock=None, max_frames=2,
                 max_bytes=134217728, max_sample_bytes=67108864,
                 max_metadata_bytes=1048576, overflow="raise", timeout=5.0):
        import numpy as np
        if not isinstance(sock, socket.socket) or type(max_frames) is not int or not 1 <= max_frames <= 64 or type(max_bytes) is not int or not 1 <= max_bytes <= 1073741824:
            raise ExportError("input")
        if type(max_sample_bytes) is not int or not 1 <= max_sample_bytes <= 1073741824 or type(max_metadata_bytes) is not int or not 1 <= max_metadata_bytes <= 16777216:
            raise ExportError("input")
        if overflow not in ("raise", "drop-newest") or not isinstance(timeout, (int, float)) or not math.isfinite(timeout) or not 0 < timeout <= 300:
            raise ExportError("input")
        if kind not in ("rf", "iq") or layout not in ("physical", "logical", "processed", "unknown") or not _text(source_version, 256):
            raise ExportError("input")
        self._native = metadata_snapshot(metadata, max_bytes=max_metadata_bytes)
        self._shape = tuple(self._native["input_shape"])
        self._dtype = np.dtype(metadata.dtype)
        dtypes = {"i2": "i16", "u2": "u16", "f4": "f32", "f8": "f64", "c8": "c64", "c16": "c128"}
        dtype = dtypes.get(self._dtype.kind + str(self._dtype.itemsize))
        if dtype is None or not 1 <= len(self._shape) <= 8 or any(type(d) is not int or d < 1 for d in self._shape):
            raise ExportError("shape")
        axes = tuple(axes)
        if len(axes) != len(self._shape) or any(not _text(a, 64) for a in axes) or len(set(axes)) != len(axes) or "sample" not in axes:
            raise ExportError("axes")
        complex_data = self._dtype.kind == "c"
        if bool(metadata.is_iq_data) != (kind == "iq") or (kind == "rf" and (complex_data or "iq" in axes)) or (kind == "iq" and ((complex_data and "iq" in axes) or (not complex_data and ("iq" not in axes or self._shape[axes.index("iq")] != 2)))):
            raise ExportError("layout")
        nbytes = math.prod(self._shape) * self._dtype.itemsize
        if nbytes > max_sample_bytes or nbytes > max_bytes:
            raise ExportError("sample-bounds")
        if sample_rate_hz is not None and (not isinstance(sample_rate_hz, (int, float)) or not math.isfinite(sample_rate_hz) or sample_rate_hz <= 0):
            raise ExportError("sample-rate")
        self._base = dict(protocol="health-codec-ultrasound/1", source="arrus", sourceVersion=source_version,
                          kind=kind, dtype=dtype, shape=self._shape, axes=axes, layout=layout, native=self._native)
        if sample_rate_hz is not None:
            self._base["sampleRateHz"] = sample_rate_hz
        if unit is not None:
            if not _text(unit, 256):
                raise ExportError("unit")
            self._base["unit"] = unit
        if clock is not None:
            self._base["clock"] = snapshot(clock)
        self._base_json = json.dumps(self._base, allow_nan=False, ensure_ascii=False, separators=(",", ":")).encode("utf-8")[:-1]
        if len(self._base_json) + 128 > max_metadata_bytes:
            raise ExportError("metadata-bounds")
        del self._base, self._native
        self._max_metadata = max_metadata_bytes
        self._max_frames, self._max_bytes, self._overflow = max_frames, max_bytes, overflow
        self._queue, self._condition = deque(), threading.Condition()
        self._closed, self._error, self._index = False, None, 0
        self._frames = self._bytes = self._sent = self._dropped = 0
        self._sock = sock
        # Ownership begins only after settings/metadata validation succeeds.
        sock.settimeout(timeout)
        self._thread = threading.Thread(target=self._send, name="health-codec-arrus", daemon=True)
        self._thread.start()

    @property
    def stats(self):
        with self._condition:
            return dict(pending_frames=self._frames, pending_bytes=self._bytes,
                        sent=self._sent, dropped=self._dropped, attempts=self._index,
                        closed=self._closed, error=self._error)

    def enqueue(self, array):
        import numpy as np
        if not isinstance(array, np.ndarray) or array.shape != self._shape or array.dtype != self._dtype:
            raise ExportError("array")
        with self._condition:
            if self._closed or self._error:
                raise ExportError("closed")
            index = self._index
            self._index += 1
            if index >= 10**32:
                raise ExportError("counter-bounds")
            meta = self._base_json + b',"sequenceIndex":"' + str(index).encode("ascii") + b'","droppedBefore":"' + str(self._dropped).encode("ascii") + b'"}'
            if len(meta) > self._max_metadata:
                raise ExportError("metadata-bounds")
            size = 16 + len(meta) + array.nbytes
            if size > self._max_bytes or self._frames >= self._max_frames or self._bytes + size > self._max_bytes:
                self._dropped += 1
                if self._overflow == "drop-newest":
                    return False
                raise ExportError("overflow")
            # No pointer to ARRUS/CuPy memory survives the return/release boundary.
            owned = np.array(array, dtype=self._dtype.newbyteorder("<"), order="C", copy=True)
            self._queue.append((meta, owned, size))
            self._frames += 1
            self._bytes += size
            self._condition.notify()
            return True

    def callback(self, *, array_index=0, release):
        """Raw and processing elements both expose arrays[index] at the audited source pin.

        Processing element.data is its combined backing BYTE buffer, not a list
        of outputs. release=True only when this callback owns final release.
        One ConstMetadata matching this exact selected array is required.
        """
        if type(array_index) is not int or array_index < 0 or type(release) is not bool:
            raise ExportError("callback")
        def callback(element):
            try:
                arrays = element.arrays
                if array_index >= len(arrays):
                    raise ExportError("array-index")
                return self.enqueue(arrays[array_index])
            finally:
                if release:
                    element.release()
        return callback

    def _send(self):
        while True:
            with self._condition:
                while not self._queue and not self._closed:
                    self._condition.wait()
                if self._closed:
                    return
                meta, array, size = self._queue.popleft()
            try:
                self._sock.sendall(struct.pack("<8sII", b"HCUA0001", len(meta), array.nbytes))
                self._sock.sendall(meta)
                self._sock.sendall(memoryview(array).cast("B"))
            except Exception:
                with self._condition:
                    if not self._closed:
                        self._error = "write"
                self.close()
                return
            with self._condition:
                if not self._closed:
                    self._frames -= 1
                    self._bytes -= size
                self._sent += 1
            del meta, array

    def close(self):
        """Interrupt writes and discard queued frames; no implicit flush, retry or scanner stop."""
        with self._condition:
            if not self._closed:
                self._closed = True
                self._queue.clear()
                self._frames = self._bytes = 0
                self._condition.notify_all()
        try:
            self._sock.shutdown(socket.SHUT_RDWR)
        except OSError:
            pass
        self._sock.close()
        if threading.current_thread() is not self._thread:
            self._thread.join(timeout=2)
        if self._thread.is_alive() and threading.current_thread() is not self._thread:
            raise ExportError("close-timeout")

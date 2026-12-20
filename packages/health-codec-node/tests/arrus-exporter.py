"""Synthetic CPU-only exporter acceptance. Pass exporter path and original fixture JSON."""
import dataclasses
import importlib.util
import json
import math
import socket
import struct
import sys
import time
import unittest
from types import SimpleNamespace
import numpy as np

spec = importlib.util.spec_from_file_location("health_codec_arrus", sys.argv.pop(1))
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
with open(sys.argv.pop(1), encoding="utf-8") as f:
    fixture = json.load(f)


def meta(dtype="<i2", shape=(6,), iq=False):
    data = json.loads(json.dumps(fixture))
    data.update(dtype=dtype, input_shape=shape, is_iq_data=iq)
    return SimpleNamespace(**data)


def receive(sock):
    def exact(n):
        data = bytearray()
        while len(data) < n:
            part = sock.recv(n - len(data))
            if not part:
                raise AssertionError("truncated")
            data.extend(part)
        return data
    magic, m, n = struct.unpack("<8sII", exact(16))
    assert magic == b"HCUA0001"
    return json.loads(exact(m)), bytes(exact(n))


class ExporterTests(unittest.TestCase):
    def pair(self, metadata=None, **options):
        a, b = socket.socketpair()
        b.settimeout(2)
        self.addCleanup(b.close)
        try:
            sender = mod.ArrusSender(a, metadata or meta(), axes=["sample"], kind="rf", layout="logical", source_version="synthetic", **options)
        except Exception:
            a.close()
            raise
        self.addCleanup(sender.close)
        return sender, b

    def test_native_tags(self):
        v = mod.snapshot([np.int64(2**60), float("inf"), float("nan"), float(1e20), -0.0])
        self.assertEqual(v[0], {"$integer": str(2**60)})
        self.assertEqual(v[1], {"$float": "inf"})
        self.assertEqual(v[2], {"$float": "nan"})
        self.assertEqual(float.fromhex(v[3]["$float64"]), 1e20)
        self.assertEqual(math.copysign(1, v[4]), -1)

    def test_unknown_objects_no_repr_fallback(self):
        class Unknown:
            def __repr__(self):
                raise AssertionError("must not call repr")
        with self.assertRaisesRegex(mod.ExportError, "metadata-type"):
            mod.snapshot(Unknown())

    def test_bounds(self):
        for value, options in [(list(range(10)), {"max_values": 4}), ([[[[1]]]], {"max_depth": 2}), ("x" * 100, {"max_bytes": 5})]:
            with self.assertRaises(mod.ExportError):
                mod.snapshot(value, **options)

    def test_dataclass_names_and_derived_probe_geometry(self):
        @dataclasses.dataclass
        class ProbeModel:
            n_elements: int
        ProbeModel.__module__ = "arrus.devices.probe"
        ProbeModel.__qualname__ = "ProbeModel"
        p = ProbeModel(2)
        p.element_pos_x, p.element_pos_z, p.element_angle = np.array([1., 2.]), np.array([0., 0.]), np.array([0., 0.])
        out = mod.snapshot(p)
        self.assertEqual(out["$type"], "arrus.devices.probe.ProbeModel")
        self.assertEqual(out["element_pos_x"], [1., 2.])

    def test_copy_and_negative_strides(self):
        sender, b = self.pair()
        original = np.arange(6, dtype=np.int16)[::-1]
        self.assertTrue(sender.enqueue(original))
        original.fill(99)
        h, raw = receive(b)
        self.assertEqual(list(np.frombuffer(raw, dtype="<i2")), [5, 4, 3, 2, 1, 0])
        self.assertEqual(h["sequenceIndex"], "0")
        self.assertEqual(h["axes"], ["sample"])

    def test_endian_conversion(self):
        sender, b = self.pair(meta(">i2"))
        sender.enqueue(np.array([-300, 1, 2, 3, 4, 32767], dtype=">i2"))
        h, raw = receive(b)
        self.assertEqual(h["native"]["dtype"], ">i2")
        self.assertEqual(list(np.frombuffer(raw, dtype="<i2")), [-300, 1, 2, 3, 4, 32767])

    def test_complex_iq_layout(self):
        a, b = socket.socketpair()
        self.addCleanup(b.close)
        sender = mod.ArrusSender(a, meta("<c8", (2,), True), axes=["sample"], kind="iq", layout="processed", source_version="synthetic")
        self.addCleanup(sender.close)
        sender.enqueue(np.array([1-2j, 3+4j], dtype=np.complex64))
        h, raw = receive(b)
        self.assertEqual(h["dtype"], "c64")
        self.assertEqual(list(np.frombuffer(raw, dtype="<f4")), [1., -2., 3., 4.])

    def test_explicit_release_on_success_and_error(self):
        sender, b = self.pair()
        class Element:
            arrays = [np.arange(6, dtype=np.int16)]
            released = 0
            def release(self):
                self.released += 1
        element = Element()
        self.assertTrue(sender.callback(array_index=0, release=True)(element))
        receive(b)
        self.assertEqual(element.released, 1)
        with self.assertRaises(mod.ExportError):
            sender.callback(array_index=5, release=True)(element)
        self.assertEqual(element.released, 2)

    def test_shared_release_and_processing_selection(self):
        sender, b = self.pair()
        class Element:
            data = np.zeros(12, dtype=np.uint8)
            arrays = [np.arange(6, dtype=np.int16)]
            def release(self):
                raise AssertionError("host owns final release")
        self.assertTrue(sender.callback(array_index=0, release=False)(Element()))
        receive(b)

    def test_wrong_array_and_gpu_like_not_copied(self):
        sender, _ = self.pair()
        for data in [np.arange(3, dtype=np.int16), np.arange(6, dtype=np.float32), [1, 2, 3]]:
            with self.assertRaisesRegex(mod.ExportError, "array"):
                sender.enqueue(data)
        self.assertEqual(sender.stats["attempts"], 0)

    def test_inflight_budget_overflow_and_prompt_close(self):
        a, b = socket.socketpair()
        a.setsockopt(socket.SOL_SOCKET, socket.SO_SNDBUF, 1024)
        self.addCleanup(b.close)
        sender = mod.ArrusSender(a, meta("<i2", (1048576,)), axes=["sample"], kind="rf", layout="logical", source_version="synthetic", max_frames=1)
        self.addCleanup(sender.close)
        data = np.zeros(1048576, dtype=np.int16)
        sender.enqueue(data)
        with self.assertRaisesRegex(mod.ExportError, "overflow"):
            sender.enqueue(data)
        self.assertEqual(sender.stats["dropped"], 1)
        self.assertEqual(sender.stats["pending_frames"], 1)
        start = time.monotonic()
        sender.close()
        self.assertLess(time.monotonic() - start, 2.1)
        self.assertEqual(sender.stats["pending_bytes"], 0)

    def test_drop_newest_is_explicit_and_counted(self):
        a, b = socket.socketpair()
        a.setsockopt(socket.SOL_SOCKET, socket.SO_SNDBUF, 1024)
        self.addCleanup(b.close)
        sender = mod.ArrusSender(a, meta("<i2", (1048576,)), axes=["sample"], kind="rf", layout="logical", source_version="synthetic", max_frames=1, overflow="drop-newest")
        self.addCleanup(sender.close)
        data = np.zeros(1048576, dtype=np.int16)
        self.assertTrue(sender.enqueue(data))
        self.assertFalse(sender.enqueue(data))
        self.assertEqual(sender.stats["dropped"], 1)
        self.assertEqual(sender.stats["pending_frames"], 1)


if __name__ == "__main__":
    unittest.main()

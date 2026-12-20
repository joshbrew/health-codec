"""Independent CPU NumPy producer for Node TCP/worker tests, no ARRUS runtime."""
import importlib.util
import json
import socket
import sys
import time
from types import SimpleNamespace
import numpy as np

spec = importlib.util.spec_from_file_location("exporter", sys.argv[1])
exporter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(exporter)
native = json.load(sys.stdin)
meta = SimpleNamespace(**native)
sock = socket.create_connection(("127.0.0.1", int(sys.argv[2])))
sender = exporter.ArrusSender(sock, meta, axes=["batch", "channel", "sample"], kind="rf", layout="logical", source_version="synthetic-0.14", sample_rate_hz=65e6)
data = np.array([-32768, -1, 0, 1, 7, 32767], dtype=np.int16).reshape(1, 2, 3)
assert sender.enqueue(data)
data.fill(42)
assert sender.enqueue(data)
deadline = time.monotonic() + 5
while sender.stats["sent"] < 2 and time.monotonic() < deadline:
    time.sleep(0.005)
assert sender.stats["sent"] == 2, sender.stats
sender.close()
print(json.dumps(sender.stats))

"""Original synthetic reference files, generated/read with WFDB4.3.1. No patient datasets."""
import json
import os
import struct
import sys
import numpy as np
import wfdb

root = os.path.abspath(sys.argv[1])
os.makedirs(root, exist_ok=True)
evidence = {"version": wfdb.__version__, "records": []}

for fmt, bad in [("16", -32768), ("24", -8388608), ("32", -2147483648), ("61", -32768), ("80", -128), ("160", -32768), ("212", -2048)]:
    name = "written" + fmt
    data = np.array([[bad, -3], [0, 1], [20, 50], [4, 7], [100, 99], [23, 42]], dtype=np.int64)
    try:
        wfdb.wrsamp(name, fs=250, units=["mV", "uV"], sig_name=["ECG", "PPG"], d_signal=data,
                     fmt=[fmt, fmt], adc_gain=[200, 100], baseline=[0, 10], write_dir=root)
        origin = "wfdb.wrsamp"
    except ValueError as error:
        # The official Python writer intentionally supports a subset of reader formats.
        if fmt not in ("61", "160"):
            raise
        raw = b"".join(struct.pack(">h" if fmt == "61" else "<H", int(v) if fmt == "61" else int(v) + 32768) for v in data.flat)
        with open(os.path.join(root, name + ".dat"), "wb") as f:
            f.write(raw)
        with open(os.path.join(root, name + ".hea"), "w") as f:
            f.write(f"{name} 2 250 6\n{name}.dat {fmt} 200(0)/mV 16 0 {data[0,0]} {int(data[:,0].sum()) & 65535} 0 ECG\n{name}.dat {fmt} 100(10)/uV 16 0 {data[0,1]} {int(data[:,1].sum()) & 65535} 0 PPG\n")
        origin = "independent struct;wfdb.rdrecord acceptance"
    read = wfdb.rdrecord(os.path.join(root, name), physical=False, ignore_skew=True)
    assert np.array_equal(read.d_signal, data)
    evidence["records"].append(dict(name=name, format=fmt, origin=origin, digital=read.d_signal.tolist(), checksum=read.checksum, gain=read.adc_gain, baseline=read.baseline))

for fmt in ["8", "310", "311"]:
    name = "read" + fmt
    data = np.array([[10, -3], [12, 1], [20, 50], [4, 7], [100, 99], [23, 42]], dtype=np.int64)
    values = data.flatten().tolist()
    if fmt == "8":
        previous = data[0].tolist()
        raw = bytearray()
        for i, v in enumerate(values):
            channel = i % 2
            raw.extend(struct.pack("b", v - previous[channel]))
            previous[channel] = v
    else:
        raw = bytearray()
        for i in range(0, len(values), 3):
            a, b, c = [v & 1023 for v in values[i:i+3]]
            if fmt == "310":
                raw.extend(struct.pack("<HH", (a << 1) | ((c & 31) << 11), (b << 1) | ((c >> 5) << 11)))
            else:
                raw.extend(struct.pack("<I", a | (b << 10) | (c << 20)))
    with open(os.path.join(root, name + ".dat"), "wb") as f:
        f.write(raw)
    with open(os.path.join(root, name + ".hea"), "w") as f:
        f.write(f"{name} 2 250 6\n{name}.dat {fmt} 200(0)/mV 10 0 10 {int(data[:,0].sum())} 0 ECG\n{name}.dat {fmt} 100(10)/uV 10 0 -3 {int(data[:,1].sum())} 0 PPG\n")
    read = wfdb.rdrecord(os.path.join(root, name), physical=False, ignore_skew=True)
    assert np.array_equal(read.d_signal, data)
    evidence["records"].append(dict(name=name, format=fmt, origin="independent struct;wfdb.rdrecord acceptance", digital=read.d_signal.tolist(), checksum=read.checksum, gain=read.adc_gain, baseline=read.baseline))

wfdb.wrann("notes", "atr", sample=np.array([0, 5, 5000, 5001, 2147490000], dtype=np.int64),
           label_store=np.array([1, 5, 22, 28, 42]), subtype=np.array([-2, 0, 3, -1, 0]),
           chan=np.array([3, 3, 7, 7, 1]), num=np.array([1, 1, 2, 2, 0]),
           aux_note=["", "", "Synthetic note", "(Synthetic", "Custom"],
           fs=250, custom_labels=[(42, "X", "Synthetic custom label")], write_dir=root)
ann = wfdb.rdann(os.path.join(root, "notes"), "atr", return_label_elements=["label_store"])
evidence["annotations"] = dict(sample=[str(int(v)) for v in ann.sample], codes=ann.label_store.tolist(), subtype=ann.subtype.tolist(), channel=ann.chan.tolist(), num=ann.num.tolist(), auxiliary=ann.aux_note, fs=ann.fs)
with open(os.path.join(root, "expected.json"), "w", encoding="utf-8") as f:
    json.dump(evidence, f, indent=2)
print(json.dumps({"version":wfdb.__version__,"records":len(evidence["records"]),"annotations":len(ann.sample),"directory":root}))

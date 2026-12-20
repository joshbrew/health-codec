"""Development-only publisher contract probe; explicit host-supplied pinned tools.py, Python stdlib only.

Execute only the audited LslServer/get_orn_chan_len definitions against synthetic
settings, packet and pylsl sinks. No SDK imports, Bluetooth, files or sockets run.
Vendor implementation/license are not distributed with health-codec; only generated
synthetic metadata/arguments are checked in. This is not an actual explorepy/liblsl run.
"""
import argparse
import ast
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET

parser = argparse.ArgumentParser()
parser.add_argument("source", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
raw = args.source.read_bytes()
# Git blob identity pins exact bytes despite local Windows checkout line endings.
normalized = raw.replace(b"\r\n", b"\n")
expected = "ef3ed514bdfe2256b3e31f5475e7304b6c3c543b"
blob = hashlib.sha1(b"blob " + str(len(normalized)).encode() + b"\0" + normalized).hexdigest()
if blob != expected:
    raise ValueError("Use the pinned explorepy tools.py source; unexpected blob " + blob)
tree = ast.parse(normalized)
selected = [node for node in tree.body if isinstance(node, (ast.ClassDef, ast.FunctionDef)) and node.name in ("LslServer", "get_orn_chan_len")]
assert len(selected) == 2


class Node:
    def __init__(self, element): self.element = element
    def append_child(self, key): return Node(ET.SubElement(self.element, key))
    def append_child_value(self, key, value):
        ET.SubElement(self.element, key).text = str(value)
        return self


class Info:
    def __init__(self, **values):
        self.values = values
        self.root = ET.Element("info")
        for key in ("name", "type", "channel_count", "nominal_srate", "channel_format", "source_id"):
            ET.SubElement(self.root, key).text = str(values[key])
        self.uid = "reference-" + values["name"]
        ET.SubElement(self.root, "uid").text = self.uid
        self.description = ET.SubElement(self.root, "desc")
    def desc(self): return Node(self.description)
    def descriptor(self):
        rows = self.description.findall("channels/channel")
        return dict(id=self.uid, kind="lsl", name=self.values["name"], sampleRateHz=self.values["nominal_srate"], clockId="lsl-source:" + self.uid,
                    channels=[dict(key="channel:" + str(i), label=rows[i].findtext("label") or rows[i].findtext("name") or "Channel " + str(i + 1), unit=rows[i].findtext("unit") or "unknown") if i < len(rows) else dict(key="channel:" + str(i), label="Channel " + str(i + 1), unit="unknown") for i in range(self.values["channel_count"])],
                    metadata=dict(uid=self.uid, sourceId=self.values["source_id"], type=self.values["type"], format=self.values["channel_format"], libraryVersion=11707, xml=ET.tostring(self.root, encoding="unicode")))


class Outlet:
    def __init__(self, info): self.info, self.calls = info, []
    def push_chunk(self, *args, **kwargs): self.calls.append(dict(method="push_chunk", args=args, kwargs=kwargs))
    def push_sample(self, *args, **kwargs): self.calls.append(dict(method="push_sample", args=args, kwargs=kwargs))


class Settings:
    mask, names = [], []
    def __init__(self, name): pass
    def get_adc_mask(self): return self.mask
    def get_channel_names(self): return self.names


class Matrix:
    def __init__(self, rows): self.rows = rows
    def __getitem__(self, indices): return Matrix([self.rows[i] for i in indices])
    @property
    def T(self): return Matrix([list(row) for row in zip(*self.rows)])
    def tolist(self): return self.rows


class EEG:
    def get_data(self, rate): return [100, 101], Matrix([[i + 0.25, i + 0.5] for i in range(len(Settings.mask))])


class Packet:
    def __init__(self, data): self.data = data
    def get_data(self): return [123456789], self.data


scope = dict(StreamInfo=Info, StreamOutlet=Outlet, SettingsManager=Settings, EEG=EEG,
             EXG_CHANNELS=["ch" + str(i + 1) for i in range(32)], EXG_UNITS=["uV"] * 32,
             ORN_CHANNELS=["ax", "ay", "az", "gx", "gy", "gz", "mx", "my", "mz", "quat_w", "quat_x", "quat_y", "quat_z"],
             ORN_UNITS=["mg"] * 3 + ["mdps"] * 3 + ["mgauss"] * 3 + ["1"] * 4,
             logger=type("Logger", (), {"info": staticmethod(lambda message: None)})())
exec(compile(ast.Module(body=selected, type_ignores=[]), str(args.source), "exec"), scope)
cases = []
for fw, count in (("0.6", 9), ("0.7", 13)):
    for mask, custom_names in (([1] * 4, False), ([1, 0, 1, 0, 0, 1, 0, 1], True), ([1] * 32, True)):
        Settings.mask = mask
        Settings.names = ["custom" + str(i) for i in range(len(mask))] if custom_names else []
        for rate in (250, 500):
            server = scope["LslServer"](dict(device_name="Explore_Reference", sampling_rate=rate, firmware_version=fw), stream_name="IgnoredFriendlyAlias")
            server.initialize_outlets()
            assert server.orn_ch == count
            server.push_exg(EEG())
            server.push_orn(Packet(list(range(count))))
            server.push_marker(Packet(["sw_7"]))
            for kind, outlet in (("exg", server.exg_outlet), ("orientation", server.orn_outlet), ("markers", server.marker_outlet)):
                descriptor = outlet.info.descriptor()
                config = dict(kind=kind, uid=descriptor["id"], deviceName="Explore_Reference")
                if kind == "exg": config.update(channelNames=[row["label"] for row in descriptor["channels"]], sampleRateHz=rate, eeg=list(range(sum(mask))))
                if kind == "orientation": config["channelCount"] = count
                assert len(outlet.calls[0]["args"]) == 1 and not outlet.calls[0]["kwargs"]
                cases.append(dict(config=config, descriptor=descriptor, calls=outlet.calls))
args.output.write_text(json.dumps(dict(sourceBlob=blob, sourceCommit="e0263d7af468c85e9661d337a82b03a2a1646835", probe="audited AST publisher definitions with synthetic pylsl/settings/packet sinks", cases=cases), indent=2) + "\n", encoding="utf-8")
print(json.dumps(dict(publisherCases=len(cases), vendorImports=0, vendorAssetsPackaged=0)))

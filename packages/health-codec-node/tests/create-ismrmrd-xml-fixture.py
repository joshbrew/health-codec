"""Populate an existing synthetic HDF5 fixture with independent XML test metadata.

Development oracle only; requires the explicitly installed test Python/h5py.
Never imports the production bridge or ismrmrd SDK.
"""
from pathlib import Path
import sys
import h5py

xml = Path(sys.argv[2]).read_text(encoding="utf-8")
start = xml.index("<encoding>")
end = xml.index("</encoding>") + len("</encoding>")
second = xml[start:end].replace("<trajectory>cartesian", "<trajectory>radial")
third = xml[start:end].replace("<trajectory>cartesian", "<trajectory>spiral")
xml = xml[:end] + second + third + xml[end:]
attributes = "<ismrmrdMeta><meta><name>EchoTime</name><value>20.5</value></meta><meta><name>DataRole</name><value>Image</value><value>synthetic</value></meta></ismrmrdMeta>"
with h5py.File(sys.argv[1], "r+") as f:
    f["dataset/xml"][0] = xml
    f["dataset/image_1/attributes"][:] = [attributes, attributes]
    headers = f["dataset/image_1/header"][:]
    headers["attribute_string_len"][:] = len(attributes.encode("utf-8"))
    f["dataset/image_1/header"][:] = headers
print("Synthetic HDF5 XML metadata fixture written")

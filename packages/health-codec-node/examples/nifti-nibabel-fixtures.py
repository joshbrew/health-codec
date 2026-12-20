"""Write synthetic NIfTI files and report what NiBabel reads back."""
import json
import sys
from pathlib import Path

import nibabel as nib
import numpy as np

root = Path(sys.argv[1])
qform = np.array([[0, -3, 0, 10], [2, 0, 0, 20], [0, 0, -4, 30], [0, 0, 0, 1]])
sform = np.array([[2, .25, 0, -5], [0, 3, 0, 7], [0, 0, 4, 11], [0, 0, 0, 1]])
counts = (np.arange(24, dtype=np.int16) * 7 - 35).reshape((3, 2, 2, 2), order="F")
cases = []
for version, model, path, endian, image_path in [
    (1, nib.Nifti1Image, "synthetic.nii.gz", "<", None),
    (2, nib.Nifti2Pair, "synthetic.hdr", ">", "synthetic.img"),
]:
    header = model.header_class(endianness=endian)
    image = model(counts, None, header)
    image.set_qform(qform, code=1)
    image.set_sform(sform, code=2)
    image.header.set_zooms((2, 3, 4, .75))
    image.header.set_xyzt_units("mm", "sec")
    image.header.set_slope_inter(.125, -3)
    nib.save(image, root / path)
    read = nib.load(root / path)
    raw = read.dataobj.get_unscaled()
    cases.append(dict(
        version=version, path=path, imagePath=image_path, little=read.header.endianness == "<",
        shape=list(read.shape), zooms=list(map(float, read.header.get_zooms())),
        qform=read.get_qform().reshape(-1).tolist(), sform=read.get_sform().reshape(-1).tolist(),
        rawHex=raw.tobytes(order="F").hex(), counts=raw.ravel(order="F").tolist(),
        scaled=read.get_fdata().ravel(order="F").tolist(),
    ))
print(json.dumps(dict(version=nib.__version__, cases=cases)))

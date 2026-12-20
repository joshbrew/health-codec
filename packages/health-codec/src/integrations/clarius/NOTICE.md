# Clarius factual source references

This folder contains original health-codec implementations of the documented native recording and callback contracts. Manufacturer SDK binaries, firmware, certificates and recordings are not bundled. Browser/file imports load no vendor runtime. The optional explicitly selected Node host loads the caller's installed hash-pinned C library in an isolated process; it never imports vendor Python modules.

Primary repositories and immutable source hashes are recorded in [source.json](source.json):

- [Research](https://github.com/clariusdev/research/tree/f6b475cd66c987fc918e86f0f8f496e920e30222): native raw layout,package/metadata documentation and NumPy/MATLAB reference readers.
- [Cast](https://github.com/clariusdev/cast/tree/87b5ba58556c5a3b65ab325124a1995266af8844): prose describes v12 while headers declare 13.1. Original supplied-host and native-host adapters reference the full native callback structures and nine initialization callbacks. The optional stdlib C ABI is checked against separately compiled pinned vendor headers. Public13.1 Windows SDK inspection/init/destroy succeeds without endpoint/probe access; no vendor binary/header is redistributed by these declarations.
- [Solum](https://github.com/clariusdev/solum/tree/d197a18d7171d5ffdebf8a4dce457136109a447c): separate OEM workflow,headers and probe/license prerequisites;not interchangeable with Cast.
- [IMU](https://github.com/clariusdev/imu/tree/d0235c989d7472d9c242c198c4bb34ca6c815932): native units/axis documentation;unit discrepancies are recorded without silently selecting a conversion.

The pinned repository licenses declare BSD-3-Clause. This does not grant probe entitlements,SDK/firmware distribution rights or clinical approval. Names identify compatibility references without endorsement.

Development-only reference checks execute a separately supplied hash-checked public NumPy reader against original synthetic files. NumPy is a development reference dependency only;it is not needed by health-codec or loaded by importing this integration. No manufacturer recordings are redistributed.

The original constrained native sidecar reader also references seven published Research metadata/IMU/TGC examples, pinned individually in [sidecar-source.json](sidecar-source.json). Development-only comparisons use PyYAML against those separately fetched files (quoting only Clarius's non-YAML concatenated TGC scalar). No example files, PyYAML, SDK or manufacturer Python modules are packaged or imported by the runtime.

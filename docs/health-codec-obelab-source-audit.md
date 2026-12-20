# OBELAB NIRSIT: initial source audit

Initial research record, reviewed2026-11-01. The [selected OBELAB baseline is now3/3 complete](../packages/health-codec/docs/optical/OBELAB-AUDIT.md): observed LSL, scoped standard recordings and final model/native/resource audit. Overall partial/access-gated for exact proprietary contracts; physical/current vendor acceptance stays priority1,last. Priority7 continues with Hamamatsu.

| Primary source | What it establishes | Next check |
| --- | --- | --- |
| [NIRSIT Lite product page](https://www.obelab.com/product/product_nirsit-lite.php) | Manufacturer advertises BLE connectivity,external experiment synchronization and saved data analysis. | Obtain exact public model/software/export/protocol contracts;advertised BLE alone is not a GATT or sample decoder specification. |
| [NIRSIT Lite channel-information notice](https://www.obelab.com/kr/info/notice_view.php?nt_idx=88&return_param=page%3D1) | Manufacturer provides source-detector/channel and estimated anatomical-coordinate documentation. | Inspect the actual attachment;retain original pairing,wavelength,short-separation,coordinate units/reference system and version. Never infer missing probe geometry from a model name. |
| [NIRSIT Lite Analysis Tool manual3.1.0](https://obelab.com/upload_file/down/%5BOBELAB%5DNIRSIT_Lite_Analysis_Tool_Manual_v3.1.0_ENG.pdf) | A public manual is available for the analysis/export workflow. | Read the exact documented raw/processed/channel/event/file layouts before implementation;no analysis tool or MATLAB runtime has been installed or executed. |
| [SNIRF standard project](https://github.com/fNIRS/snirf/blob/master/README.md) | Standard maintainers list OBELAB among exporters. | Check actual file hierarchy/version,data types/units/measurement lists,time encoding and authorized vectors. This list is not proof that every OBELAB model exports a conforming file. |

The next implementation should reuse the existing `health-codec/files/snirf` / `health-codec-node/snirf` or common NIRS pipeline when its actual contract fits. A proprietary CSV/MAT/other recording route needs its own exact checked layout. Live BLE/SDK/LSL access needs a real public protocol or authorized runtime with channel,data,identity,control,clock and cleanup semantics;none is declared available solely from these pages.

Keep measured optical intensity,filtered intensity,optical density,processed HbO/HbR/HbT,quality/calibration,motion and experiment events distinct. Preserve native values,original units/source clocks and full probe/channel metadata rather than applying an assumed Beer–Lambert conversion. Optional backends remain lazy and separately installed;no manufacturer SDK,analysis executable,data file or runtime is bundled.

Planned increments:

1. Reconcile exact public model/channel/native/export contracts and reusable supported routes.
2. Implement feasible bounded typed common/native access and focused format/ownership/worker checks.
3. Audit remaining live/model/runtime/resource limits;record access gates and physical acceptance separately.

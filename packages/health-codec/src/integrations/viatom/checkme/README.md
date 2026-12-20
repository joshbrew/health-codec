# Shared classic Checkme machinery

Internal modules used by siblings `checkme-le/`,`checkme-pod/` and `checkme-pro/`. No independent public device factory or runtime registry.

- `classic.ts`: one pinned INFO/request/response/CRC/GATT/file/clock/ownership/deadline/close implementation. Profile policy selects required keys;Pod/Pro additionally pin BranchCode;only Pod may query0x20. Family wrappers expose only their native methods.
- `acquire.ts`: one explicit native download/END/fenced-close composition before finite common readers. Receipts exclude a duplicate file buffer.
- `calendar.ts`: canonical civil record-date parsing/validation without fabricated UTC timestamps.
- `types.ts`: shared transport-plus-list reader limits.

Reuses parent classic wire/name codecs,shared Viatom link ownership and existing command GATT. File/live layouts remain in device folders. See [LE native](../../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-LE-NATIVE.md),[Pod](../../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-POD.md),[Pro native](../../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-NATIVE.md) and [parent manifest](../integration.json). No backend/SDK or implicit downloads.

- `stream-types.ts`,`stream-codec.ts`:one neutral native43-byte field/framing contract for selected Monitor/Pro streams;family wrappers supply rates/calibration.
- `stream-native.ts`,`stream-device.ts`:one bounded raw queue/ownership/close engine and typed common projection. Pro is passive only;Monitor retains optional01. No shared file/live multiplexing.

- `ecg21.ts`,`ecg-types.ts`:one strict21-byte ECG byte/cursor reader and neutral device diagnostic shape for LE/Pro. Family wrappers retain scales/metadata/HR validity and cadence;Pro500Hz originals are not SDK display interpolation.

`calendar.ts` uses shared integer Gregorian validation for LE/Pod/Pro,including Pro name generation;no per-record Date/Intl allocation or epoch normalization.

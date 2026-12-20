# Checkme LE file profiles

Owned file/codec modules,exported from `health-codec/local/viatom`. See [full guide](../../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-LE.md) and the parent [transport manifest](../integration.json).

- `types.ts`: four native row kinds,civil fields/units/statuses,recording summary,independent waveform/HR blocks and strict options.
- `logs.ts`: fixed10/12/17/11-byte index/oximetry/daily-check/temperature readers,raw/reserved bytes and finite cursors.
- `recording.ts`: strict21-byte header + u16 HR/i16 ECG,explicit calibration and native result flags.
- `device.ts`: canonical common file handles,exact metric hints,source ownership and existing pull/wire/worker integration.

`native-types.ts` / `native.ts` own pinned INFO,explicit counter/size policy,classic downloads/manual clock and shared native ownership. `acquire.ts` composes acknowledged download/close with the same common finite readers and copied acquisition receipts. See [native guide](../../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-LE-NATIVE.md).

Transports:caller-supplied file bytes or explicit selected GATT/host native acquisition;no backend dependency. Other Checkme families and firmware dialects remain follow-up work. These modules do not reuse an Oxy file schema or PC80 SCP decoder merely because products share branding.

Native session,finite native acquisition and civil-calendar implementations now live in shared `../checkme/`;the LE wrappers retain their existing public factories/methods and exact LE payloads. Native list byte/row limits pass through to the strict reader. See [shared modules](../checkme/README.md).

The21-byte ECG file implementation now delegates to `../checkme/ecg21.ts`,shared with selected Pro recordings. LE metadata,calibration,1Hz HR/zero-invalid mask remain intact;one neutral `ViatomCheckmeEcgDiagnosis` shape replaces the freshly introduced LE-only diagnostic type without aliases.

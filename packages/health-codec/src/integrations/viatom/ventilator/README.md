# Ventilator family

Protocol: selected SDK R20/107, R21/115, R10/116, R11/117, LERES/108; classic BLE service/write/notify, A5/inverse/u16LE/CRC07 container. **Selected plaintext read-only baseline reconciled:5/5 substeps resolved, including the encrypted-access audit and final per-model closure. Native encrypted sessions remain gated and unimplemented.**

Public entry: `health-codec/local/viatom/ventilator`.

- `access.ts`: single deeply frozen access descriptor and canonical strict connection-option validator; encrypted native sessions require an explicit caller-controlled bootstrap contract.
- `types.ts`: canonical frozen model table, exact native/raw parameter/state/event/wave types, literal metadata and source clock/unit limits.
- `codec.ts`: existing canonical container composition, eight finite readonly queries, complete source scalars/SDK-f32/unsigned-signed arrays, counts and opaque/errors. No encrypted-payload discovery.
- `metadata-types.ts` / `metadata.ts`: six complete readonly native layouts, strict/raw text, source quirks and one canonical query table.
- `record-types.ts` / `records.ts`: complete typed directory/row/file/statistics fields, finite source queries and all12x5 native aggregates.
- `statistics-device.ts`: finite saved-byte or clean-END/close native acquisition with familiar aggregate getters and one download.
- `codes.ts`: exact public response/event constants; all-zero SDK alarm-level ambiguity preserved.
- `native.ts`: shared command ownership, passive setup, explicit metadata/settings/state/parameter queries, one byte/count ring/batches and protected-key reply rejection.
- `device.ts`: selected respiration/HR/oxygen/events/profile and canonical `.api.connection()`; HR and PR remain distinct.

Shared pieces: `../codec.ts`, classic `../types.ts` GATT constants, `../command-session.ts`, `../bounded-queue.ts`, parameterized `../file-transfer.ts`, pull/RPC and optional acquisition-worker server. No runtime/backend dependency or therapy/setting/alarm writer.

[Complete telemetry/source/unit/clock/bounds guide](../../../../docs/home-health/viatom/VIATOM-VENTILATOR.md). [Current branch queue](../../../../docs/home-health/viatom/VIATOM-SUPPORT.md). Telemetry, native metadata/settings and stored statistics/files are implemented. The encrypted-access audit and per-model reconciliation are complete; the native encrypted implementation gate remains open. Group15 is8/9 branches; original127-label inventory closure is next.

# LPM311

Protocol: local BLE SDK78, FFE0 service / FFE1 duplex write/notify. Fixed 44-byte lipid panel records without a checked header/checksum; one delayed ASCII `connect` data request.

Public entry: `health-codec/local/viatom/lpm311`.

- `codec.ts`: explicit size-only policy over `../fixed-frame.ts`, complete date/hex/units/user fields, strict nullable values and separate SDK fallback/calculated/display output. Civil validation reuses `../checkme/calendar.ts`.
- `native.ts`: selected host link/source, passive or explicit request-data setup, cancellable one-shot source delay, shared owned command session/ring, byte/string/count budgets and batches.
- `device.ts`: selected `lipids/getLipids`, events/profile and canonical `.api.connection()`; no waveform/glucose/measurement API invented.
- `types.ts`: full raw/native/common data, unsigned/signed/source-missing distinctions, nullable unknown units/date fields, literal SDK78 and no-ACK request receipts.

Shared engines: `../command-session.ts`, `../bounded-queue.ts`, typed pull/RPC and optional acquisition-worker server. No vendor/runtime backend dependency.

[Complete field/query/clock/limits/evidence guide](../../../../docs/home-health/viatom/VIATOM-LPM311.md). [Current support audit](../../../../docs/home-health/viatom/VIATOM-SUPPORT.md).

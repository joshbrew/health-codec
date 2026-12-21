# PoctorM3102 local glucose, ketone and uric-acid API

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact use](#compact-use)
- [Native record contract](#native-record-contract)
- [Common handles,native tools and ownership](#common-handlesnative-tools-and-ownership)
- [Evidence,validation and remaining scope](#evidencevalidation-and-remaining-scope)

</details>
<!-- end guide navigation -->

<img src="../../../assets/icons/viatom.svg" width="24" height="24" alt="Poctor connected meter"> Selected **PoctorM3102 / SDK model79**, profile `poctor-m3102-sdk139`. Independent passive BLE receiver, strict CRLF records, typed native data and familiar common getters. This is the reviewed SDK1.3.9 contract; current firmware and physical/mobile acceptance remain priority1,last.

## Compact use

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomPoctorDevice } from 'health-codec/local/viatom/poctor';

const meter = createHealthApi({
  meter: viatomPoctorDevice(
    { glucose: true, events: true, profile: true },
    {
      profile: 'poctor-m3102-sdk139',
      device: selectedDevice,
      expectedDeviceId: selectedDevice.id,
      source: {
        targetUserId: userId,
        connectionId: sessionId,
        deviceId: selectedDevice.id,
        transport: 'ble',
      },
    },
  ),
}).device('meter');
await meter.start({}); // Subscribe only;zero native command writes.
const next = await meter.getGlucose();
if (next.status === 'ok') {
  const glucose = next.data.glucose;
  save({
    value: glucose.value,
    unit: glucose.unit,
    limit: glucose.limit,
    deviceMinute: glucose.clock,
    raw: next.raw,
  });
}
// All analytes,including ketone/uric acid and opaque records:
const native = await meter.api.connection().read();
if (native?.data.kind === 'measurement' && native.data.analyte === 'ketone') {
  saveKetone(native.data.value, native.data.unit, native.frame.raw);
}
await meter.disconnect();
```

`value` can be null: limits are Lo/Hi reports, invalid numbers stay invalid and unknown analytes remain uninterpreted. Use the discriminated native `data` and its `sdk` diagnostic view for precise hints. Only selected common methods appear on the device. No new global ketone/uric-acid getter vocabulary is required; events/native reads expose their complete source formats.

Choose exactly one already authorized Web Bluetooth/Capacitor structural `device` or host `openLink(signal,fail)`. Grant the exact service before opening. The source/selected link ID are snapshotted and checked by the shared GATT/session layer; there is no native serial/identity reply to pin. Metadata explicitly says `identity:'selected-link-no-native-identity'`. A selected link ID or shared UUID does not attest hardware identity.

| GATT role | UUID |
| --- | --- |
| Service | `00010203-0405-0607-0809-0a0b0c0d1910` |
| Command characteristic | `00010203-0405-0607-0809-0a0b0c0d2b11` |
| Notification characteristic | `00010203-0405-0607-0809-0a0b0c0d2b10` |

The command UUID is recorded for exact source correspondence. The selected SDK's info/time/reset/factory/file/realtime methods are stubs and its command handler is a no-op. This adapter therefore has no measurement-start, history, clock, identity query or arbitrary writer. Setup is passive and performs no polling or clock sync. Use the meter's ordinary measurement workflow to produce reports.

## Native record contract

Source UTF8 is comma-delimited and ends CRLF. There is no quoted-field/escape grammar, header, checksum, request counter or authenticated record identity in this source contract. Fields retain their exact text and order; raw bytes include CRLF, frame `payload` excludes CRLF. No whitespace trimming or receive-time duplicate suppression is applied. Split/coalesced notifications and fragmented UTF8 are handled as complete records; the SDK's aggregate-buffer behavior does not handle coalesced records reliably.

| Field | Exactly nine fields | Other field counts, 2..64 |
| --- | --- | --- |
| 0 | Analyte type | Analyte type |
| 1 | Full source year | Lo/Hi result code |
| 2..5 | Month, day, hour, minute | Preserved without extra interpretation |
| 6 | Numeric result | Preserved without extra interpretation |
| 7..8 | Unparsed source fields, retained | Preserved when present |

Exactly nine fields means `layout:'nine-field'`. The SDK calls this `normal:true`; that flag identifies the record shape, not a clinical normality assessment. Other usable field counts mean `layout:'limit-record'`, with no device clock. Codes0/1 in the limit result become `limit:'low'|'high'`; other codes stay raw with null interpretation. Limit values always remain null rather than fabricated numerical thresholds. Do not treat fields7/8 as a verified unit/status schema:their meaning is not established by the inspected parser.

| Type | Analyte | Numeric nine-field projection | Unit |
| --- | --- | --- | --- |
| 0 | `glucose` | `resultRaw / 10` | `mmol/L` |
| 1 | `uric-acid` | `resultRaw` | `µmol/L` |
| 3 | `ketone` | `resultRaw / 10` | `mmol/L` |
| Other | null | null | null |

Numeric fields accept only nonempty ASCII digits and values0..2147483647, matching the source regex/signed 32-bit parser boundary. Leading zeroes are retained in `fields`; negative/signed/fractional/exponential/hex/whitespace/Unicode digit strings are not coerced. Invalid type/result fields become null with named `invalidFields`; unknown valid type codes stay in `typeRaw`. A valid result does not prove a valid device date or clinical measurement.

Nine-field `clock` preserves nullable full year/month/day/hour/minute with `basis:'device-civil-minute'`. Gregorian field validation is separate from number parsing. There is no automatic2000-year offset, seconds, timezone, UTC conversion or interpolation. A source year25 remains25; its intended century is unknown. Host receipt milliseconds and monotonically assigned host record `index` are separate; device cadence, loss, continuity and historical/live origin are unestablished.

Strict-invalid UTF8, fewer than two fields, or more than 64 fields produces a typed `opaque-record` with the original bytes, reason and text when decodable. Unknown analyte codes remain typed measurement records with nullable interpretations. Malformed CRLF or resource overflow instead faults the connection; there is no speculative scan/resynchronization.

### Separately labeled SDK behavior

`sdk.state:'produced'` retains the source integer fields, `normal` layout flag and `fallbackFields`. Nonnumeric type/result fallback to 1, date fields to 0. `sdk.state:'would-throw'` records the named fields whose signed 32-bit decimal parse would overflow. These diagnostics never supply canonical values or switch canonical analytes.

For compact `0,0\r\n`, the SDK leaves CRLF on its last token, so its numeric test rejects that token and falls back to result1 (Hi). The canonical decoder removes framing only and correctly retains result0/Lo; both views remain available. For `0,0,\r\n`, the result is not the last token and both views retain0. This difference is documented explicitly rather than silently manufacturing a high or low reading.

## Common handles,native tools and ownership

| Selection | Common getter | Data |
| --- | --- | --- |
| `glucose` | `getGlucose()` | Type0 only, nullable numeric value/Lo/Hi, unit, source fields, clock and SDK view |
| `events` | `getEvents()` | Canonical `viatom/poctor-record` event plus complete native reading for every analyte/opaque record |
| `profile` | `getProfile()` | SDK79, selected link, passive mode, integrity/clock/continuity and configured resource limits |

`createViatomPoctor(options)` offers `ready`, `closed`, `read()`, `metadata()`, `stats()`, `close()`. `.api.connection()` is the one canonical native-tools property. `read()` is nonblocking and returns a full `{data,frame,source,index,clock,clockBasis}` or null. Common sensor/event getters and native reads consume **one FIFO**; a filtered glucose read may consume intervening other-analyte records. Use events/native reads to retain an ordered mixed stream. Profile reads inspect metadata without consuming records. Back off when empty rather than spinning a tight poll loop.

The fixed record scratch defaults 2048/hard 65536 bytes including CRLF. Each push accepts at most 64 KiB and 256 complete records. At most 64 fields are allocated per parsed record. One O(1) ring defaults 32/hard 4096 records and 256 KiB/hard 64 MiB retained-byte budget. Queue accounting charges frame raw+payload+data raw backing bytes and two bytes per UTF16 code unit in retained text and field strings. This is an explicit data budget, not exact JavaScript heap measurement; slot/field counts separately bound object overhead. Dequeue releases the charge; overflow closes visibly without replacing old records.

`stats()` includes queue bytes/records, received/delivered/discarded records and parser pending bytes. Default setup/open timeout5s/hard 300s, close2s/hard 30s. Abort/fault/close clear parser and queue. Close is idempotent and reports forced/link close, partial bytes, discarded records and `nativeAcquisitionStopped:false`. It does not attest that the meter physically stopped. Shared link ownership and forced-close quarantine prevent unsafe reuse.

The existing [worker demo/server](../../api/SERVER.md) can own the device and expose the same typed common getters over authenticated HTTP/socket routes. Native tools remain on the owner unless the host deliberately exposes an operation. The focused worker fixture covers all three analytes, raw bytes, Lo/Hi versus SDK fallback, opaque UTF8 and source ownership through the actual acquisition-worker HTTP path. No per-record worker/promise is added to decoding; the synchronous bounded codec and shared session/ring/pull/RPC primitives are reused. Importing the isolated entry loads no Node/vendor backend, SDK, old device-decoder package or implicit download.

## Evidence,validation and remaining scope

Pinned [manufacturer documentation](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#poctorm3102-bluetoothmodel_poctor_m3102) and [SDK1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256`a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `viatom-coverage.json#sourcePins.poctor` records hashes of the five inspected public API/protocol classes. Static javap inspection only; SDK not installed, executed, linked or redistributed; no private key/resources accessed.

15 new focused main+34 affected regressions=49 pass; one new authenticated worker HTTP+two worker regressions=3 pass. Strict consumer hints check analyte/unit unions, nullable clocks/values, SDK result/overflow union, raw frames and unsupported methods. Independent Python struct/reference parity covers196608 raw/numeric rows and 23 limit/default/overflow boundaries. Focused cases also cover every split/coalesced record, all 256 analyte codes, Unicode/numeric/calendar boundaries, strict CRLF/UTF8/field/input/queue limits, zero native writes, source identity, shared-cursor filtering, abort/deadline/fault/close and forced-close quarantine.

Remaining:physical/current-firmware/mobile/Capacitor and sustained recovery acceptance; independent native identity/record authenticity, unparsed field meanings, clock intent/continuity and any other firmware's formats/commands. No history/realtime provenance, clinical validity or unsupported query is inferred. Group 14 now covers9/10 original candidate labels, plus GM_300SNT-BLE; next VTM AD5, then group 15. Wellue remains13/15 model groups complete and priority 2 remains active.

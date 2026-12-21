# LPM311 local lipid panels

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact use](#compact-use)
- [Exact report layout](#exact-report-layout)
- [Reported values and SDK behavior](#reported-values-and-sdk-behavior)
- [Data requests, common getters and native batches](#data-requests-common-getters-and-native-batches)
- [Bounds, threads and evidence](#bounds-threads-and-evidence)

</details>
<!-- end guide navigation -->

<img src="../../../assets/icons/viatom.svg" width="24" height="24" alt="LPM311 lipid analyzer"> Selected **LPM311 / SDK model 78**, profile `lpm311-sdk139`. Independent BLE receiver for complete 44-byte lipid reports: reported total cholesterol, HDL and triglycerides, separate SDK-calculated LDL/ratio, date, unit and user bytes. Typed common `getLipids()` and native tools preserve the original source alongside parsed values. No vendor SDK/backend runtime is installed or bundled. Physical/current-firmware/mobile acceptance remains priority 1, last.

## Compact use

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomLpm311Device } from 'health-codec/local/viatom/lpm311';

const analyzer = createHealthApi({
  analyzer: viatomLpm311Device(
    { lipids: true, events: true, profile: true },
    {
      profile: 'lpm311-sdk139',
      startup: 'request-data',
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
}).device('analyzer');
await analyzer.start({}); // Subscribe, then one delayed source data request.
const result = await analyzer.getLipids();
if (result.status === 'ok') {
  const panel = result.data.lipids;
  saveReported(panel.reported, panel.unit, panel.calendar, result.raw);
  saveVendorCalculations(panel.sdk); // Calculations remain explicitly separate.
}
await analyzer.disconnect();
```

Supply exactly one authorized structural Web Bluetooth/Capacitor `device` or host `openLink(signal, fail)`. Source ownership and selected host link are snapshotted before I/O. `startup` defaults to `passive`; choose `request-data` as above to request reports during readiness, or explicitly call `await analyzer.api.connection().requestData()` later. No automatic polling, model discovery, clock sync, measurement/reset command or reconnect loop occurs.

| Role | UUID |
| --- | --- |
| Service | `0000ffe0-0000-1000-8000-00805f9b34fb` |
| Write and notification, duplex | `0000ffe1-0000-1000-8000-00805f9b34fb` |

Grant that service before opening. `viatomLpm311Gatt` is frozen; shared service names do not identify a product. This route is separate from AD5/VTM20F and AOJ. The source supplies no native serial, identity/INFO query, ACK, transaction ID, record count or end marker. Identity is explicitly `selected-link-no-native-identity`.

## Exact report layout

The source consumes consecutive **44-byte records**, without checking a header, delimiter, checksum or trailer. `frame.raw`, `frame.payload` and `data.raw` preserve the complete record. Integrity is `size-only-no-header-or-checksum`. Caller-selected stream alignment is required; lost/inserted bytes cannot be detected or resynchronized from this contract. Even a malformed full record remains inspectable through nullable fields and raw bytes.

| Byte offsets | Native field | Interpretation |
| --- | --- | --- |
| 0–3 | `dateText.year` | Four ASCII decimal characters |
| 4–5 | `dateText.month` | Two decimal characters |
| 6–7 | `dateText.day` | Two decimal characters |
| 8–9 | `dateText.hour` | Two decimal characters |
| 10–11 | `dateText.minute` | Two decimal characters |
| 12–13 | `dateText.second` | Two decimal characters |
| 14 | `reservedRaw.byte14` | Source-ignored separator, preserved without a required value |
| 15–22 | `reported.cholesterol.hex` | Eight source hexadecimal characters representing a big-endian 32-bit integer |
| 23–30 | `reported.hdl.hex` | Same encoding |
| 31–38 | `reported.triglycerides.hex` | Same encoding |
| 39 | `reservedRaw.byte39` | Source-ignored separator, preserved |
| 40 | `unitText` / `unitCode` | Decimal character: 0 mmol/L, 1 mg/dL; other codes remain unknown |
| 41–43 | `userRaw` / `user` | Exactly three source bytes, UTF-8/Java edge-trim view; not an authenticated account identity |

There is no reported LDL word, ratio word, sensor waveform or separate native diagnostic/log body. The source's internal parser admits 41 bytes, but its actual receive path supplies fixed 44-byte records; this implementation exposes that actual stream boundary. It does not guess a shorter export format or append unknown extra bytes to a record.

`calendar` retains nullable decimal fields, Gregorian `valid` and `clockBasis:'device-local-civil-unspecified-zone'`. Invalid digits remain null; impossible dates remain invalid without normalization. No timezone, UTC timestamp, current date or two-digit-year expansion is invented. Original text is retained. `sdk.calendar` separately retains the source's nondecimal-to-zero fallback.

## Reported values and SDK behavior

Each reported analyte has:

- `hex`: exact eight-character token; it is not decimal text or an IEEE float.
- `word`: strict unsigned big-endian 32-bit interpretation, null for malformed hex.
- `signedWord`: corresponding Java signed 32-bit interpretation, before scaling.
- `sourceMissing`: true only when the **first character is lowercase `f`**, matching the source check.
- `value`: signed source-scale value, divided by 100 for unit 0 or unchanged for unit 1; null for missing, malformed hex or unknown units.

Full unsigned words and original case remain accessible. For example `f0000001` is a source missing marker, but `FFFFFFFF` passes the source's case-sensitive check and becomes signed −1. We preserve both outcomes rather than silently uppercasing input, clamping values or treating all high-bit words as missing.

`sdk` is the vendor projection alongside these explicit fields. It retains nondecimal unit fallback to 0, signed values, zero for lowercase-`f` missing markers and the SDK's permissive ASCII hex conversion (`Character.digit` failures become −1 nibbles before byte packing). Strict malformed values remain null in `reported`. Non-ASCII malformed analyte tokens have no claimed SDK numeric emulation and remain null there too; exact bytes are retained. `user` uses strict UTF-8, returning null on invalid input, while `sdk.user` keeps the replacement-decoded view. Java trim removes only edge characters ≤U+0020: BOM and NBSP are preserved. User labels never replace `source.targetUserId` or device ownership.

The source's calculated outputs are **not additional measurements**:

| SDK output | Exact source rule |
| --- | --- |
| `calculatedLdl` | Known unit and all three nonzero source values: C−H−T/5 in mg/dL, or C−H−T/2.2 in mmol/L; otherwise source zero. Unemulated text produces null |
| `calculatedCholesterolHdlRatio` | C/H only when nonzero C and H lie within the SDK's inclusive cholesterol/HDL display bounds; otherwise zero |

Unknown numeric units leave source analyte integers unscaled in `sdk`, with calculated LDL/ratio zero and unavailable displays; the main `unit` and reported `value` stay null. No cross-unit conversion or clinical interpretation is added.

`sdk.display` uses structured `value`, `below`, `above`, `missing` or `unavailable` tags. This preserves source display semantics without claiming locale-dependent Java numeric strings:

| Analyte | mg/dL SDK display bounds | mmol/L SDK display bounds |
| --- | --- | --- |
| Cholesterol | 100–500 | 2.59–12.93 |
| HDL | 15–100 | 0.39–2.59 |
| Triglycerides | 45–650 | 0.51–7.34 |
| Calculated LDL | 50–190 | 1.29–4.91 |

The first three outputs display below-bound even for zero. Calculated LDL ≤0 and ratio 0 use `missing`; otherwise LDL uses bounds and ratio retains its numeric value. These are vendor display rules, not clinical reference ranges or quality guarantees. Reported integers, malformed fields and raw bytes are never dropped by those tags.

## Data requests, common getters and native batches

`encodeViatomLpm311DataRequest()` returns only ASCII **`connect`**, hex `63 6f 6e 6e 65 63 74`. The SDK waits 1000 ms before writing it. `requestDelayMs` defaults to 1000, with explicit 0–30000 ms overrides for host/device workflows; keep the operation timeout longer than the chosen delay. The bounded one-shot delay is canceled on failure/abort and does not become a recurring timer.

`requestData()` returns exact written bytes, delay, `acknowledgement:'not-provided'` and `acquisitionComplete:false`. It returns after the transport write, without awaiting or consuming a report. Readiness with `startup:'request-data'` includes the same serialized request. Reports can arrive before the receipt, remain queued, and have no verified whole-history completeness. Repeated requests do not invent deduplication or record-count semantics. `close()` releases the transport, not an asserted device stop.

| Mapping | Common handle | Output |
| --- | --- | --- |
| `lipids` | `getLipids()` | Complete typed panel with reported/SDK/raw distinctions |
| `events` | `getEvents()` | One event per original record, full native reading under `raw` |
| `profile` | `getProfile()` | Literal model/SDK78/profile, selected link, request/resource/integrity limits; no native query |

The shared `lipids` vocabulary also supports `getData({lipids:{}})` and selected remote HTTP/socket getters. Contents remain source-specific. Only selected methods appear in concrete type hints. This is not a glucose source.

The sole native handle is `.api.connection()`: `ready`, `closed`, `requestData()`, `read()`, `readBatch(limit?)`, `metadata()`, `stats()` and `close()`. There is no `.specific` alias, arbitrary writer, INFO/serial query or measurement/reset API.

Events, lipids and native reads consume **one FIFO**; no report is replayed for a second getter. Profile does not consume it. Batch reads accept 1–256, default 64, drain only currently retained records in order and await readiness once; empty reads return null/[] immediately. They neither request more data nor wait for a full batch. For archival mixed application pipelines, drain native batches or one common stream and fan out in your application.

Every reading retains source ownership, host record index, original frame and host-receipt UTC milliseconds. Device civil date stays in the panel; host receipt does not establish native measurement timing or cadence.

## Bounds, threads and evidence

LPM311 reuses `fixed-frame.ts` with an explicit empty-header/44-byte policy. Header-bearing AD5/MD1000/VCOMIN policies keep their checks. Fixed scratch is 44 bytes; input is bounded to 64 KiB and 256 frames per push, with iterative parsing and no per-record worker/promise. The canonical owned command session and O(1) ring handle cancellation, deadlines, queue cleanup and forced-close quarantine.

Unsolicited retention defaults to 128/hard 4096 records and 1 MiB/hard 64 MiB. The byte budget charges frame raw/payload, decoded raw/user arrays, and twice the length of dynamic date/unit/hex/user/SDK-user strings. Static enums/keys and JavaScript object overhead are not included. The ASCII `abc` fixture charges 225 bytes (135 array bytes +90 UTF-16 bytes). Count and byte overflows fail closed and clear retention. Close reports discarded records and partial bytes, with `nativeAcquisitionStopped:false`.

Browser/Capacitor callers provide their authorized device binding. Host applications may own the link in the optional [acquisition-worker server](../../api/SERVER.md) and expose selected getters over authenticated HTTP/socket routes. Worker tests cover the new lipid getter and grouped reads, source ownership, raw arrays, unknown units and missing/UTF-8 fields. No optional backend is downloaded by importing this entry.

Pinned [manufacturer example](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md) and [SDK 1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `viatom-coverage.json#sourcePins.lpm311` records ten public protocol/API class hashes and the archive/classes chain: registry/model, handler, delayed request coroutine, duplex manager, native/public DTOs and numeric/text helpers. Static javap only; no SDK execution/linking/redistribution or private-resource/key access.

Validation: 15 new main tests plus 48 relevant fixed-framer/API regressions (63), one new authenticated worker HTTP check plus two worker regressions (3), strict public hints and 65536 independent Python composite panels/196608 reported-analyte decodes, with derived/display parity and the exact data request. Fixtures are synthetic source layouts, not device captures.

Remaining: physical/current-firmware/mobile/Capacitor/bonding/recovery and sustained transfers; verified alignment/integrity/native identity/zone/completeness, other firmware/radio/export formats and exact Java display-string rendering if an application needs that UI. Selected source data access is complete at this boundary. Current progress: [support audit](VIATOM-SUPPORT.md).

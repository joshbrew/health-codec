# Wellue/Viatom selected OxyII models

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Exact selections and transport](#exact-selections-and-transport)
- [Compact common workflow](#compact-common-workflow)
- [Stable binary identity and type hints](#stable-binary-identity-and-type-hints)
- [Raw optical request and exact response](#raw-optical-request-and-exact-response)
- [Explicit preparation, encrypted sessions and files](#explicit-preparation-encrypted-sessions-and-files)
- [Bounds, threading and remaining work](#bounds-threading-and-remaining-work)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/oxy2-models` exports `viatomOxy2ModelDevice`, `createViatomOxy2Model`, the frozen `viatomOxy2ModelProfiles` table and the pure `decodeViatomOxy2Ppg` decoder. The aggregate `health-codec/local/viatom` exports the identical tools. [Owned sources](../../../../src/integrations/viatom/oxy2-models/README.md), [canonical live/INFO/files](../VIATOM.md), [explicit native preparation](../VIATOM-CIPHER.md), [vendor queue](../VIATOM-SUPPORT.md).

This implements the **selected demand-data and existing file-contract baseline** for nine exact SDK labels. The selected [plaintext automatic feeds](VIATOM-OXY2-AUTOMATIC.md) are now implemented separately. The selected declared key-reply encrypted automatic baseline is implemented separately; Group 12 remains in progress for other independently established radio/file contracts. A selected label or UUID does not establish physical compatibility of every shipping device.

## Exact selections and transport

| `model` | SDK ID | Profile |
| --- | --- | --- |
| `O2Ring SF` | 219 | `oxy2-models-sdk139` |
| `O2MP` | 220 | `oxy2-models-sdk139` |
| `O2Ring SP` | 221 | `oxy2-models-sdk139` |
| `O2Ring SC` | 226 | `oxy2-models-sdk139` |
| `O2Ring S` | 124 | `oxy2-models-sdk139` |
| `S8-AW` | 144 | `oxy2-models-sdk139` |
| `Band-WU` | 175 | `oxy2-models-sdk139` |
| `SHQO2Pro` | 180 | `oxy2-models-sdk139` |
| `O2RMed S` | 227 | `oxy2-models-sdk139` |

The manufacturer registry maps these IDs through1225 to `doab.dof` (`OxyIIBleInterface`). Both connection paths instantiate `doab.dofm`, whose reviewed service is `e8fb0001-a14b-98f9-831b-4e2941d01248`, command/write `e8fb0002-a14b-98f9-831b-4e2941d01248`, notify `e8fb0003-a14b-98f9-831b-4e2941d01248`. Family is exactly `oxy2` with the existing A5 CRC8 command/status/sequence envelope. There is no fallback to classic14839, FE60, NUS or a different model. `O2MP` is not an `O2M` alias; OxyU SE225 stays on the separately selected classic branch.

SDK manager code requests ATT MTU247 and high connection priority. This facade uses the existing bounded selected-GATT helper; it does not claim browser MTU negotiation. Native file preparation retains its explicit validated host transport receipt where required. Physical MTU/radio behavior remains acceptance work.

## Compact common workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomOxy2ModelDevice } from 'health-codec/local/viatom/oxy2-models';

const ring = createHealthApi({
  ring: viatomOxy2ModelDevice(
    { ppg: 'raw-optical', heartRate: true, profile: true },
    {
      profile: 'oxy2-models-sdk139',
      model: 'O2MP',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      expectedInfoPayload: knownNativeInfoBytes,
      source: {
        targetUserId: 'owner',
        connectionId: 'raw-optical',
        transport: 'web-bluetooth',
      },
    },
  ),
}).device('ring');
await ring.start({});

try {
  const result = await ring.getPpg();
  if (result.status === 'ok')
    await consume(
      result.data.ppg.infrared,
      result.data.ppg.red,
      result.raw,
    );
  await inspect(
    await ring.getHeartRate(),
    ring.api.connection().metadata(),
  );
} finally {
  await ring.disconnect();
}
```

The definition is inert. `start({})` opens exactly one granted browser/Capacitor-compatible structural `device` or injected host `openLink(signal,fail)`, validates stable native INFO and runs only the application's explicitly selected preparation. Direct `createViatomOxy2Model(options)` starts immediately; await `.ready` and always close in `finally`. No chooser, scanning, account login, backend/plugin installation, timer or automatic feed enable runs on import/start. Native tools use one canonical `.api.connection()` property.

`family`, `expectedSerial`, classic `expectedInfo`, `waveform` and `hid` are not facade options. The profile fixes family/radio and binary identity is supplied once. Generic OxyII/HID access remains available through its separate canonical entry. Source ownership, host permissions and target-user authorization stay with the application.

## Stable binary identity and type hints

`expectedInfoPayload` is an independently known **native E1 INFO payload**, not a frame or a guessed object. It is copied before I/O; the strict canonical decoder requires the 38-byte prefix and complete declared serial, up to 18 printable ASCII bytes. This selected route rejects non-ASCII or truncated serials instead of guessing an encoding. Empty serials, shared buffers, invalid input and snapshots above8192 bytes reject before opening the link. SDK UTF-8 automatic paths remain separate contracts.

Stable pins are hardware, all four firmware and bootloader bytes, all eight branch bytes, file version, device type, protocol bytes and exact serial bytes. Native calendar, max packet length, reserved18..19/33..36 and extension bytes may change. The canonical INFO object's `projectId` field retains the raw18..19 word; this SDK treats that slot as reserved, so it is not pinned or used to infer a model. Complete raw INFO remains available. Setup, explicitly prepared INFO readback, `getInfo()` and the INFO refresh preceding pinned OxyII `listFiles()` enforce the same stable comparison. A mismatch reports `ownership` before data/file access. These checks establish session consistency, not cryptographic attestation or product identity proof.

For `model:'O2MP'`, native `metadata()` and common `getProfile()` retain literal model `O2MP`, SDK ID220, family `oxy2`, radio `e8fb`, profile `oxy2-models-sdk139` and identity policy `selected-link-and-stable-binary-info`. `O2Ring SC` retains226. Only selected common getters appear in hints. `ViatomOxy2ModelConnection<M>` inherits the canonical native methods and their expected I/O/JSDoc, plus concrete metadata.

| Handle | Expected output / acquisition |
| --- | --- |
| `getOxygenSaturation()` | Common `%` `Uint8Array`, independent invalid mask; complete native command 04 reading/frame in `raw` |
| `getHeartRate()` | Common `bpm` `Uint16Array`, independent invalid mask; original pulseLE16 word retained |
| `getPpg()` with `ppg:'raw-optical'` | Typed `ViatomOxy2Ppg` in `data.ppg`; complete `ViatomRawPpgReading<'oxy2'>` in `raw`; command 05/payload0701 |
| `getPpg()` with `ppg:true` | Existing command 04 combined display waveform, native source offset/count, unaltered bytes and marker flags; requires no classic waveform option |
| `getActivity()`, `getEvents()` | Native motion/state/parameter observation or canonical sensor-state events, with complete original data retained |
| `getProfile()` | Cached typed selected model and native INFO; no sensor acquisition |
| `.api.connection()` | `ready`, `closed`, `read`, `getRawPpg`, `getInfo`, `getBattery`, `getConfig`, `listFiles`, `readFile`, `metadata`, `stats`, `close` |

The existing command 04 contract retains reported durationLE32, run/sensor state, SpO2, PI source byte/scale10, pulseLE16, flags, motion, battery state/percent and available combined waveform starting at 20. Wave source offset isLE32, countLE16 and exact bytes follow. E4 battery and 00 configuration remain read-only native snapshots. All complete source payloads and frame bytes remain visible; this increment does not invent sleep, accelerometer or other automatic getters from the demand layout.

## Raw optical request and exact response

The pinned dispatcher calls `doad.this.doae` for raw PPG: **command 05, plaintext payload07 01**. It handles demand05 and automatic13 hex with the shared `doad.super` count/optical-row class. This entry implements the demand request only; it does not enable or accept automatic feeds as demand replies. The two-byte request is preserved as audited bytes without inventing a meaning for its fields.

| Response offset | Field | Returned shape |
| --- | --- | --- |
| 0..1 | Unsigned LE16 row count | `count:number`; exact `2+9*count` total payload required |
| 2+9*i..5+9*i | Infrared LE32 word | `infrared:Uint32Array` and `infraredSdkSigned:Int32Array` |
| 6+9*i..9+9*i | Red LE32 word | `red:Uint32Array` and `redSdkSigned:Int32Array` |
| 10+9*i | Unsigned motion byte | `motion:Uint8Array`; not calibrated XYZ |

`kind:'samples'`, `profile:'oxy2-raw-ppg-sdk139'`, `command:5`, `unit:'native-count'`, `nominalSampleRateHz:null`, `cadenceVerified:false`, `continuity:'not-established'` and complete `raw:Uint8Array` accompany the channels. **Count 0/body00 00 is valid zero-row data.** Bodies shorter than 2, partial/extra rows and inconsistent counts fail; classic0..10-byte opaque-ack behavior does not apply. No nominal 150 Hz claim is borrowed from the classic path.

All 32 source bits are retained:FFFFFFFF is 4294967295 unsigned and−1 signed; 80000000 is 2147483648/−2147483648. Signed arrays are zero-copy views of the unsigned channel buffers; mutating either view changes both. Raw payload/frame bytes are independent snapshots. Exact validation precedes one linear channel allocation/decode pass. No display-marker substitution, wavelength/calibration, filtering, HRV/SpO2 derivation or clinical interpretation is applied.

The native reading retains `source`, `frame`, `receivedTimeMs`, acquisition `index`, delivered-row `startIndex`, `clock` and `clockBasis:'host-receipt'`. Zero-row replies advance the acquisition count but add no rows. Host receipt is not acquisition time. Indexes do not establish native loss/continuity. Common and native operations share one exclusive cursor; concurrent operations report `busy`, successive getters acquire separate observations. Use one complete raw reading when fields must remain correlated.

The canonical generic `createViatom({family:'oxy2',...})` and `viatomDevice({ppg:'raw-optical'},...)` now expose this same family-specific raw method/shape. Classic handles keep command 1C/00, nominal 150 source metadata and their distinct opaque-ack union. There are no duplicate public raw aliases.

## Explicit preparation, encrypted sessions and files

Plain demand setup sends E1 INFO only. Files without explicit `fileAccess` report `access-required`. For a host that already owns preparation, supply `{mode:'host-prepared-plaintext',maxChunkBytes:...}`. Otherwise choose an independently established native no-reply/key-reply contract from the canonical [preparation](../VIATOM.md) and [cipher guide](../VIATOM-CIPHER.md). The model label never chooses an auth/firmware profile automatically. No clock, alarm/config, measurement/reset or destructive file writes are introduced; explicitly requested preparation retains its existing disable/feed-reset semantics.

The SDK decrypts raw05 replies when its session encryption flag is active. The canonical supported encrypted-reply set now includes05 alongside00/04/E1/E4/F1/F2/F3; one shared bounded list owns both validation and defaults. In an explicitly configured key-reply session the 0701 request is encrypted through the injected provider, optical data decodes from `decodedPayload`, and original ciphertext remains in `frame.payload`/`frame.raw` with `cipher:'aes-128-ecb-pkcs7'`. Strict padding/size/command/status/sequence checks and owned cipher cleanup remain unchanged. No alignment guessing, SDK key extraction or fallback occurs. This tests the declared generic crypto contract; it does not establish encrypted firmware acceptance for all nine labels.

Pinned `listFiles()` refreshes/rechecks INFO before F1, then preserves complete native names/raw response. `readFile(name,{signal,onChunk,...bounds})` reuses F2 START/F3 increasing offsets/F4 END, awaited observers, exact bytes, bounded allocation/time and acknowledged cleanup. The existing selected OxyII finalized reader, `openViatomRecording(bytes,{family:'oxy2'})`, retains native header/body/trailer fields, invalid masks, byte-width policy, checksum/dedup decisions and sample-index clocks. Alternate model-specific stored bodies and other logs are not inferred from a shared dispatcher.

## Bounds, threading and remaining work

Defaults remain5s per operation, 2s close, 8192-byte decoder payload and no inter-write pause; maxima300s/30s/65535 bytes/1000 ms pause. This model facade requires payload capacity at least 38 bytes. INFO identity snapshots are separately capped at 8192. Pure raw decoding accepts up to 65535 bytes/7281 rows; default plaintext acquisition capacity allows910 rows. Encrypted replies must also fit PKCS7 padding in that budget:909 rows at 8192 bytes, or 7279 at the 65535-byte maximum. Native writes use the existing selected-GATT chunk budget, notifications cap at 65536 bytes. File defaults 4 MiB/8192 chunks/120s and maxima64 MiB/65536 chunks/3600s remain authoritative. There are no unbounded queues, growing-array concatenations, replay buffers or background drains in this demand route.

Definitions compose with the [existing worker/demo HTTP host](../../../api/SERVER.md) and canonical typed wire format. A host factory can return `{ring:{device:viatomOxy2ModelDevice(mapping,options),setup:{}}}`; the same common getters work remotely. Open the host-owned BLE/serial/native bridge inside its worker where available; granted DOM/plugin objects are not assumed transferable. Ownership, target-user authorization, cancellation, deadlines and late-open/close fencing stay in the canonical engine. Optional native/plugin/cipher backends are injected and loaded only when selected.

Source facts are pinned in `viatom-coverage.json#sourcePins.oxy2Models`: manufacturer LepuDemo commit `c6b54051b44bf4cbc106d03477f252e7964a0b5c`, SDK1.3.9 AAR SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. Registry/constants, both managers, request bytes, plaintext/encrypted dispatch branches and optical payload classes were statically inspected. The attempted pinned GitHub page refresh was unavailable; the existing pinned local artifact supplied the evidence. SDK classes were never executed, installed or redistributed; no key/signing material was inspected.

Validation covers11 new main tests, nine exact model/GATT selections, all 28 optical reply fragment widths, maximum/zero/malformed rows, every stable identity field at setup/refresh/list, volatile INFO fields, native files/END/config/battery, canonical ownership/deadline/abort and positive/negative strict public types.98 affected main regressions plus one new encrypted-raw test/ten cipher regressions and one new authenticated worker HTTP/two worker regressions pass. No physical/current-firmware/mobile/sustained recovery acceptance is claimed.

[Plaintext automatic parameter/sleep/wave/optical/XYZ access](VIATOM-OXY2-AUTOMATIC.md) is implemented through its own explicit workflow. Next in group 12:bounded alternate radio/file audits, then queued ECG/monitor/home-vitals labels. Physical/account acceptance remains priority 1, last.

The final5 OxyII selectors now complete the pinned9-ID registry set and apply to both demand/files and plaintext automatic workflows. [Exact labels and full coverage](VIATOM-OXY-MODEL-COVERAGE.md) include the existing generic O2Ring S124 baseline as an explicit typed policy, not a new protocol.

The selected [declared key-reply encrypted automatic workflow](VIATOM-OXY2-ENCRYPTED.md) now uses the same provider ownership/key erasure/serialized-operation primitive as native demand/file sessions. It is an explicit separate profile and does not infer a firmware/key scheme from any of the nine model labels. Group 12 now proceeds to the bounded alternate radio/stored-body audit.

[Selected stored PPG138](VIATOM-OXY2-PPG-FILES.md) now has its own pure reader and finite common factory on this same public entry. It composes with known-name native downloads through an app-owned loader; the SpO2 finalized reader and live optical05 payload remain distinct explicit formats. Full raw/header/word metadata, unresolved clocks and exact limits are documented there.

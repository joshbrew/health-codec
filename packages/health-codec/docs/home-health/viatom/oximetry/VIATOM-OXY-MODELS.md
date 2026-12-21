# Wellue/Viatom classic ring and overnight models

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Exact model policies](#exact-model-policies)
- [Compact common workflow](#compact-common-workflow)
- [Stable native identity](#stable-native-identity)
- [Typed data and native methods](#typed-data-and-native-methods)
- [Native files and finalized readers](#native-files-and-finalized-readers)
- [Bounds,platforms and remaining work](#boundsplatforms-and-remaining-work)
- [Raw optical PPG demand path](#raw-optical-ppg-demand-path)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/oxy-models` adds **35 explicit classic Oxy model selections** over the existing native Oxy client. The aggregate `health-codec/local/viatom` exports the same factories. [Owned sources](../../../../src/integrations/viatom/oxy-models/README.md), [canonical wire/data/file contracts](../VIATOM.md), [vendor queue](../VIATOM-SUPPORT.md).

This completes the classic selection branch of group 12. **Group 12 remains in progress** for bounded alternate radio/file audits; the declared key-reply encrypted automatic baseline is implemented separately; the pinned35/9 model-policy tables are now complete. [Consolidated coverage and exact source-label notes](VIATOM-OXY-MODEL-COVERAGE.md). These selections include the already supported generic O2Ring baseline; they are not35 newly physically accepted products or a claim that every firmware bearing these names uses classic Oxy.

## Exact model policies

| `model` | SDK model ID | `model` | SDK model ID |
| --- | --- | --- | --- |
| O2Ring | 4 | O2M | 25 |
| BabyO2 | 13 | BabyO2N | 29 |
| O2BAND | 2 | WearO2 | 5 |
| SleepU | 6 | Oxylink | 10 |
| KidsO2 | 11 | Oxyfit | 20 |
| OxyRing | 63 | OxyU | 69 |
| CMRing | 66 | O2M-WPS | 101 |
| Oxyfit-WPS | 112 | KidsO2-WPS | 113 |
| O2RingF | 203 | O2Ring-RE | 217 |
| OxyU SE | 225 | SHQFlex | 232 |
| O2 Intg | 233 | MT PO2 | 242 |
| MT PO4 | 243 | O2 | 1 |
| SleepO2 | 3 | O2NCI | 48 |
| BBSM S1 | 64 | AI-S100 | 72 |
| O2S | 170 | Lepu PO6 | 171 |
| BM10 | 182 | JFR1001 | 193 |
| JFK1001 | 197 | OMP | 213 |
| O2R WAVE | 222 |  |  |

`viatomOxyModelProfiles` is the frozen source table. O2Ring4 and OxyRing63 remain distinct exact labels. SDK registry numbers describe caller selection, not an inferred device-reported `Model` value. O2BAND corresponds to SDK `MODEL_SNOREO2`; no marketing-name aliases or automatic name/UUID probing are introduced.

All these selections explicitly choose profile **`oxy-classic-models-sdk139`**, family **`oxy`** and the reviewed classic GATT:

| Purpose | UUID |
| --- | --- |
| Service | 14839ac4-7d7e-415c-9a42-167340cf2339 |
| Command/write | 8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3 |
| Response/notify | 0734594a-a8e7-4b1a-a6b1-cd5243059a57 |

The manufacturer dispatcher supports additional A5/E8FB and FE60/FE61/FE62 transports and distinct data paths. Sharing that dispatcher does not establish classic-protocol compatibility. This entry does not silently try those paths. OxyU SE225 and six other newly traced common-dispatcher labels now have explicit classic selections. The separate [classic FE60 entry](VIATOM-OXY-FE60.md) binds the same model table over FE60/61/62. O2Ring SF219, O2MP220, O2Ring SP221 and O2Ring SC226 use a different dispatcher and now have a separate [selected OxyII demand/file baseline](VIATOM-OXY2-MODELS.md); O2MP is not an O2M alias.

## Compact common workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomOxyModelDevice } from 'health-codec/local/viatom/oxy-models';

const ring = createHealthApi({
  ring: viatomOxyModelDevice(
    { oxygenSaturation: true, heartRate: true, ppg: true, profile: true },
    {
      profile: 'oxy-classic-models-sdk139',
      model: 'SleepU',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      expectedInfo: knownStableIdentity,
      waveform: true,
      source: {
        targetUserId: 'owner',
        connectionId: 'overnight-session',
        transport: 'web-bluetooth',
      },
    },
  ),
}).device('ring');
await ring.start({});

try {
  const result = await ring.getOxygenSaturation();
  if (result.status === 'ok')
    await consume(result.data.oxygenSaturation, result.raw);
  const native = ring.api.connection();
  const info = await native.getInfo();
  const files = await native.listFiles();
  await inspect(info, files);
} finally {
  await ring.disconnect();
}
```

Supply exactly one granted browser/Capacitor-compatible `device` or host-owned `openLink(signal,fail)` from the application's BLE provider. The common definition is inert; `start({})` opens the link and reads INFO before any demand data/file operation. Direct `createViatomOxyModel(options)` starts immediately; await `.ready` and close in `finally`. No chooser, scan, clock write, login, heartbeat, SDK/backend installation or background polling happens on import. Host permissions and target-user authorization remain the application's responsibility.

The definition snapshots identity, source, mapping and options before I/O. The selected link must match `expectedDeviceId`. `family`, `expectedSerial`, `hid` and `fileAccess` are not options for this entry:the profile fixes the family/link route, and the serial comes from the one required identity object. OxyII/HID/cipher setup remains available through the separate canonical entries and documented explicit contracts.

## Stable native identity

`knownStableIdentity` is an independently known object with required **own** `SN`, `SoftwareVer`, `HardwareVer` fields and optional `BranchCode`, `Model`. Each value is a nonempty string of at most 256 characters or a finite number. Exact native JSON scalar types matter:`1` does not match `'1'`. There is no version parsing, case conversion or inference that `Model` equals the SDK ID.

All supplied fields must match native INFO on setup, `getInfo()` and the INFO refresh inside `listFiles()`. A mismatch reports `ViatomError` code `ownership`. Battery, time, file lists and other dynamic JSON values are deliberately excluded from pins and may change between reads. Unknown pin keys are rejected. Full INFO values, including native additions, remain available in `.json` and `.raw`; they are not dropped or forced into a fixed JSON schema.

The pins establish selected-link/session identity consistency. They are not cryptographic attestation or automatic proof that the selected SDK model label matches hardware. Model/profile, exact SDK ID, identity policy and a copied pin object are exposed in native `metadata()` and common `getProfile()`; physical model/firmware acceptance remains deferred.

## Typed data and native methods

The canonical [Oxy contract](../VIATOM.md) owns all binary layouts and lifecycle rules. This facade adds concrete model/profile metadata without another decoder or transfer implementation.

| Handle | Expected result |
| --- | --- |
| `getOxygenSaturation()` | Common `%` `Uint8Array`, independent invalid mask and host-receipt clock; full correlated native reading/frame in `raw` |
| `getHeartRate()` | Common `bpm` `Uint16Array`, independent invalid mask and raw native pulse words |
| `getPpg()` | With `ppg:true`, classic1B display-waveform chunks and complete raw frames, requiring `waveform:true`; with `ppg:'raw-optical'`, distinct typed1C optical samples/short acknowledgement below |
| `getActivity()` | Native reading containing available steps, motion, status and source fields |
| `getEvents()` | Canonical native sensor-state events with full reading retained |
| `getProfile()` | Cached selected-model/native INFO metadata; does not advance the data cursor |
| `.api.connection()` | Canonical typed native connection plus literal selected model and SDK ID |

Only selected common getters appear in type hints. For example `model:'SleepU'` retains `metadata().model:'SleepU'` and `sdkModelId:6`; `KidsO2` retains11. Native `.api` exposes `ready`, `closed`, `read()`, `getRawPpg()`, `getInfo()`, `getBattery()`, `listFiles()`, `readFile(name,options)`, `metadata()`, `stats()` and `close()`, with expected native result types and JSDoc. Classic handles do not expose OxyII `getConfig()`. There is one native-tools property, `.api`.

INFO uses command 14 hex; parameters17 retain SpO2, pulseLE16, stepsLE32, battery percent/state, motion, PI and flags. Classic waveform1B retains SpO2, pulseLE16, battery, PI, runStatus and exact waveform bytes/count. The optional waveform path makes **two separate demand requests17 then1B** and preserves both snapshots. It does not fabricate a merged simultaneous measurement. Marker bytes 156/246 remain unchanged; sample rate, acquisition clock and continuity are not inferred. Raw optical demand1C is now an explicit, distinct selection described below. [Selected automatic S3 waveform/PPG/accelerometer feeds](VIATOM-OXY-S3.md) are now implemented separately for model199; this classic selection does not silently enable or infer them.

All getters/native operations share one exclusive cursor. Concurrent operations report `busy`; successive getters acquire successive native observations. Use one native reading/full common `raw` when channels must remain correlated. No replay buffer, background drain, filtering, HRV calculation, resampling or clinical interpretation is added.

## Native files and finalized readers

`listFiles()` rereads INFO, rechecks stable pins and parses native `FileList` without renaming or deduplication. `readFile(name,{signal,onChunk,...bounds})` uses the existing03 START/04 increasing-block/05 END engine, awaited observers, complete raw byte results and acknowledged END/owned cleanup. Returned bytes are unchanged. A frame CRC/END acknowledgement is not proof of a whole-file checksum or acquisition continuity.

Use `openViatomRecording(file.bytes,{family:'oxy'})` from `health-codec/local/viatom` for the existing selected40-byte-header/five-byte-record finalized profile. Other stored body editions are not inferred from the selected model. The same aggregate exports `viatomRecordingDevice` for finite common getters; it does not claim stored PPG. Original header/trailer/reserved bytes, source words, invalid flags and sample-index clocks remain visible. See the canonical guide for fields and integrity policy.

## Bounds,platforms and remaining work

The canonical client enforces one shared link lease, serialized commands, abort/late-open fencing, bounded parsing and owned cleanup. Defaults are 5s per operation, 2s close, 8192-byte payload capacity and 20 ms classic inter-write pause. Explicit maxima are 300s operation, 30s close, 65535-byte payload and 1000 ms pause; pause0 is caller-selectable. Native GATT writes stay bounded by the existing20-byte chunk policy. File defaults are 4 MiB/8192 chunks/120s; maxima64 MiB/65536 chunks/3600s, with per-command and callback deadlines still enforced. No speculative retries/reconnect are added.

Definitions compose with the existing lazy worker/demo HTTP host and canonical typed wire transport. No new backend is bundled. Focused validation covers8 model tests now exercising23 model/GATT selections, stable/dynamic identity, common/raw/native files and ownership/cancellation; 71 affected classic/file/auth/HID regressions; one actual separate-worker/authenticated HTTP check plus one SP20 worker regression; strict public model/getter consumers. These are synthetic protocol checks, not physical BLE/mobile-driver acceptance.

[Selected automatic S3 parameter/wave/PPG/accelerometer baseline](VIATOM-OXY-S3.md) is implemented separately. The [selected Si hybrid baseline](VIATOM-OXY-SI.md) is also implemented. [Classic FE60 and seven additional common-dispatcher labels](VIATOM-OXY-FE60.md) are now implemented explicitly. Still open in **group 12**:automatic feeds for the separate A5 dispatcher models219/220/221/226, other FE60/A5/encrypted editions and feasible file editions. SDK source evidence is pinned in `viatom-coverage.json#sourcePins.oxyModels`; SDK bytecode was statically inspected only, never executed, installed or redistributed. Physical/current-firmware/radio/mobile/background/sustained recovery acceptance remains priority 1, last.

## Raw optical PPG demand path

Select **`ppg:'raw-optical'`** in the same common factory to request native infrared/red optical words rather than the display waveform. No additional package/backend is needed:

```js
const ring = createHealthApi({
  ring: viatomOxyModelDevice(
    { ppg: 'raw-optical', heartRate: true, profile: true },
    {
      profile: 'oxy-classic-models-sdk139',
      model: 'SleepU',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      expectedInfo: knownStableIdentity,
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
  if (result.status === 'ok') {
    const ppg = result.data.ppg;
    if (ppg.kind === 'samples')
      await consume(ppg.infrared, ppg.red, ppg.motion, result.raw);
    else await inspect(ppg.raw); // Successful short native response,not fabricated samples.
  }
} finally {
  await ring.disconnect();
}
```

For explicit control, use `await ring.api.connection().getRawPpg()`. That native method is also present on classic `createViatom({family:'oxy',...})` connections. OxyII now exposes its own separately typed [05/0701 raw optical contract](VIATOM-OXY2-MODELS.md). Finite recording definitions reject raw optical acquisition before I/O; strict public consumers verify the distinct protocol/data hints. Classic `ppg:true` retains its existing1B display-waveform behavior and requires `waveform:true`. The raw selection does not require that option; other common getters still use their normal parameter reads and any explicitly requested display-waveform polling. Selecting raw data does not change sensor behavior automatically.

### Exact request/reply and data shapes

One call sends **classic command 1C hex /28 decimal, payload00** through the existing AA/55 CRC8 envelope and shared serialized command engine. Startup still sends only INFO14. No automatic-feed enable, clock/config/auth write or polling timer is introduced. The native response status must succeed and its sequence match the outstanding classic transaction.

The reviewed dispatcher treats a successful body of **0..10 bytes** as a short acknowledgement. `data.kind:'acknowledgement'` preserves its complete `raw:Uint8Array`; there is no claimed record count, channel array, feed-start state or decoded meaning for those bytes. Consumers can distinguish this result in type hints without confusing it with zero-valued PPG.

For bodies of at least 11 bytes, the exact selected contract is:

| Offset | Native field | Returned data |
| --- | --- | --- |
| 0..1 | Unsigned LE16 row count | `count:number`; nonzero and exact `2+9*count` total bytes required |
| 2+9*i ..5+9*i | Infrared LE32 source word | `infrared:Uint32Array`, plus `infraredSdkSigned:Int32Array` |
| 6+9*i ..9+9*i | Red LE32 source word | `red:Uint32Array`, plus `redSdkSigned:Int32Array` |
| 10+9*i | Native unsigned motion byte | `motion:Uint8Array`; not calibrated XYZ acceleration |

`data.kind:'samples'` also returns `profile:'oxy-raw-ppg-sdk139'`, `command:28`, `unit:'native-count'`, `nominalSampleRateHz:150`, `cadenceVerified:false`, `continuity:'not-established'` and the **complete original payload** in `raw`. Manufacturer documentation states150 Hz; this is a nominal source claim, not an observed acquisition clock. Both optical values belong to the same source row. There is no wavelength/calibration/unit conversion, display-marker substitution, DC removal, HRV/SpO2 derivation or filtering. Native 156/246 words retain their optical meaning without display-waveform marker interpretation.

The SDK's Java `int` projection makes high-bit optical words negative. The API keeps all 32 source bits in the unsigned arrays and exposes the signed interpretation separately:FFFFFFFF is 4294967295/−1; 80000000 is 2147483648/−2147483648. Each signed array is a **zero-copy view of its unsigned channel buffer**; mutating either view changes both. The independent full raw payload and full transport frame remain unchanged. The parser allocates channels once after exact length validation, using one linear pass; it does not concatenate growing arrays as the SDK does. Truncated/mismatched/extra bodies fail explicitly rather than returning SDK-style zero padding or ignored tails.

`getRawPpg()` returns `ViatomRawPpgReading` with `kind:'raw-ppg'`, `source`, `data`, `frame`, `receivedTimeMs`, `index`, `startIndex`, `clock` and `clockBasis:'host-receipt'`. `frame` retains the full native envelope/payload. `index` counts demand acquisitions across the native session; `startIndex` counts delivered raw optical rows only. A short reply advances the acquisition count and contributes no sample rows. Neither index establishes native loss/continuity. The clock is notification receipt UTC milliseconds, not acquisition time; no timestamps are synthesized from nominal 150 Hz. `decodeViatomRawPpg(payload)` is also exported for bounded pure decoding by apps/workers.

Common `getPpg()` returns the discriminated `ViatomRawPpg` object in `data.ppg` and the complete `ViatomRawPpgReading` in `raw`. Only that selected raw getter sends1C; `getHeartRate()` sends its separate17 query and `getProfile()` remains cached. All native/common operations use the same exclusive owner, deadline, abort and cleanup. A slow consumer controls demand; no unbounded queue, replay or background drain is created. Generic `stream('ppg')` remains demand-driven and does not enable the device's automatic mode.

The pure decoder accepts at most 65535 payload bytes, limiting exact nine-byte data bodies to 7281 rows. Native setup's default 8192-byte payload bound allows at most 910 rows; an explicit larger `maxPayloadBytes` remains capped at 65535. Malformed source counts are rejected before channel allocation. Existing transport write limits, per-operation deadlines and bounded cleanup remain authoritative.

Raw-path validation adds 10 focused tests, 65536 independently encoded full-word/motion patterns, all short lengths and fragmentation chunk widths, maximum-size/count mismatch cases, native framing/status/CRC/ownership/deadline/abort checks and exact positive/negative type consumers.79 affected classic/model/file/auth/HID regressions pass. One new authenticated separate-worker HTTP test verifies preserved Uint32/Int32/Uint8 arrays and source clocks, alongside two worker regressions. No physical/device-specific150 Hz acceptance is claimed. The manufacturer exposes this command through the shared Oxy dispatcher; the explicit raw selection does not establish every selected model/firmware's channel support.

The final12 pinned common-dispatcher selections are implemented; the table now equals all 35 reviewed registry IDs. O2 uses MODEL_CHECKO2/BT_NAME_O2, O2NCI uses MODEL_RINGO2/BT_NAME_RINGO2, and AI-S100 follows its exact Bluetooth spelling. They inherit this same contract without aliases. Latest [table-expansion validation](VIATOM-OXY-MODEL-COVERAGE.md) covers all 35 classic/FE60 selections and every added label through raw/common/native file workflows.

The same35-selector table now also serves the explicit [common Oxy A5/E8FB plaintext demand edition](VIATOM-OXY-A5.md). That profile requires binary INFO pins and uses 12-byte native config/02 parameters/04 combined/05 optical/F1..F4; classic JSON and 14839/FE60 profiles remain explicit independent choices.

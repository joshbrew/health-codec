# Checkme Pod live data and stored checks

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact live setup](#compact-live-setup)
- [Native client and transport](#native-client-and-transport)
- [Live layout, units and clocks](#live-layout-units-and-clocks)
- [Stored list and compact native acquisition](#stored-list-and-compact-native-acquisition)
- [Lifecycle, workers and backend isolation](#lifecycle-workers-and-backend-isolation)
- [Sources, evidence and remaining Checkme work](#sources-evidence-and-remaining-checkme-work)

</details>
<!-- end guide navigation -->

Import from `health-codec/local/viatom`. The explicit Pod profiles cover live pulse rate, oxygen saturation, perfusion index, temperature, raw pulse waveform and status fields, plus the native `oxi_T.dat` check list. Direct selected GATT/host connections and finite common getters reuse the same classic session, ownership, transfer, clock and cleanup implementation as [Checkme LE](VIATOM-CHECKME-LE-NATIVE.md). Pod data layouts and branch pins remain separate. No SDK, backend, global registry or implicit download is added.

## Compact live setup

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmePodDevice } from 'health-codec/local/viatom';

const pod = createHealthApi({
  pod: viatomCheckmePodDevice(
    {
      heartRate: true,
      oxygenSaturation: true,
      temperature: true,
      ppg: true,
      profile: true,
    },
    {
      profile: 'checkme-pod-classic-v1',
      source,
      device: grantedDevice,
      expectedDeviceId: grantedDevice.id,
      expectedInfo: reviewedPodPins, // exact SN,Model,SoftwareVer,FileVer,SPCPVer,BranchCode strings
      responseCounter: 'preserve', // explicit request/response correlation policy
      sizeReplyBytes: 4,
    },
  ),
}).device('pod');
await pod.start({});

try {
  consume(await pod.getHeartRate());
  consume(await pod.getPpg());
  inspect(await pod.getProfile());
} finally {
  await pod.disconnect();
}
```

Available selected metrics are `heartRate`, `oxygenSaturation`, `temperature`, `ppg`, `events` and `profile`. Getters are familiar while payloads retain device-specific types. `.api.connection()` exposes the complete typed native client: `getInfo`, `read`, `readFile`, `readLog`, `syncTime`, `metadata`, `stats` and `close`. Unsupported ECG/EEG methods are absent from the selected type and rejected by the mapping validator.

Startup subscribes and reads INFO only. Each live getter/stream demand requests one native batch using command 20hex; profile reads do not poll. There is no timer, hidden prefetch/history, background drain or measurement-start/stop command. Live getters share an exclusive common cursor, so separate getter calls obtain separate batches. For all measurements from one response, use `.api.connection().read()` or the full native data in a generic reading's `raw`. Concurrent direct native operations retain the shared busy guard. Disconnect closes communication and reports `nativeAcquisitionStopped:false`.

## Native client and transport

`createViatomCheckmePod(nativeOptions)` returns the same reviewed control/transfer lifecycle plus a Pod `read()` and `readLog()`. One granted Web Bluetooth/Capacitor-compatible facade or an explicit `openLink(signal, fail)` is required; it must match `expectedDeviceId` and be unowned. `viatomCheckmePodGatt` points to the canonical classic GATT UUID configuration. The source's device ID is pinned to the selected ID; the host owns targeted-user/connection authorization.

All six INFO strings must match exactly: `SN`, `Model`, `SoftwareVer`, `FileVer`, `SPCPVer`, **`BranchCode`**. They are snapshotted before I/O; source/setup objects cannot later replace the pins. No device-name matching, numeric stringification or brand-based profile selection substitutes for them. Known INFO fields, original JSON and bytes stay available. A changed branch or version fails before live/file access. There is no promise that all Pod/WPS firmware shares this layout; choose pins only for a reviewed branch. The manufacturer's interface notes PI differences before 1.4.1; this code does not guess a parser from a version string.

Requests/replies, mandatory `responseCounter:"preserve" | "echo-request"`, four-byte LE size replies, fixed write fragmentation, status 0 success and explicit clock policy are described in the [classic native guide](VIATOM-CHECKME-LE-NATIVE.md). Both families now call `checkme/classic.ts`; they do not run a Checkme LE session pretending to be Pod. Replies omit command IDs, so preservation policy cannot establish a transaction identity the wire does not provide. There is no fallback, retry or speculative resynchronization.

`read()` returns `{kind:"checkme-pod-live",source,index,receivedTimeMs,data,raw}`. `raw` is the complete validated native response; its `family:"oxy"` describes the shared wire envelope, not the actual device profile. `receivedTimeMs` is final host receipt time and `index` is a local delivered-response index. `readLog(options?)` transfers known `oxi_T.dat`, receives END, and validates the exact17-byte layout before returning original bytes plus typed metadata. It does not generate per-record filenames or deduplicate records. Other safe explicit filenames can be retrieved as opaque bytes with `readFile`; no additional format is inferred.

## Live layout, units and clocks

`decodeViatomCheckmePodLive(bytes, {profile:"checkme-pod-param20-i16-v1"})` is a pure bounded decoder. It requires20 parameter bytes, a little-endian u16 sample count at 20, then exactly that many signed 16LE samples from 22. Short/odd/extra bytes or a declared-count mismatch fail; the SDK's count-repair fallback is not copied. Parameter-only responses with declared count 0 are valid. Maximum payload is 65,535 bytes, subject to the native framing input limits.

| Offset | Native type | Exposed data |
| ---: | --- | --- |
| 0 | u16 | `heartRate`, bpm, full source word |
| 2 | u16 | `oxygenSaturation`, %, full source word |
| 4 | u8 | `perfusionIndexRaw`; percent = byte/10 |
| 5 | u16 | `temperatureRaw`; °C = word/10 |
| 7 | u8 | Original sensor flags; bits 0–1 oxygen-probe state, bits 2–3 temperature-probe state, remaining high bits retained |
| 8 | u8 | Native battery/charging state |
| 9 | u8 | Native battery percentage, without clamping |
| 10 | u8 | Run-status code |
| 11–19 | bytes | Unused/reserved; preserved in the complete20-byte parameter block |
| 20 | u16 | Declared waveform sample count |
| 22 onward | i16 array | Original pulse waveform words and bytes |

Probe states/codes remain numeric, including unknown values. Documented oxygen states0/1/2 mean no cable/no finger/finger inserted; temperature states0/1 mean no cable/cable inserted. Battery states0/1/2/3 mean not charging/charging/full/low; run states0/1/2 mean idle/preparing/measuring. The parser retains raw codes and does not turn them into diagnoses, alarms or inferred measurement validity.

Live heart-rate/saturation getters use **`Uint16Array`**, preserve0/65535 and supply only the documented zero-invalid mask. They are not narrowed to the byte-sized ranges described by some SDK UI text. Temperature uses `Float64Array` in `degC`, retains `rawValues:Uint16Array`, reports native probe state and `validity:"not-specified"`. PI retains its original byte and percent; the manufacturer describes zero PI as invalid, without implying that other channels are invalid. No temperature or battery sentinel/range rule is invented.

`ppg` returns the pulse waveform as `Int16Array`, including−32768, plus original bytes, declared count, `unit:"native-count"`, documented rate 125 Hz and `clockBasis:"sample-index-within-response"`. There is no undocumented mV conversion, wavelength, gain, amplitude normalization or sentinel replacement. The 125 Hz label is a waveform rate, not a query rate or proof of inter-packet continuity. No native sample counter/timebase/loss model is established here; the adapter does not concatenate batches into a fabricated continuous clock. Host receipt times are separate from acquisition time. Use the raw responses and physical acceptance work to establish continuity for downstream timing-sensitive analyses.

`events` uses canonical event batches with the native run-status code and explicit host-receipt clock identity. The raw batch retains all sensor/battery/status fields. These are source status events, not clinical alerts.

## Stored list and compact native acquisition

```ts
import { viatomCheckmePodLogDevice } from 'health-codec/local/viatom';

const saved = createHealthApi({
  saved: viatomCheckmePodLogDevice(
    { heartRate: true, temperature: true, profile: true },
    {
      profile: 'checkme-pod-oxit17-v1',
      checksum: 'preserve',
      source,
      native: reviewedNativeOptionsWithoutSource,
    },
  ),
}).device('saved');
await saved.start({}); // INFO pins → oxi_T.dat → END → fenced native close → finite reader
try {
  for await (const reading of saved.stream('heartRate')) consume(reading);
  inspect(saved.api.connection().acquisition());
} finally {
  await saved.disconnect();
}
```

Alternatively, replace `native` with `open: signal => loadAuthorizedBytes(signal)`. They are mutually exclusive. `native.download` supplies transfer caps and an awaited chunk callback; setup's lifetime signal controls cancellation. The shared `checkme/acquire.ts` enforces identity, exact-size/END completion and clean/fenced close before common readiness. It retains copied metadata/control/close receipts, excluding a second full file byte history. `.api.connection().acquisition()` is `null` offline; `.bytes()` returns the original selected file. Each setup needs a fresh usable authorized native provider, not an already closed link.

`openViatomCheckmePodLog(bytes, options)` exposes `metadata()`, `bytes()`, finite sequential `readBlock(count?)` and repeatable `close()`. Rows are exactly 17 bytes, with no file header:

| Offset | Native type | Record field |
| ---: | --- | --- |
| 0 | u16 | Civil year |
| 2–6 | u8 fields | Month, day, hour, minute, second |
| 7 | u8 | Lead-type code |
| 8 | u8 | Saturation, % |
| 9 | u8 | Pulse rate, bpm |
| 10 | u8 | PI, percent = byte/10 |
| 11 | u16 | Temperature, °C = word/10 |
| 13–16 | bytes | Reserved bytes, retained |

This is different from Checkme LE's17-byte daily-check layout and 11-byte float-temperature layout. The same shared civil-calendar validator preserves all components with a Gregorian `valid` flag. It does not assign UTC/timezone or derive a record/patient identity. Exact record order and duplicates remain; the SDK's set-based deduplication is not adopted. `leadType` is a native code, not a generated filename or inferred ECG lead.

Stored getters are `heartRate`, `oxygenSaturation`, `temperature`, `events`, `profile`; no sampled PPG is present. Heart rate/saturation use `Uint8Array` with zero-invalid masks, temperature uses `Float64Array` with no undocumented invalid policy. Record indices and civil calendars accompany each metric. Events retain lead-type codes in the canonical event shape. These getters share one finite cursor; use raw rows for several measurements from the same batch.

Lists require `checksum:"preserve"` and report `integrity:"unverified"`. A validated framing CRC plus END acknowledgement does not establish a whole-file checksum. Default/hard caps are 4/64 MiB input, 1,000,000/8,000,000 rows, 256/4,096 rows per demand block. Exact row boundaries are required, with no tail truncation. Empty lists yield checked EOF; close releases the private file and makes reads fail closed. Snapshots isolate caller mutation.

Direct `readLog` now forwards `maxBytes` to the parser and accepts `maxRecords` through the shared `ViatomCheckmeLogDownloadOptions`; limits do not silently reset after transport completion. The same correction applies to Checkme LE. Raw `readFile` remains available for an explicitly selected unparsed format.

## Lifecycle, workers and backend isolation

The shared classic guide defines all native stage/download/close bounds and uncertain-file-state rules. Pod retains default 5s native exchanges, 2s close, 8 KiB reply payload cap, 4 MiB transfer allocation, 8,192 chunks and 120s download deadline; explicit hard caps remain unchanged. Only one native operation runs at a time. Callback backpressure precedes the next data request; no full raw chunk or decoded history is accumulated. A cancellation/pending/corrupt reply never receives a speculative END; `fileReadClosed` distinguishes confirmed END from uncertainty. Physical measurement stop is never claimed by close.

Register these same factories in the existing `health-codec-node/server` acquisition worker. Host registration owns device/provider/pins/user/source; HTTP/socket start data cannot replace them. Remote clients keep normal start/getters/streams and the canonical typed wire, including signed pulse samples, full u16 live vitals, byte-sized stored rates, raw fields and original bytes. No vendor/backend installation, extra Node export or cloud account is required. Native controls remain trusted host business logic, rather than arbitrary control RPC.

## Sources, evidence and remaining Checkme work

Manufacturer protocol facts are pinned to [CheckmePodBleResponse.kt](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/cmd/CheckmePodBleResponse.kt), blob `8c8d2bde0832196e015b0971ad0828071a549169`; [CheckmePodBleCmd.java](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/cmd/CheckmePodBleCmd.java), blob `4129ab8d4f8d19abc60615b72ebe84e0ecc66971`; and [CheckmePodBleInterface.kt](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/CheckmePodBleInterface.kt), blob `10fa9faf9bc55f61cec35862406b450a6851985a`. The [pinned SDK README](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#checkme-pod-bluetoothmodel_check_pod) provides125 Hz/units/workflow notes. Existing public SDK1.3.9 classes were inspected for field names only; no SDK/source is installed, executed or redistributed.

25 new cases cover exact payloads/statuses, signed/u16 extremes, strict lengths, finite/duplicate/raw date handling, all INFO/branch pins, demand-only native queries, shared ownership/GATT, compact native acquisition and transferred reader limits. Previous full Viatom total:313 focused checks. Strict browser/Node types, actual browser-worker/granted facade and authenticated acquisition-worker HTTP proofs cover live and native-file paths. Independent Python reconstruction compares65,536 parameter cases/all u16 vital words, all 65,536 signed wave words, all 256 sensor-flag values and 262,144 decoded stored rows across four block sizes. Shared Checkme LE file/wire/calendar reference proofs also pass after extraction. All device peers are synthetic; physical/current-firmware/platform acceptance remains priority 1, last.

| Remaining family | Reviewed public surface | Implementation still required |
| --- | --- | --- |
| Checkme Pro/Plus/Lite | [Nine selected Pro list readers and explicit device-user selection implemented](VIATOM-CHECKME-PRO.md) | Live control gaps/alternate ECG/sleep-point editions beyond [selected native file access](VIATOM-CHECKME-PRO-NATIVE.md); other firmware profiles |
| CheckADV/Checkme Monitor | [Selected A55A43 stream implemented](VIATOM-CHECKME-MONITOR.md), with explicit scale/startup and raw fields | Other lengths/types/identity/checksum/startup/clock/continuity/firmware profiles |
| Additional Pod/WPS firmware | Shared brand/SDK route, PI/version differences | Reviewed exact branch/format/clock/counter contracts and physical acceptance |

The [Pro example](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/CheckmeActivity.kt) and [Monitor example](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/CheckmeMonitorActivity.kt) were reviewed as SDK surfaces, not treated as sufficient wire specifications. Pro now has separate [nine-list byte-level readers](VIATOM-CHECKME-PRO.md); native Pro file/control access is now [implemented separately](VIATOM-CHECKME-PRO-NATIVE.md); live controls/alternate recording editions remain implementation work. The selected Monitor profile has separate inspected byte-level evidence in its guide. Other profiles are not claimed or labeled approval-gated skeletons. Wellue/Viatom stays active in priority 2; the vendor and priority are not marked complete.

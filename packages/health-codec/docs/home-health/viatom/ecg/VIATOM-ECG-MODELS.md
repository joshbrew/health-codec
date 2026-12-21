# Selected Wellue / Viatom ECG and monitor models

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Model coverage](#model-coverage)
- [Compact setup](#compact-setup)
- [Expected setup and native I/O](#expected-setup-and-native-io)
- [Common outputs and raw provenance](#common-outputs-and-raw-provenance)
- [Bounds, workers and sharing](#bounds-workers-and-sharing)
- [Evidence and current limits](#evidence-and-current-limits)

</details>
<!-- end guide navigation -->

Public import: `health-codec/local/viatom/ecg-models`. The same exports are available from `health-codec/local/viatom`. No runtime dependency, SDK, automatic scan, cloud service or native backend is loaded on import.

This is a selected **readonly demand** binding to the existing ECG engine. Choose a model and independently reviewed INFO identity; the binding supplies its family, GATT route, native methods and common data projection. Physical acceptance is still priority 1. Wellue group 13 remains in progress for the remaining ECG/monitor model and extra-data audit; selected Pulsebit/HHM4 native files are implemented separately.

[ER1 axis data and six additional model policies](VIATOM-ECG-AXIS.md) expand this table to 23 selections. ER1 common `accelerometer:true` uses native 09 flat signed words with unknown XYZ order/calibration/source cadence; other families do not expose that getter.

## Model coverage

| Exact `model` | SDK selector | Protocol family | Common metrics |
| --- | --- | --- | --- |
| ER1 | 7 | er1 | ECG, heart rate, activity, accelerometer, profile |
| VBeat | 16 | er1 | same |
| HHM1 | 73 | er1 | same |
| ER1S | 127 | er1 | same |
| ER1-S | 145 | er1 | same |
| ER1-H | 146 | er1 | same |
| ER1-W | 147 | er1 | same |
| ER1-L | 148 | er1 | same |
| ER2 | 33 | er2 | ECG, heart rate, activity, profile |
| DuoEK | 8 | er2 | same |
| HHM2 | 74 | er2 | same |
| HHM3 | 75 | er2 | same |
| LP ER2 | 77 | er2 | same |
| ER2-S | 149 | er2 | same |
| ER3 | 95 | er3 | ECG, heart rate, activity, oxygen saturation, temperature, respiration, profile |
| Lepod | 96 | lepod | same |
| Lepod Pro | 151 | lepod | same |
| LEPU ER1 | 184 | er1 | ECG, heart rate, activity, accelerometer, profile |
| CMTouch | 165 | er2 | ECG, heart rate, activity, profile |
| LEPU-ER2 | 168 | er2 | same |
| EZY-HB-01 | 229 | er2 | same |
| M12 | 152 | er3 | ECG, heart rate, activity, oxygen saturation, temperature, respiration, profile |
| M5 | 176 | er3 | same |

`viatomEcgModelProfiles` is the immutable selector/family/GATT table. ER1S and ER1-S are distinct SDK selectors. An SDK selector is caller-declared product metadata; it is **not** a model identifier decoded from INFO. Do not derive a model from the serial, advertised name or INFO reserved bytes. Pulsebit (9) and HHM4 (76) map to a separate dispatcher and are deliberately absent from this demand table. Their [stored-file readers](VIATOM-PULSEBIT-FILES.md) and [native acquisition](VIATOM-PULSEBIT-NATIVE.md) are implemented separately. Other registry labels or firmware editions are not automatically admitted.

## Compact setup

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomEcgModelDevice } from 'health-codec/local/viatom/ecg-models';

// device is an already granted browser/Capacitor-compatible DeviceHandle.
// reviewed contains an independently known serial, eight-byte branch and
// displayed firmware tuple for this device and selected protocol edition.
const board = createHealthApi({
  board: viatomEcgModelDevice(
    { ecg: true, heartRate: true, profile: true },
    {
      profile: 'ecg-models-sdk139-readonly',
      model: 'DuoEK',
      device,
      expectedDeviceId: device.id,
      expectedSerial: reviewed.serial,
      expectedBranch: reviewed.branch,
      expectedFirmware: reviewed.firmware,
      source: {
        transport: 'ble',
        targetUserId: userId,
        connectionId: connectionId,
        deviceId: device.id,
      },
    },
  ),
}).device('board');
await board.start({}); // subscribe + pinned E1 INFO only
const reading = await board.getEcg(); // one demand poll
const heartRate = await board.getHeartRate(); // next demand poll
const profile = await board.getProfile(); // cached metadata, no poll
await board.disconnect();
```

For a Node/worker or another authorized host transport, replace `device` with exactly one `openLink(signal, fail)` returning the canonical `CommandGattLink`. Both must identify the same `expectedDeviceId`. The host owns Bluetooth/serial permissions and any driver installation. An injected byte link must implement the selected A5 protocol; arbitrary serial devices are not made compatible by selecting a model.

Common handles retain the model literal and its ID in hints: a DuoEK profile has `model:'DuoEK'`, `sdkModelId:8` and `family:'er2'`; Lepod Pro has `151` and `lepod`. Only selected common getters are exposed in TypeScript. Selecting an unsupported metric is an error when building the definition. Generic runtime callers receive the coordinator's usual `unsupported` result for an absent metric.

## Expected setup and native I/O

`ViatomEcgModelOptions<Model>` requires the profile, exact model, source, selected device ID and serial/branch/firmware pins. Serial is 1–18 printable ASCII bytes; branch is exactly eight printable ASCII bytes; firmware is four integers 0–255 in displayed tuple order. Pins, source and nested decode policy are copied before use. Every E1 INFO refresh repeats the identity check. A mismatch fails with `ViatomError('ownership')` before exposing new metadata or live/file data.

For ER1/ER2, `calibration` defaults to `native-counts`. Explicit `documented-0.002467` or `sdk-analog-ratio` retains the differing scale provenance. For ER3/Lepod use the existing `decode` policy instead: compressed waveform preservation is the default; explicit `delta8-mask16-v1` decoding, gain and Lepod compression-nibble pin are required to decode selected compressed editions. See [monitor payloads](../monitors/VIATOM-MONITOR-CODECS.md).

Get native tools through `board.api.connection()`, or use `createViatomEcgModel(options)` directly and await `.ready`.

| Native method/property | Expected output and behavior |
| --- | --- |
| `ready` | INFO-only setup promise; no time sync or measurement start |
| `metadata()` | `ViatomEcgModelMetadata<Model>`: literal profile/model/SDK ID/family, pinned native INFO, raw INFO frame, calibration/decode policy, rate provenance and selected device ID |
| `getAxis()` | ER1 only:readonly09/empty typed flat signed axis words, original header/rate/count and host-receipt reading; no XYZ/calibration assumption |
| `read()` | `ViatomEcgReading<Family>`: native parameters/wave, full A5 frame/status/counter, source, monotonically increasing demand index and final host receipt clock |
| `getInfo()` | `ViatomEcgInfo<Family>` including serial, firmware/hardware/branch bytes, native calendar/reserved/trailing fields and original bytes; repeats all pins |
| `getConfig()` | Full readonly native frame; ER1/ER2 command 00, modern ER3/Lepod command 09. Configuration payload remains raw |
| `listFiles()` | ER1/ER2 only: F1 count/16-byte slots, parsed names, source/family and raw frame. Does not download files |
| `getMode()` | ER3/Lepod only: readonly 00 numeric mode and raw frame. Unknown numeric modes survive. Modern SDK listing is a no-op and is not exposed |
| `readFile(name, options)` | Bounded F2/F3/F4 transfer: full **opaque** native bytes, declared size, chunk count, start/END frames and `complete:true` only after acknowledged END |
| `stats()` | Native frames and completed demand poll count |
| `closed`, `close()` | Shared exclusive lifetime; idempotent close receipt with forced/link/file-close status. `nativeAcquisitionStopped:false`: closing the link does not stop a watch measurement |

ER1 polling is command 03/body 7D; ER2/Lepod is command 03/empty; ER3 is command 06/empty. ER2 starts request counter 1 and uses its established zero-counter F2–F4 policy. Other families use the existing engine's selected request counters. These are demand sessions, not unsolicited stream decoders.

All models use the reviewed 14839AC4-7D7E-415C-9A42-167340CF2339 service, 8B00ACE7-EB0B-49B0-BBE9-9AEE0A26E1A3 write and 0734594A-A8E7-4B1A-A6B1-CD5243059A57 notify characteristics. Shared `command-gatt`, request/file sessions and ownership guard serve browser, Capacitor facade and host links. No model-name scan or alternate service fallback runs.

## Common outputs and raw provenance

Common results use the standard `{status:'ok', data:{ecg:...}, raw:...}` shape. `raw` retains the complete native reading; profile reads retain the concrete native metadata. Each selected metric call advances the same exclusive demand cursor. Use the returned native reading to inspect all parameters from one poll; separate `getEcg()` and `getHeartRate()` calls are separate acquisitions. Activity preserves the native reading/status, rather than inventing motion units.

- ER1/ER2 ECG: signed `Int16Array` counts, `Uint8Array` invalid mask, `sampleRateHz:125`, optional `Float64Array` millivolts and explicit scale provenance. Source `0x7fff` remains in the counts and has its invalid bit set; no zero filling/filtering runs.
- ER3/Lepod ECG: raw compressed bytes and full native header/parameters by default; selected decoded editions expose typed multi-channel arrays and predictor/scale metadata. Native rate codes and documented nominal 250 Hz remain distinct from a negotiated/measured rate.
- Heart rate: `Uint16Array`, source 0/65535 invalid mask, `bpm`, host receipt clock basis.
- Modern monitor oxygen: `Uint8Array`, `%` and source sensor status. Temperature: `Float64Array` Celsius plus original `Uint16Array` words and presence flag. Respiration: `Uint16Array`, breaths/min. These preserve native values without clinical validity inference.
- ER1 axis fields use native flat signed words, unknown source cadence/order and the shared data-poll index. Native clocks, flags, status bytes, reserved fields and original frames remain available. Host receipt time is never described as sensor acquisition time, recording UTC, a continuous sample clock or evidence of packet-loss rate.

Stored bytes are not automatically sent to an ER1/ER2 or monitor recording decoder solely because of the model label. The separately documented [ECG recording](VIATOM-ECG-RECORDINGS.md) and [log](VIATOM-ECG-LOGS.md) readers require their own explicit body/version/integrity policies. Other bodies stay opaque.

## Bounds, workers and sharing

Native commands default to 5 seconds (maximum 300 seconds), close to 2 seconds (maximum 30 seconds), payloads to 8192 bytes (maximum 65535), and write pauses to zero (maximum 1000 ms between chunks of at most 20 bytes). Native file limits default to 4 MiB, 8192 chunks and 120 seconds; hard limits are 64 MiB, 65536 chunks and 3600 seconds. `onChunk` is awaited for backpressure and cannot mutate the eventual downloaded file. Abort, busy admission, deadlines, counter/status/CRC failures, END failure and late providers use the existing engine's cleanup and honest forced-close receipts. No background polling/timers are introduced by this binding.

Use the optional `health-codec-node/server` acquisition worker and authenticated HTTP/socket surface to share selected common getters. Supply the same definition in the worker's `createDevices()`, set owner/device allowlists, and use `connectHealthServer`. Typed arrays, raw frames, model metadata and `source.targetUserId` survive RPC. Server/backend installation remains opt-in; the browser model entry does not import Node. User access rules and assigning a recording to a person remain the host application's responsibility.

## Evidence and current limits

Pinned manufacturer source: [LepuDemo](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c), SDK 1.3.9 archive SHA-256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. Readonly static inspection traced `Bluetooth` constants and `doa.doac` selectors to `doab.docd` (ER1), `doab.docf` (ER2), `doab.doch` (ER3), `doab.doef` (Lepod); public helper INFO dispatch agrees for the selected variants. Pulsebit/HHM4 selects `doab.doga`. Class hashes and coverage evidence are in [viatom-coverage.json](../../../../evidence/coverage/viatom-coverage.json), `sourcePins.ecgModels`. No SDK code, binary, credentials or private key material is bundled or executed.

Focused checks cover all 23 selectors, exact GATT selection, raw signed counts, four protocol families, metadata/getter hints, INFO refresh, native files/END, mutation isolation, shared ownership and cancellation. A six-source authenticated acquisition-worker HTTP check verifies typed arrays/model metadata/target ownership. These checks do not constitute physical firmware acceptance.

Still open: the remaining relevant ECG/monitor label and extra-data-method audit (Pulsebit/HHM4 selected native files are implemented separately); unimplemented native controls, config interpretation or extra SDK data methods; other ER/monitor labels/firmware/auth/transport/recording editions. The table now includes23 selected models, including the six additional labels documented in the axis guide. It does not mark all of group 13, Wellue, or priority 2 complete.

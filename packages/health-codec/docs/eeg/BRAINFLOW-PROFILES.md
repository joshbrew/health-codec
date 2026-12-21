# BrainFlow model profiles: EEG, EMG, ECG and biofeedback

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

**Driver setup** · [BrainBit](../../src/integrations/brainbit/README.md) · [Callibri EEG / EMG / ECG](../../src/integrations/callibri/README.md) · [g.tec Unicorn](../../src/integrations/unicorn/README.md)

**External resources** · [BrainFlow boards](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html)

<details>
<summary>On this page</summary>

- [Minimal device workflow](#minimal-device-workflow)
- [Implemented model matrix](#implemented-model-matrix)
- [Descriptor validation and expected output](#descriptor-validation-and-expected-output)
- [Native playback, processing and networking](#native-playback-processing-and-networking)
- [Validation](#validation)

</details>
<!-- end guide navigation -->

The registry now has 42 native model profiles. [IronBCI32, NeuroPawn Knight/IMU](SERIAL-EEG-PROFILES.md) and [BioListener8](../biofeedback/BIOLISTENER.md) add four models with [actual5.23 metadata/playback and reverse-TCP simulator evidence](../../evidence/coverage/eeg-expansion-coverage.json). Field-position motion keeps unknown units, ignored gain is rejected, and a local listener bind cannot claim a device selector. [OYMotion gForce](../motion/OYMOTION.md), [Enophone](ENOPHONE.md) and [six Synchroni models](SYNCHRONI.md) add nine bindings with a separate [SDK5.23 audit](../../evidence/coverage/extended-medical-coverage.json), including explicit selection policies and native-helper omissions. [Galea](GALEA.md), [ANT Neuro](ANT-NEURO.md) and [PiEEG](PIEEG.md) retain their [SDK5.23 audit](../../evidence/coverage/medical-profiles-coverage.json). `getEog` exposes electrical eye-movement data; native transforms, controls and platform gates remain source-specific.

[Muse S Athena](MUSE-ATHENA.md) is profile13: EEG/motion/raw optical data, SDK 5.22+, MAC or native name/serial selection. Every profile now exposes the canonical `identityFields` array; empty means explicit discovery is required.

[Shimmer3](../biofeedback/SHIMMER.md) is profile12, requiring SDK 5.23 and an explicit OS-paired serial port. The original 11 metadata audits remain pinned to 5.19; the new profile has its own5.23 audit. SDK 5.22+ integer session-rate readback is kept beside the original static descriptor.

Public import: `health-codec-node/profiles`. These device-specific setups use the existing independent BoardController ABI in an isolated native process, including its deadlines, watchdog, leases, bounded rings, binary gateway and cleanup. They do not import the BrainFlow JavaScript wrapper at runtime. The installed official SDK is used only by metadata/playback tests.

## Minimal device workflow

```js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const sensor = createHealthApi({
  sensor: brainFlowProfileDevice('emotibit', {
    metrics: ['ppg', 'eda', 'temperature'],
  }),
}).device('sensor');
await sensor.start({
  libraryPath,
  source,
  params: { serial_number: selectedSerial },
});

try {
  const result = await sensor.getPpg();
  if (result.status === 'ok') consume(result.data.ppg, result.raw);
} finally {
  await sensor.disconnect();
}
```

`libraryPath` is the absolute installed BoardController library. `source` contains your authorized `targetUserId`, `connectionId`, `deviceId` and `transport`; it is host routing context, not a native serial-number attestation. The model owns the board ID and selected presets; setup cannot override them. `metrics` controls which descriptors/buffers are exposed and which native rings are read. A native board driver may still acquire other hardware streams internally.

The factory provides familiar `start`/`setup`, named getters, streams, disconnect, `.api.connection()` native reads/markers, `.api.profile()` validated bindings, `.api.stats()` demand-driven pull counters and `.api.lastCloseResult` graceful/forced cleanup evidence. Typed `describe` and `insertMarker` commands work with the existing authenticated HTTP/socket server; hosts explicitly allow remote commands. No native discovery, acquisition, polling, server or worker starts at import/factory construction.

## Implemented model matrix

The profiles below have descriptor-based acquisition bindings, not independent reimplementations of hardware protocols. The original 11 profiles/17 presets were queried from the actual **BrainFlow 5.19.0** library without preparing or discovering hardware. [Shimmer3](../../evidence/coverage/shimmer-coverage.json) and [Muse S Athena](../../evidence/coverage/muse-athena-coverage.json) have separate 5.23 native metadata/playback audits. The [machine audit](../../evidence/coverage/brainflow-profiles-coverage.json) links every versioned inventory.

| Profile ID | Native board | Common readings / native presets | Exact access and remaining validation |
| --- | --- | --- | --- |
| `neurosity-crown` | 23 / Crown OSC | EEG, preset 0; audited 8 channels at 256 Hz | Native OSC/network path; selected serial; vendor device OSC/network configuration needed. SDK/Bluetooth is a separate [Neurosity route](NEUROSITY.md). |
| `neurosity-notion-1` | 13 / NotionOSC1 | EEG, preset 0; 8 channels at 250 Hz | Native OSC/network; serial selection; original channel ordering comes from descriptor. |
| `neurosity-notion-2` | 14 / NotionOSC2 | EEG, preset 0; 8 channels at 250 Hz | Same transport class; channel order differs from Notion 1 and is not relabeled. |
| `emotibit` | 47 | Motion preset 0 at 25 Hz; three PPG rows preset 1 at 25 Hz; EDA/temperature preset 2 at 15 Hz | Native Wi-Fi/UDP discovery/acquisition; serial selection. Optional `ip_address` is the network broadcast address per driver docs, not assumed to be a direct REST server. |
| `brainbit` | 7 | EEG preset 0; 4 channels at 250 Hz | Native Sensor SDK driver; selected serial. Resistance/battery and every other row remain in raw; mode changes/configuration are not added. |
| `callibri-eeg` | 9 | EEG preset 0; 1 channel at 250 Hz | Native driver signal mode. No identity selector is verified here; explicit `allowDiscovery:true` required. |
| `callibri-emg` | 10 | EMG preset 0; 1 channel at 1000 Hz | Choose EMG model deliberately; not simultaneous EEG/ECG. |
| `callibri-ecg` | 11 | ECG preset 0; 1 channel at 125 Hz | Choose ECG model deliberately; no diagnosis or derived cardiac features. |
| `unicorn` | 8 | EEG/accelerometer/gyroscope preset 0; 250 Hz | Native vendor runtime and supplied dongle/paired headset; selected serial. Vendor driver/OS prerequisites remain required. |
| `mentalab-explore-4` | 44 | EEG preset 0; motion preset 1; temperature preset 2 | Native Bluetooth Classic paired-device driver. MAC selection; Linux Bluetooth build prerequisites. |
| `mentalab-explore-8` | 45 | Same metric families with 8 EEG channels | Exact device model and paired MAC; native descriptors supply each preset's actual rate. |
| `shimmer3` | 68 | ExG/EDA/temperature and motion, preset0 | SDK 5.23+, explicit OS-paired SPP port; excludes3R and loses some original wire fields. [Data limits](../biofeedback/SHIMMER.md). |
| `muse-s-athena` | 67 | EEG0 at 256 Hz; motion1 at 52 Hz; native optics2 at 64 Hz | SDK 5.22+, native MAC/name selection; sixteen canonical optical rows are not hemoglobin or synthetic PPG. [Data limits](MUSE-ATHENA.md). |
| `galea` | 3 | EEG/EMG/EOG0 at 250 Hz; optical/EDA/temperature/motion1 at 50 Hz | SDK5.23 audit; selected UDP endpoint, native default-setting writes and distinct EDA units. [Data limits](GALEA.md). |
| `ant-neuro-ee-*` (14 exact models) | 24–36, 51 | Model-specific EEG/EMG0,512–16000 Hz | SDK5.23 audit; serial/model matching and proprietary eego runtime. [Complete model matrix](ANT-NEURO.md). |
| `pieeg` | 56 | Eight SDK-transformed EEG rows at 250 Hz | SDK5.23 audit; required SPI path, periphery/GPIO build, original signed ADC unavailable. [Data limits](PIEEG.md). |
| `oymotion-gforce-pro` | 16 | Eight EMG ADC-container rows at 500 Hz nominal | Windows vendor helper; explicit first-device discovery only, no voltage/motion inference. [Data limits](../motion/OYMOTION.md). |
| `oymotion-gforce-dual` | 19 | Two EMG ADC-container rows at 500 Hz nominal | Audited helper emits only 2 samples/reads8 of 32 transaction bytes; not lossless raw acquisition. [Data limits](../motion/OYMOTION.md). |
| `enophone` | 37 | Four SDK-scaled EEG rows at 250 Hz nominal | Paired Bluetooth Classic, explicit address; fragmented native read behavior unvalidated. [Data limits](ENOPHONE.md). |
| `synchroni-trio` | 58 | Two EEG /one ECG row at 250 Hz | Exact vendor Bluetooth ID; native queue pairing is not verified synchronized capture. [Data limits](SYNCHRONI.md). |
| `synchroni-octo` | 59 | Seven EEG /one ECG row at 250 Hz | Same explicit native selection/clock limits. [Data limits](SYNCHRONI.md). |
| `synchroni-ob5000max` | 60 | Eight EEG rows at 250 Hz | Channel count alone cannot attest model identity. [Data limits](SYNCHRONI.md). |
| `synchroni-neo` | 61 | Eight EEG rows at 250 Hz | Distinct model binding, no invented ECG or motion streams. [Data limits](SYNCHRONI.md). |
| `synchroni-uno` | 62 | One EEG row at 250 Hz | Explicit vendor Bluetooth identifier. [Data limits](SYNCHRONI.md). |
| `synchroni-ob3000` | 63 | Twenty-three EEG /one ECG row at 500 Hz | Native EEG/ECG timing and omitted loss/ADC fields remain explicit. [Data limits](SYNCHRONI.md). |

Callibri driver documentation exposes discovery and optional electrode input selection through `other_info`; this profile does not pretend an arbitrary serial field proves a selected Callibri. For other models, give the verified `serial_number`/`mac_address`, or explicitly set `allowDiscovery:true` if you intend the driver's discovery behavior. Use separate source/host bindings per person/device. [Official supported-board reference](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html).

BrainBit/Callibri depend on platform/vendor Sensor SDK support; the audited documentation lists Windows and macOS. Unicorn uses its supplied dongle and vendor runtime; a generic browser BLE connection is not substituted. Explore 4/8 use paired native Bluetooth Classic; Explore+, BLE dongle variants, ANT Neuro, PiEEG, newer BrainFlow boards and other variants are **not** silently included by these IDs. They remain separate access/driver audits. Native BrainFlow device configuration commands, resistance-mode switching and vendor debug logs are not implemented by this profile wrapper; the existing acquisition ABI exposes reads, descriptions, software markers and shutdown. No device settings are changed beyond the selected driver's normal prepare/start workflow.

## Descriptor validation and expected output

At setup, `bindBrainFlowProfile` checks actual model/master-board identity, selected preset, row count, native timestamp row, rate, channel keys and semantic descriptor fields such as `eeg_channels`, `emg_channels`, `ppg_channels` and `eda_channels`. It resolves rows from that descriptor rather than relying on a fixed table. Missing/wrong descriptors fail common readiness and release the native process. That check occurs after the native driver's startup handshake; no incorrect batch is delivered to the consumer.

`BrainFlowBoardDescription` also supplies concrete type hints for native electrical/optical/motion/temperature/resistance row lists, battery/package/marker/timestamp rows and electrode names. Unknown future descriptor fields remain `unknown`; they do not erase those known hints.

Each successful common result contains the source-specific `BrainFlowBatch` projection under `data.eeg`, `data.emg`, `data.ecg`, `data.ppg`, etc. All native rows remain under `raw`:

```text
BrainFlowBatch
  source             authorized host routing context
  streamId           brainflow:0 | brainflow:1 | brainflow:2
  sequence           native bridge batch sequence
  sampleRateHz       descriptor rate for this preset
  clockId            original native session/preset clock domain
  timestamps         Float64Array, original native seconds
  channels[]         {key:'row:N', label, unit, values:Float64Array}
  native             {bufferedSamples,capacitySamples,atCapacity,droppedSamples:null}
```

Projections share the exact arrays/timestamps with raw; they do not rescale, copy, normalize or overwrite clocks. Unspecified units stay `unknown`. Use setup's explicit native `channels` annotations only when you have verified the model/firmware scale; electrical microvolts, PPG counts, impedance and motion units cannot be inferred just from a row number. Firmware-defined auxiliary, marker, package counter, battery, resistance and other rows remain accessible in raw and the full native descriptor. A descriptor field existing does not prove a currently active sensor/mode is producing valid data.

Getters consume a native preset's ring. Two successive getters for metrics sharing that preset return different batches. Group selected metrics from one raw batch to obtain views of that same native matrix; this does not prove hardware synchronization within it (see the Synchroni timing limitations):

```js
import { groupBrainFlowProfileBatch } from 'health-codec-node/profiles';

const result = await sensor.getEda();
if (result.status === 'ok') {
  const { data, raw } = groupBrainFlowProfileBatch(
    result.raw,
    sensor.api.profile(),
  );
  consumeSlowChannels(data.eda, data.temperature, raw);
}
```

Only metrics present in that preset are returned. EmotiBit PPG is absent from its EDA/temperature group; no upsampling, timestamp matching or interpolation is invented. A consumer that needs several presets should schedule explicit bounded reads of those presets and retain their clocks. No hidden polling or cross-preset history queue is added by the coordinator.

## Native playback, processing and networking

For development without hardware, set `playback:true` and give the native TSV files in `params.file`, `file_aux` and `file_anc` corresponding to **every selected preset**. The factory chooses PLAYBACK_FILE_BOARD (-3) with the actual model as `master_board`. This is explicit synthetic/recorded file playback, never mislabeled as a live physical device. Original or regenerated native playback timestamps follow BrainFlow's defaults; do not mistake them for proof of the recording's acquisition clock.

Signal processing remains in the existing isolated/native or dedicated DSP workers, with bounded messages and owned buffers. See [BRIDGES.md](../api/BRIDGES.md) for explicit dense conversion/timing checks and [SERVER.md](../api/SERVER.md) for worker-hosted HTTP and sockets. No native FFI or discovery runs on the browser UI thread. A browser cannot open LSL/BrainFlow native transports itself; use the existing gateway. Native drivers manage acquisition threads; the main coordinator only pulls on demand with empty-read backoff. A normal getter/stream return leaves acquisition alive until disconnect or native lease expiry. Quotas/capacity indicators do not provide an exact overwritten-sample count: `droppedSamples` stays null.

LSL remains a separate source route. Choose exact UID/source ID and inspect each stream's XML/channel order/rate/format; preserve correction evidence independently of original timestamps. Do not infer an LSL stream from a Bluetooth brand name or enable OSC/LSL settings automatically. Discovery should be restricted to the authorized local environment; no firewall disabling is performed by these helpers.

## Validation

The original eight focused tests cover the original11 audited model descriptors, selection/ownership, source-specific getters, per-preset grouping, playback parameters, missing/wrong metadata, raw array identity and cleanup. Later model guides link their separate versioned checks. OYMotion/Enophone/Synchroni add14 unit checks and 9 actual SDK5.23 playback checks. The complete selected native-profile cohort has 60 unit checks and 32 actual synthetic native checks passing without skips. Public declarations distinguish model/metric/selector combinations, preserve Float64 rows and reject unavailable signals, ignored selectors and board overrides.

These are metadata and synthetic playback checks. No physical model, vendor dongle, live network broadcast, Bluetooth device, paid SDK entitlement, continuous throughput or non-Windows acquisition has been validated. Runtime descriptor binding supports compatible libraries but does not promise every newer BrainFlow release/driver. [Machine audit and exact rates/rows](../../evidence/coverage/brainflow-profiles-coverage.json).

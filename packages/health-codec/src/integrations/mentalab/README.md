# Mentalab Explore

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../MENTALAB.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Explore direct BLE/USB, raw files, LSL and BrainFlow**

Independent 29-ID packet/control baseline, native liblsl and worker proofs. Actual model/current firmware/radio acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

<details>
<summary>Show all 6 factory imports</summary>

~~~js
import { brainFlowProfileDevice } from "health-codec-node/profiles"
import { mentalabLslDevice } from "health-codec/local/mentalab"
import { mentalabDevice } from "health-codec-node/mentalab"
import { mentalabWireDevice } from "health-codec/local/mentalab/wire"
import { mentalabRecordingDevice } from "health-codec/local/mentalab/wire"
import { mentalabNativeDevice } from "health-codec/local/mentalab/wire"
~~~

</details>

<!-- end overview -->

Integration ID: `mentalab`. [Full guide](../../../MENTALAB.md). [Machine-readable routes](integration.json).

Owned explorepy profile: [types](types.ts), [metadata](metadata.ts), [common factory](device.ts). Public `health-codec/local/mentalab` and optional `health-codec-node/mentalab`. Exact ExG,motion and canonical string-marker contracts use shared LSL XML/ownership/batch and pull mechanisms. Native tools use only `.api`.

Existing BrainFlow4/8 model metadata remains in the [Node integration folder](../../../../health-codec-node/src/integrations/mentalab/README.md) through `health-codec-node/profiles`;see [BrainFlow profiles](../../../BRAINFLOW-PROFILES.md). The two acquisition routes do not imply blanket model/physical acceptance.

Imports are inert. No vendor SDK/runtime/code or device recordings are bundled. Physical/current publisher/firmware/platform acceptance and remaining verified-contract gates remain separate.

[Independent packet/file/host-feed guide](../../../MENTALAB-WIRE.md): `health-codec/local/mentalab/wire` owns [types](wire/types.ts), [decoder](wire/codec.ts), [passive client](wire/client.ts), [recording cursor](wire/recording.ts) and [common handles](wire/device.ts). The selected direct Mentalab baseline is complete 3/3 with all 29 pinned public packet IDs, owned BLE/USB acquisition/control receipts and the [final audit](../../../mentalab-native-audit.json). Source clocks/raw samples stay distinct from LSL publisher clocks and rounded values. Exact reduced-channel/time/marker/memory-transfer contracts and physical acceptance remain explicit limits in the native guide.

[Native BLE/USB/control guide](../../../MENTALAB-NATIVE.md) covers [native types](wire/native-types.ts), [configuration](wire/native-config.ts), [transport bindings](wire/native-port.ts), [live owner](wire/native.ts), [common factory](wire/native-device.ts) and [command encoder](wire/commands.ts). Literal grants expose only their native methods; the existing byte owner fences writes before releasing transport ownership.

<!-- generated driver guide -->

## Mentalab Explore: raw packets, BrainFlow and LSL

<img src="../../../assets/icons/mentalab.svg" width="28" height="28" alt="Mentalab Explore">

[Independent raw packet/recording/host-feed API](../../../MENTALAB-WIRE.md) is implemented for the pinned 29-ID packet grammar, with exact ADC/status/metadata/motion/environment/calibration/events and device ticks. The selected Mentalab direct baseline is complete 3/3: [owned BLE/USB acquisition and explicit control receipts](../../../MENTALAB-NATIVE.md) reuse the raw decoder and common/native API, and the [final audit](../../../mentalab-native-audit.json) records exact scope and remaining contracts. No SDK/backend is bundled. Physical acceptance remains priority 1, last. The rest of this guide describes the existing LSL acquisition route.

The checked publisher profile adds typed ExG, orientation and marker handles to the existing isolated LSL backend. Existing BrainFlow Explore4/8 profiles remain available through `health-codec-node/profiles`; they are separate acquisition routes. The new route checks the publisher schema, rather than assuming a marketing model, electrode montage, radio transport or hardware identity.

Public imports: `health-codec/local/mentalab` for browser/host gateways and `health-codec-node/mentalab` for an explicitly installed Node/liblsl host. All source-specific implementation lives in `src/integrations/mentalab/`. [Coverage and evidence](../../../mentalab-coverage.json), [route manifest](../../../src/integrations/mentalab/integration.json), [shared LSL setup](../../../BRIDGES.md).

## Quick start

Enable the publisher's LSL workflow in your separately installed explorepy application. Obtain the exact outlet UID using the existing `resolveLslStreams({ libraryPath })` discovery function from `health-codec-node`. Discovery and device setup are explicit operations; registration/imports do not load liblsl, install Python or connect to a headset.

```js
import { createHealthApi } from 'health-codec/api';
import { mentalabDevice } from 'health-codec-node/mentalab';

const board = createHealthApi({
  board: mentalabDevice(
    {
      kind: 'exg',
      uid: observedUid,
      deviceName: 'Explore_1234',
      sampleRateHz: 250,
      channelNames: ['C3', 'C4'],
      eeg: [0, 1],
    },
    {
      libraryPath: '/explicit/path/to/liblsl',
      source: {
        targetUserId: 'owner',
        connectionId: 'session',
        deviceId: 'selected-headset',
        transport: 'lsl',
      },
    },
  ),
}).device('board');
await board.start({});
const result = await board.getEeg();
if (result.status === 'ok') {
  consume(result.data.eeg.channels); // typed Float32Array values, native uV
  inspect(result.raw.batch, result.raw.mentalab); // every row, exact XML and timing provenance
}
await board.disconnect();
```

`channelNames` lists **every active channel in the order actually announced**, after explorepy applies its reversed ADC mask. `eeg`, `emg`, `ecg` and `eog` assign zero-based active row indices to the common getter names. At least one assignment is required. Names may repeat; selection remains positional. Assignments within one metric cannot duplicate a row. Assignments across metrics may overlap if your application intentionally interprets the same row in multiple ways. Metadata's `ExG` type cannot establish physiological meaning. Active channels, nominal rate and all names/units/types must match the explicit configuration.

Only configured getters appear in TypeScript and capabilities. No `getHeartRate()` is inferred from ECG or ExG, and no battery, impedance, contact quality, raw ADC/status packets, recording logs or publisher configuration APIs are invented.

## Outlet contracts

Profile `mentalab-explorepy-e0263d7` is pinned to vendor explorepy commit [`e0263d7af468c85e9661d337a82b03a2a1646835`](https://github.com/Mentalab-hub/explorepy/tree/e0263d7af468c85e9661d337a82b03a2a1646835), specifically `LslServer` in [tools.py](https://github.com/Mentalab-hub/explorepy/blob/e0263d7af468c85e9661d337a82b03a2a1646835/src/explorepy/tools.py) and conversion/marker contracts in [packet.py](https://github.com/Mentalab-hub/explorepy/blob/e0263d7af468c85e9661d337a82b03a2a1646835/src/explorepy/packet.py). No vendor code, recordings, SDK or runtime assets are redistributed.

| Configuration | Exact name / source_id suffix | Type / format / rate | Output |
| --- | --- | --- | --- |
| `kind:'exg'` | `_ExG` / `_ExG` | `ExG` / float32 / configured positive Hz | Assigned EEG/EMG/ECG/EOG, native `uV` |
| `kind:'orientation',channelCount:9` | `_ORN` / `_ORN` | `ORN` / float32 /20Hz | Accelerometer, gyroscope, magnetometer; quaternion absent |
| `kind:'orientation',channelCount:13` | `_ORN` / `_ORN` | `ORN` / float32 /20Hz | Same motion plus quaternion `w,x,y,z` |
| `kind:'markers'` | **`_Marker` / `_Markers`** | `Markers` / string /0Hz irregular | Canonical events with every original string |

`deviceName` is the publisher's `device_info.device_name`, with no suffix. The source version stores an optional `stream_name` argument but constructs outlets from `device_name`; a caller's friendly alias cannot substitute for the observed name. Exact UID/name/source_id/type/format/rate and XML envelope are checked. Publisher metadata is a claim, not authenticated hardware identity.

ExG/motion XML stores channel names in **`name`**, rather than `label`. The shared native LSL reader now uses `label`, then `name`, then its existing fallback; full original XML remains intact. Publisher manufacturer must be `Mentalab`. ExG rows must have type `ExG` and unit `uV`. These are **publisher-converted, rounded voltages**, not original24-bit samples; the receiver does not undo ADC scaling, remove a reference, apply filters or restore discarded status packets.

Orientation XML always describes13 rows, even on a9-channel data outlet. The profile validates all13 descriptions and marks each as `transmitted` according to the explicitly pinned native count. It retains the extra descriptions in `raw.mentalab.channels` and the full XML. It never reads nonexistent quaternion samples or infers a model/firmware from this discrepancy.

| Rows | Names | Native unit | Getter / property |
| --- | --- | --- | --- |
|0–2|`ax,ay,az`|`mg`|`getAccelerometer()` → `x,y,z`|
|3–5|`gx,gy,gz`|`mdps`|`getGyroscope()` → `x,y,z`|
|6–8|`mx,my,mz`|`mgauss`|`getMagnetometer()` → `x,y,z`|
|9–12|`quat_w,quat_x,quat_y,quat_z`|`1`|`quaternion.w/x/y/z` on each13-row motion result|

Motion values have already been scaled upstream. In both audited packet versions explorepy flips the magnetometer X sign. The receiver preserves those values; it makes no coordinate-frame, handedness, quaternion normalization or clinical interpretation claim. A9-row configuration's quaternion property is typed `undefined`; a13-row configuration's quaternion is fully typed with Float32Array components.

```js
const motion = mentalabDevice(
  {
    kind: 'orientation',
    uid: motionUid,
    deviceName: 'Explore_1234',
    channelCount: 13,
  },
  hostOptions,
);
const markers = mentalabDevice(
  {
    kind: 'markers',
    uid: markerUid,
    deviceName: 'Explore_1234',
  },
  markerHostOptions,
);
// Register these definitions in createHealthApi alongside the ExG definition.
```

Use a distinct connectionId for each host registration. Each definition owns **one outlet and one exclusive cursor**. Sequential motion getters consume subsequent native pulls; they are not repeated views of one acquisition. Each motion result includes all three selected axes, quaternion if transmitted, and all native rows in `raw.batch`. Use those arrays for simultaneous analysis rather than creating another reader. Joining outlets is an explicit application operation; the package adds no hidden resampling, fusion queue or timestamp match.

## Marker events and original timing

Marker outlets have no manufacturer/channel description, one string channel and nominal rate0. The original native fallback label/unit (`Channel 1`, `unknown`) are checked. String values, empty strings, Unicode and repeated marker codes survive unchanged. The API does not parse marker prefixes as integers or treat a held/repeated code as a duplicate edge.

`getEvents()` returns the same canonical batch used by other integrations:

```js
if (result.status === 'ok') {
  const events = result.data.events;
  // events.data.events: {clock,code:{system:'Mentalab-explorepy-marker',value:string},channel}[]
  // events.raw: {value,timestamp,clockId,channel:'channel:0'}[]
  // events.done: false (a live outlet has no checked recording EOF)
  // result.raw.batch: original strings, timestamps, source and native queue diagnostics
}
```

The audited publisher calls `push_chunk`/`push_sample` **without supplying packet timestamps**. LSL therefore uses publisher push time; regular chunks reconstruct preceding timestamps from nominal rate. `raw.mentalab.clock` states `publisher-push-time-no-utc`. Upstream device capture times, packet counters and transport delay are not available on these outlets. Returned source times can be repeated or regress; they remain unchanged. They are neither UTC nor a hardware synchronization guarantee.

The explicit native session remains available at `board.api.connection()`, including full readiness metadata and `clockCorrection()` evidence. Correction is never automatically applied. Calling its native `read()` directly also consumes the cursor; do not mix it with a common reader. `.api` refers to the native LSL tools, not the separately running explorepy application or its headset control API.

## Browser, server and resource behavior

In a browser, use `mentalabLslDevice(config,{connect:(input,signal)=>ownedLslConnection})` from `health-codec/local/mentalab`. The structural connection supplies `source`, `ready:{descriptors}`, `read()`, `closed` and `close()`. It must match the existing LSL bridge batch contract. Browser metadata parsing and projections are dependency-free and worker-safe; browsers do not acquire a native liblsl inlet themselves.

For remote applications, export `createDevices()` from a host module returning `{board:{device:mentalabDevice(config,hostOptions),setup:{}}}`, then use the existing `startHealthDemoWorker` and authenticated `connectHealthServer` workflow in [SERVER.md](../../../SERVER.md). The host pins UID/device name/source ownership; client setup cannot replace them. No separate Mentalab server or wire format is necessary.

Imports/registration are inert. Acquisition runs in the existing isolated native backend after explicit setup. The shared reader adds no prefetch/background drain or keepalive; empty reads use demand-driven10–250ms backoff. Getters/streams share the existing consumer lease and support its cancellation/deadline cleanup. A single-use inlet cannot be borrowed across profiles.

Default pull limits:4096 samples,262144 values and8MiB retained/owned storage; configurable upper limits65536 samples,1048576 values and64MiB. Whole backing buffers are counted, including oversized buffers behind small views. String arrays count8bytes per slot plus2bytes per UTF16 code unit, excluding engine-specific object overhead. Arrays are copied once before publication; raw and projections share owned numeric storage. Source identity, row/type/rate/clock, increasing batch sequence and native queue diagnostics are checked on every nonempty pull. Signal NaN/Infinity is retained; nonfinite timestamps, shared memory, receiver DSP, partial/sparse rows and source drift fail visibly. Queue saturation is preserved; liblsl does not provide an exact dropped-sample count here.

## Verification and remaining work

19 new core tests,2 Node tests and4 actual liblsl outlet/inlet tests pass.45 existing DSI/TMSi/BrainAccess core tests plus the actual BrainAccess native test pass after the shared metadata/batch changes. Strict public compiler consumers verify exact getters, native tools, string markers and quaternion presence. Actual browser module workers exercise all four layouts; authenticated worker HTTP preserves all three outlet kinds without optional backends. A development-only probe executes the pinned vendor LslServer definitions against synthetic settings/pylsl sinks:36 configurations confirm masked/custom channel names,9/13-row motion and omitted push timestamps. It imports no vendor SDK and performs no hardware acquisition. Installed-archive evidence is tracked in [mentalab-coverage.json](../../../mentalab-coverage.json).

Physical headsets, current application/firmware variations, sustained throughput, Bluetooth/USB/platform behavior and device-level timing remain unverified. Independent raw packet decoding, finite binary recordings and passive host feeds are now implemented in [MENTALAB-WIRE.md](../../../MENTALAB-WIRE.md). Selected [owned BLE/USB acquisition and explicit controls](../../../MENTALAB-NATIVE.md) are now implemented. Full physical pairing/firmware/platform acceptance, computed impedance, remaining device storage/SDK/clock/marker contracts and publisher launch/stop remain separate work. No blanket Explore/Explore+/ExplorePro model support or medical validation is asserted. [SMARTING's separate access audit](../../../SMARTING.md) records why it has no guessed vendor profile.

# OYMotion gForce armbands

<!-- generated overview -->

[Driver directory](../README.md#gaze-and-motion) · [Guide](../../../OYMOTION.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**gForce Pro/Dual → BrainFlow**

Actual SDK playback and typed EMG bindings checked. Dual helper has limited samples. Physical/vendor runtime acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { brainFlowProfileDevice } from "health-codec-node/profiles"
~~~

<!-- end overview -->

[integration.json](integration.json) identifies the native protocol route, exact implementation and common factory. [Setup, native I/O and limitations](../../../OYMOTION.md) and the [source/metadata inventory](../../../extended-medical-coverage.json) document each supported model, version, selector, output and unvalidated live boundary.

Model definitions live in the optional Node package's matching folder. Shared process acquisition, transport, workers and lifecycle stay in the existing coordinator. No vendor binary or earlier decoder runtime is bundled.

<!-- generated driver guide -->

## OYMotion gForcePro / gForceDual

![Representative EMG armband glyph](../../../assets/icons/oymotion.svg)

`brainFlowProfileDevice('oymotion-gforce-pro')` and `brainFlowProfileDevice('oymotion-gforce-dual')` add typed EMG reads through the optional, isolated Node BoardController route. These are native SDK bindings, not independent radio decoders. The main package gains no runtime dependency. Both models were validated using the actual Windows BrainFlow5.23 library with synthetic playback, not physical armbands or the vendor radio helper.

## Start with an explicitly owned device environment

```js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const arm = createHealthApi({
  arm: brainFlowProfileDevice('oymotion-gforce-pro'),
}).device('arm');

await arm.setup({ libraryPath, source, allowDiscovery: true });

try {
  const result = await arm.getEmg();
  if (result.status === 'ok') consume(result.data.emg, result.raw);
} finally {
  await arm.disconnect();
}
```

`libraryPath` is an absolute path to your installed BoardController shared library. `source` supplies authorized routing identifiers (`targetUserId`, `connectionId`, `deviceId`, `transport: 'brainflow'`); its `deviceId` is not a radio selector or an identity attestation. Imports and factories do not scan. Setup initiates the vendor connection and native acquisition. Use a device environment owned by this acquisition session, with no competing consumer.

The audited helper chooses the first discovered device. It does **not** apply `mac_address`, `serial_number`, `serial_port` or `ip_address`. Live setup therefore requires `allowDiscovery: true` and rejects those ignored selectors, including when discovery is enabled. Do not use this route when selecting an exact participant's armband cannot be guaranteed externally. There is no automatic reconnection logic in health-codec; the vendor helper itself attempts reconnection after a disconnect.

## Exact data boundary

| Profile | Board / preset | EMG descriptor rows | Nominal rate | Full native matrix |
| --- | --- | --- | --- | --- |
| `oymotion-gforce-pro` |16 /0|1–8|500Hz|11 rows: helper counter0, EMG1–8, receive time9, marker10|
| `oymotion-gforce-dual` |19 /0|1–2|500Hz|5 rows: helper counter0, EMG1–2, receive time3, marker4|

Getters return the existing `BrainFlowBatch`: Float64 channel arrays, the native receive timestamps, the original native matrix as `raw`, and bounded-ring evidence. `groupBrainFlowProfileBatch(raw, arm.api.profile())` projects the same arrays without copying samples. Units remain `unknown` unless the host explicitly supplies accurate channel metadata; the helper's EMG outputs are unsigned ADC codes, **not microvolts**. It configures12-bit acquisition and reads16-bit native containers without an added mask, rectification, reference subtraction, filter or calibration.

The helper assigns a software counter and one host receive timestamp to each notification's samples. Repeated timestamps are preserved. Neither field establishes a device clock, exact capture time or hardware packet-loss count. The native nominal rate is not proof of delivered sample rate. Setup pins a minimum audited SDK5.23; a stricter host minimum is retained. All row selection is validated against descriptors from the loaded native library, not this table alone.

### Important gForceDual limitation in the audited helper

SDK5.23 configures32-byte transactions but computes emitted samples as integer `32 / 12`, yielding **two** two-channel samples and reading only8 payload bytes. The helper also increments its software counter outside that sample loop. We preserve its outputs and do not fill, rescale, extrapolate or claim complete transactions. Physical effective rate, missing payload contents and correct complete-packet decoding remain unvalidated. This route is unsuitable for lossless raw acquisition until the helper is fixed or a separately audited direct decoder is supplied. Synthetic playback validates the API/model boundary, not this live helper behavior.

The Pro helper emits8 samples from a128-byte transaction. Neither profile forwards the helper's available orientation, gesture or device-status callbacks. No common motion, battery, gesture or diagnostic getter is fabricated. Original radio bytes, device-native counters, device firmware/identity reports and arbitrary vendor logs are unavailable through this route. `.api.connection()` exposes the typed session's `ready`, `read(preset)`, `insertMarker` and `close`; it does not expose the proprietary SDK itself. No new board configuration commands are added.

## Runtime, performance and evidence

Live acquisition requires Windows, a matching architecture's `gForceSDKWrapper.dll` or `gForceSDKWrapper32.dll`, and its vendor dependencies alongside the official SDK as required by upstream. The SDK controls dongle/radio compatibility; health-codec does not bundle or download these binaries. Other desktop/native mobile SDKs and browser/Capacitor radio routes are separate, unimplemented routes here. The wrapper allows one instance of each board class per process; a separate process does not grant exclusive ownership of the physical radio.

The shared native child process owns acquisition, deadlines and cleanup. Reads are demand-driven, with no extra JS polling loop per channel, no idle prefetch and one pending native request. Typed arrays use the existing binary gateway and optional worker pipeline. The JS rings and pipe frames are bounded; upstream vendor queues are not established to be bounded. A deadline/forced-close report is not proof that the device stopped physically. Configure host batch/ring limits using [BRIDGES.md](../../../BRIDGES.md).

The [versioned source/descriptor audit](../../../extended-medical-coverage.json), [unit tests](../../../../health-codec-node/tests/extended-medical-profiles.test.mjs), [actual native playback](../../../../health-codec-node/tests/extended-medical.native.integration.mjs), and [strict consumer hints](../../../../health-codec-node/tests/extended-medical-types.ts) cover both profiles. Source review pins BrainFlow5.23.0 commit `7994b54b4ee23898456d96446dc7e51ebfa18840`, including `gforce_pro.cpp`, `gforce_dual.cpp` and `gforce_handle.h`. The floor is an audited boundary, not a claim that the hardware was introduced in5.23. See the [official board documentation](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html#oymotion) and [pinned helper source](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/third_party/gForceSDKCXX/src/inc/gforce_handle.h).

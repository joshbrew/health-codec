# IronBCI32 and NeuroPawn Knight

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

**Driver setup** · [IronBCI32](../../src/integrations/ironbci/README.md) · [NeuroPawn Knight / Knight IMU](../../src/integrations/neuropawn/README.md)

**External resources** · [BrainFlow boards](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html) · [Board implementation](https://github.com/brainflow-dev/brainflow/tree/7994b54b4ee23898456d96446dc7e51ebfa18840)

<details>
<summary>On this page</summary>

- [Minimal use](#minimal-use)
- [Exact output and native behavior](#exact-output-and-native-behavior)
- [Read once, group related signals](#read-once-group-related-signals)
- [Playback, remote apps and validation](#playback-remote-apps-and-validation)

</details>
<!-- end guide navigation -->

These model profiles use the existing optional isolated BrainFlow host; no vendor JavaScript wrapper, new server, or serial dependency is bundled. Public import: `health-codec-node/profiles`. Integration-owned model metadata lives in `health-codec-node/src/integrations/ironbci/` and `neuropawn/`; the shared profile coordinator owns lifecycle, SDK/version checks and native descriptor binding. [Full coverage/evidence](../../evidence/coverage/eeg-expansion-coverage.json), [BrainFlow overview](BRAINFLOW-PROFILES.md), [installation boundaries](../start/BACKENDS.md).

<img src="../../assets/icons/ironbci.svg" width="26" height="26" alt="IronBCI32 electrical inputs"> <img src="../../assets/icons/neuropawn.svg" width="26" height="26" alt="NeuroPawn EEG and motion">

## Minimal use

```js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const board = createHealthApi({
  board: brainFlowProfileDevice('ironbci-32', { metrics: ['eeg'] }),
}).device('board');
await board.start({
  libraryPath: '/explicit/path/to/BoardController',
  source: {
    targetUserId: 'owner',
    connectionId: 'session',
    deviceId: 'selected-board',
    transport: 'brainflow',
  },
  params: { serial_port: 'COM3' },
});
const r = await board.getEeg();
if (r.status === 'ok') consume(r.data.eeg, r.raw);
await board.disconnect();
```

Swap the profile ID to `neuropawn-knight` or `neuropawn-knight-imu`. All three require an explicit serial path; `allowDiscovery:true` cannot bypass it. Live parameters are restricted to `serial_port` and optional native `timeout`. Other ignored selectors/options fail before a native process opens. On macOS use the actual `/dev/cu.*` device, as required by BrainFlow's NeuroPawn documentation. Platform port access/drivers remain host setup.

The profile pins the board ID and selected presets. Imports/registration are inert. Explicit setup loads host-installed optional `koffi@3.3.3` and your lib/BoardController in the existing isolated process. The conservative minimum is BrainFlow 5.23.0 because that is the release whose descriptors/drivers were audited and tested here; this is not a claim about each board's first SDK release. The shared native ABI remains limited to its audited5.19–5.23 families and rejects unaudited newer minor versions.

## Exact output and native behavior

| Profile | Board ID | Nominal SDK rate / native rows | Common getters |
| --- | --- | --- | --- |
| `ironbci-32` | 65 | 512 Hz /35 rows | `getEeg`, `getEmg`, `getEcg`; 32 electrical inputs each |
| `neuropawn-knight` | 57 | 125 Hz /13 rows | `getEeg`; 8 electrical inputs |
| `neuropawn-knight-imu` | 66 | 125 Hz /22 rows | `getEeg`, `getAccelerometer`, `getGyroscope`, `getMagnetometer` |

Only metrics selected with `{metrics:[...]}` appear in the typed handle/capabilities and open native presets. Omitting it exposes the profile's declared metrics. IronBCI EEG/EMG/ECG descriptions reference **the same32 input rows**, rather than three independent sensors. Choose the interpretation appropriate to your connected electrodes; the package infers neither physiology nor clinical measurements. There is no EOG, pulse, HRV, impedance or motion getter on IronBCI. Base Knight has no motion getter.

Each reading has a grouped `data.<metric>` BrainFlowBatch and the **complete native matrix in `raw`**. Signal/timestamp arrays are Float64Array, including values that originated as float32 IMU fields. All counter, lead-off/status, timestamp, marker and otherwise unmapped rows remain raw. Returned units default to `unknown`; profile metadata does not silently turn them into calibrated volts, g, degrees/second or tesla. Explicit host `channels` metadata can describe a known setup but performs no numerical conversion or sensor calibration.

IronBCI uses the release's shared FreeEEG serial driver:921600 baud, 32 signed 24-bit electrical values and host read-thread timestamps. The SDK converts using its fixed 2.5V reference/gain8 formula. This describes the driver calculation, not proof of physical ADC gain/reference or raw count recovery. Native `config_board` returns unsupported for this driver; no gain/configuration tool is invented by the profile.

Knight drivers use115200 baud and signed 16-bit electrical samples. The 5.23 release hard-codes the electrical multiplier with gain12. Although vendor SDK documentation gives an `other_info:{gain:...}` example, the pinned driver does **not** read that field. This profile rejects `other_info` rather than silently ignoring a requested gain. The later audited master source changes the multiplier by a further79.57 factor; the release binary's scaling is not assumed interchangeable with another build or firmware. Values stay unchanged with units unknown. Native arbitrary configuration writes are not exposed by the checked profile; command semantics, gain readback and safe stop/drain/restart need separate implementation.

For Knight IMU, BrainFlow lists all motion under `other_channels`. The pinned source assigns two lead-off fields followed by nine floats:

| Positions inside native `other_channels` | Meaning | Common getter |
| --- | --- | --- |
| 0, 1 | LOFF STATP/STATN | Raw only; no impedance/contact score inferred |
| 2, 3, 4 | `ax,ay,az` | `getAccelerometer()` |
| 5, 6, 7 | `gx,gy,gz` | `getGyroscope()` |
| 8, 9, 10 | `mx,my,mz` | `getMagnetometer()` |

The shared binder validates the full11-row descriptor field and selects these **positions within it**; it does not hard-code absolute matrix row numbers. Missing/duplicate/reserved/out-of-range rows fail setup. The published source gives axis ordering but does not establish motion units/frame/calibration; they remain unknown. Both Knight modes preserve their native lead-off bytes and host-arrival timestamps. They provide no hardware capture-clock, independent EEG/IMU timestamp or loss-reconstruction guarantee.

## Read once, group related signals

Getters for the same preset consume successive native ring pulls. To inspect signals from one acquisition, group the original reading instead:

```js
import { groupBrainFlowProfileBatch } from 'health-codec-node/profiles';

const r = await board.getAccelerometer(); // Knight IMU handle
if (r.status === 'ok') {
  const together = groupBrainFlowProfileBatch(r.raw, board.api.profile());
  consume(
    together.data.eeg,
    together.data.accelerometer,
    together.data.gyroscope,
    together.data.magnetometer,
  );
}
```

These views share the owned raw arrays and timestamps. No additional queue, re-scaling, synchronization, interpolation or copy is introduced. `board.api.connection()` exposes the active native BrainFlow session with full readiness descriptors and software `insertMarker(value,preset)` tools; `.api` is the only native-tools property. Software markers stay raw; no hardware trigger timestamp or clinical event is inferred.

The existing pull lifecycle supplies exclusive reader ownership, demand-driven empty-pull backoff, cancellation/deadlines and explicit disconnect. It adds no prefetch/background drain. The native SDK continues acquisition while idle until disconnect/its host lease expires; its ring can overwrite old data. Existing sample/channel/byte bounds and source queue evidence remain visible; `droppedSamples:null` means no exact loss count is known. See [BRIDGES.md](../api/BRIDGES.md) for buffer and clock limits.

## Playback, remote apps and validation

Set `playback:true` with `params:{file:'synthetic.tsv'}` to use the same profile's metadata via BrainFlow's explicit file board. No live serial path/discovery runs in this mode. For BioListener's two-preset variant see [BIOLISTENER.md](../biofeedback/BIOLISTENER.md). Playback is a data-path test, not physical hardware validation.

Use the existing [SERVER.md](../api/SERVER.md) `createDevices()` registration and `startHealthDemoWorker` for an authenticated application backend. A browser consumes the same grouped data/raw via `connectHealthServer`; native acquisition remains on Node. No new protocol-specific HTTP/socket server or wire format is necessary. A trusted host registration must pin source identity and parameters instead of accepting remote serial paths or library locations.

The focused expansion tests cover all four models and five presets:12 unit/contract tests, 4 actual native playback tests, 1 actual BioListener TCP simulator test and 1 authenticated worker-HTTP test.43 existing model-profile tests pass after the shared binder change; strict compiler cases check setup/getter hints and reject absent methods/ignored gain options. Source/SDK hashes and evidence are in [eeg-expansion-coverage.json](../../evidence/coverage/eeg-expansion-coverage.json).

Physical hardware, actual serial capture, sustained throughput, current firmware/calibration, all advertised OSes and arbitrary controls/logs remain unverified. No vendor SDK, firmware, application or native binary is redistributed or downloaded. The primary audit pins BrainFlow release [`5.23.0` / `7994b54`](https://github.com/brainflow-dev/brainflow/tree/7994b54b4ee23898456d96446dc7e51ebfa18840), especially [FreeEEG](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/freeeeg/freeeeg.cpp), [Knight](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/neuropawn/knight.cpp), [Knight IMU](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/neuropawn/knight_imu.cpp) and [Knight setup](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/neuropawn/knight_base.cpp). No upstream implementation was copied into the package.

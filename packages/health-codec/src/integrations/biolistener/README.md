# BioListener8

<!-- generated overview -->

[Driver directory](../README.md#biosignals-and-biofeedback) · [Guide](../../../BIOLISTENER.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**BioListener8 reverse TCP → BrainFlow**

Actual simulated-peer/playback proof. Physical device, network and framing acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { brainFlowProfileDevice } from "health-codec-node/profiles"
~~~

<!-- end overview -->

Integration ID: `biolistener`. [Full guide](../../../BIOLISTENER.md). [Machine-readable routes](integration.json).

Owned model and setup policy: [../../../../health-codec-node/src/integrations/biolistener/brainflow.mjs](../../../../health-codec-node/src/integrations/biolistener/brainflow.mjs). Public `health-codec-node/profiles`;canonical `brainFlowProfileDevice` uses the existing shared descriptor/isolated native backend and demand-driven common reader. `.api` exposes native tools.

Imports are inert;all runtimes remain explicit/optional. See the guide for exact output,units,clocks,controls and remaining physical/SDK limitations.

<!-- generated driver guide -->

## BioListener through BrainFlow

<img src="../../../assets/icons/biolistener.svg" width="28" height="28" alt="BioListener electrical and motion streams">

The `biolistener` profile in `health-codec-node/profiles` adds typed8-channel electrical and independent motion/chip-temperature reads using the existing isolated BrainFlow5.23 backend. Integration-owned policy lives in `health-codec-node/src/integrations/biolistener/brainflow.mjs`; the shared coordinator supplies setup, getters and streaming. [Coverage/evidence](../../../eeg-expansion-coverage.json), [shared profile workflow](../../../SERIAL-EEG-PROFILES.md), [optional backend boundaries](../../../BACKENDS.md).

```js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const board = createHealthApi({
  board: brainFlowProfileDevice('biolistener', {
    metrics: ['eeg', 'accelerometer', 'gyroscope', 'temperature'],
  }),
}).device('board');
await board.start({
  libraryPath: '/explicit/path/to/BoardController',
  source: {
    targetUserId: 'owner',
    connectionId: 'session',
    deviceId: 'accepted-source',
    transport: 'brainflow',
  },
  allowDiscovery: true,
  params: { ip_address: '192.168.1.10', ip_port: 12345, timeout: 3 },
});
const r = await board.getEeg();
if (r.status === 'ok') consume(r.data.eeg, r.raw);
await board.disconnect();
```

`ip_address` is the **local numeric IPv4 interface on the Node host**, not the device's address. Configure the device separately to connect to that host. The SDK opens a reverse TCP server and accepts its first inbound client; it offers no checked peer/MAC/serial selector or authentication. `allowDiscovery:true` explicitly selects this workflow. Source user/device IDs are application routing ownership, not authenticated patient/hardware identity. The profile rejects ignored identity selectors and requires a concrete bind address and starting port before loading the native process. `0.0.0.0` is supported only when explicitly supplied; there is no implicit all-interface listener.

The SDK searches **up to200 consecutive local ports**, starting with `ip_port`; the first port is not a guaranteed bound port. The profile restricts it to1–65336 so the whole range fits valid ports. The actual chosen port is not exposed by the current BoardController descriptors. Use a known available port and configure your local network/device explicitly. Optional native timeout is restricted to2–60seconds to avoid the driver's hidden lower-value fallback.

**Setup is active device control:** native prepare sends an ADC reset (`command:4`), waits500ms, and native start sends sampling start (`5`). Disconnect sends sampling stop (`6`) before releasing the socket. The profile does not claim passive monitoring or confirmed hardware receipts. Imports/registration are inert; this behavior begins only on explicit setup. Arbitrary data-rate/gain/channel commands and device management/log APIs are not exposed by this checked profile.

## Sensor data and native raw rows

| Preset | Native nominal rate / rows | Common getters | Other data retained in raw |
| --- | --- | --- | --- |
|0 default|500Hz /13|EEG,EMG,ECG,EOG;8 electrical inputs each|Packet counter,timestamp,software marker and two other rows|
|1 auxiliary|50Hz /13|Accelerometer XYZ,gyroscope XYZ,ESP32 chip temperature|Battery scalar,packet counter,timestamp,marker and other rows|

The four electrical descriptor fields all reference the same eight physical inputs. They are alternative sensor interpretations, not32 independent channels. Select the metrics appropriate to connected inputs; no physiology, heart rate, HRV, diagnosis or calibration is inferred. Auxiliary temperature is **chip temperature**, not body/skin temperature. Battery has no invented normalized percentage quantity/getter; its untouched native scalar remains in the raw row identified by the descriptor's `battery_channel`.

The SDK converts24-bit electrical codes using the reported AD7771 or ADS131M08 sensor ID, hard-coded reference, native gain state (initially8), and an additional factor2. The package forwards the resulting Float64Array values without re-scaling. Native motion/battery/temperature float bit patterns become Float64 values. Channel units remain `unknown` unless the application supplies explicit metadata for its validated setup; no raw ADC codes or original TCP frames can be reconstructed from BoardController output.

`r.data.<metric>` retains its original source, clock, timestamps and selected row arrays; `r.raw` retains **every native row of that preset**. Getters consume subsequent native pulls, so use `groupBrainFlowProfileBatch(r.raw,board.api.profile())` for related signals from one pull. Default and auxiliary rings have independent nominal rates/queues. No cross-preset fusion, resampling or manufactured simultaneous record is created. Reading only one metric opens only the corresponding selected preset at the common boundary, although the native device may still acquire both.

Full descriptors are available through `board.api.connection().ready`, including actual SDK version, native `description` fields, static rates and session-rate provenance. The same `.api` exposes native software marker insertion, owned session reads and close; `.api.profile()` gives validated common metric/row bindings. There is no separate vendor-specific alias or second server.

## Time, framing and SDK limitations

The driver estimates one initial offset as host arrival seconds minus the first received device millisecond stamp. Subsequent source times use that offset plus the packet stamp. The package preserves this **host-offset device time** unchanged. It does not establish UTC accuracy, hardware capture synchronization, delay correction, drift tracking or wrap/reset handling. The clock ID follows the existing BrainFlow host convention; its name alone is not a clock-accuracy claim.

Source/SDK audit found limitations that remain visible:

- The driver expects each TCP `recv` to return exactly one44-byte8-channel packet. TCP can fragment/coalesce frames; a nonmatching read is discarded. The profile cannot restore samples already lost inside the SDK. Our loopback simulator proves the tested whole-packet path, not robust physical/high-throughput framing. A future independent stream decoder must buffer arbitrary byte chunks before claiming that robustness.
- It accepts the first inbound client; no authentication or exact remote-device pin is implemented. Local listen parameters and host source ownership do not change this.
- Counter gap messages are SDK log diagnostics, not an exact loss field. Native queue `droppedSamples:null` stays unknown. The source also reuses one native package buffer for both packet types, so unused rows may retain another type's previous values. Treat only the selected descriptor fields as the preset's measurements; raw still retains the full matrix.
- Gain/rate/channel commands have no checked response/commit/readback workflow here. The SDK updates internal gain state when sending some commands; failed or mismatched hardware state could affect its conversion. No such controls or automatic retries are added by the profile.
- Native stop joins a receive thread. A stalled peer may require the existing isolated host's bounded forced cleanup; the close report remains available at `.api.lastCloseResult`. The successful simulator test responds to stop and proves the graceful case.

The existing reader adds no prefetch queue or idle polling loop. Per-preset native rings, byte/sample limits, demand-driven backoff, exclusive common readers, cancellation/deadlines and explicit disconnect use the shared implementation. Native acquisition continues while idle until disconnect/lease expiry; saturation/loss evidence is not concealed.

## Playback, remote use and validation

For explicit file playback, pass `playback:true,params:{file:'signals.tsv',file_aux:'motion.tsv'}`. Each selected preset needs its corresponding file; no inbound server/device reset occurs in playback mode. The same common backend supports authenticated browser/HTTP applications through [SERVER.md](../../../SERVER.md); trusted host registration pins library path, bind settings and source identity. Nothing installs the SDK, opens a server or downloads a runtime during import.

With only a motion/temperature metric selected, playback needs only file_aux. The typed setup follows the selected metrics and accepts that auxiliary-only configuration without a dummy default-preset file; actual native playback verifies this path. Selecting electrical and auxiliary metrics requires both files in TypeScript and runtime.

Validation includes actual released5.23 read-only metadata, both native playback presets, an actual native reverse TCP listener connected to an original JavaScript simulator, and authenticated worker HTTP without optional backends. The simulator verifies ADC conversion, both motion axis groups, chip temperature/battery, original counters, the20ms device-stamp difference and graceful reset/start/stop lifecycle. All values are synthetic; no hospital/patient data or physical devices were used. [Combined test and package evidence](../../../eeg-expansion-coverage.json).

The pinned [BrainFlow5.23 source](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/biolistener/biolistener.cpp), [packed record definition](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/biolistener/inc/biolistener.h) and [native command constants](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/biolistener/inc/biolistener_defines.h) inform the profile/simulator. No vendor implementation/runtime was copied into the package. This route covers the SDK's8-channel board64; the source's16-channel template is not a separately registered/validated model. Physical hardware, current firmware, network/OS/throughput, native controls and an independent robust TCP decoder remain explicit work.

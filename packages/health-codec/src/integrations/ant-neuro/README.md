# ANT Neuro EE-series

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../ANT-NEURO.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**EE-series → BrainFlow native host**

Versioned model descriptors and SDK playback checked. Physical amplifier, driver and controls acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { brainFlowProfileDevice } from "health-codec-node/profiles"
~~~

<!-- end overview -->

[integration.json](integration.json) records the native protocol source and common factory. [Detailed data/access guide](../../../ANT-NEURO.md) documents complete native rows,selector/platform requirements,SDK transformations and remaining physical/control/wire gates.

Model-specific definitions live in the optional Node package's matching folder. Shared native acquisition/ownership stays in the existing coordinator;no SDK binary or vendor JavaScript runtime is bundled.

<!-- generated driver guide -->

## ANT Neuro amplifier profiles

Fourteen explicit EE-series models use `health-codec-node/profiles`, the
independent BoardController ABI and an isolated native process. Each profile
exposes only EEG/EMG fields present in that model's actual descriptor; additional
trigger/counter/resistance rows remain in its unedited native matrix.

```js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const amp = createHealthApi({
  amp: brainFlowProfileDevice('ant-neuro-ee-214', {
    metrics: ['eeg', 'emg'],
  }),
}).device('amp');

try {
  await amp.start({
    libraryPath,
    source,
    params: { serial_number: selectedAmplifierSerial },
  });
  const result = await amp.getEeg();
  if (result.status === 'ok') consume(result.data.eeg, result.raw);
} finally {
  await amp.disconnect();
}
```

The audited native version is5.23, required by these new profiles. A live
serial selector is required unless the host explicitly opts into
`allowDiscovery:true`. The SDK matches the model's amplifier name and optional
serial; no generic amplifier substitution is added. Host source IDs remain
routing/authorization context, not authenticated amplifier identity.

| Profile suffix (`ant-neuro-ee-…`) | Board ID | Default SDK rate | Common readings |
| --- | --- | --- | --- |
|410|24|2000Hz|EMG only|
|411|25|2000Hz|EEG only|
|430|26|512Hz|EEG only|
|211|27|2000Hz|EEG only|
|212|28|2000Hz|EEG only|
|213|29|2000Hz|EEG only|
|214|30|2000Hz|EEG and EMG|
|215|31|2000Hz|EEG and EMG|
|221|32|16000Hz|EEG only|
|222|33|16000Hz|EEG only|
|223|34|16000Hz|EEG and EMG|
|224|35|16000Hz|EEG only|
|225|36|16000Hz|EEG and EMG|
|511|51|4096Hz|EEG and EMG|

Complete row counts, channel indices and additional native fields are recorded
per model in the [machine inventory](../../../medical-profiles-coverage.json); they are
not inferred from a generic channel-count rule. All use native preset0.
`groupBrainFlowProfileBatch(raw, amp.api.profile())` extracts simultaneous
EEG/EMG groups from the exact same matrix without copying samples. Separate
getters consume different periods from the native ring.

## Vendor/runtime requirements

The released driver supports Windows and non-Android Linux builds and loads
the architecture-matching **eego SDK** (`eego-SDK.dll`/`eego-SDK32.dll` or
`libeego-SDK.so`/`libeego-SDK32.so`) next to the native library when available.
The host must obtain/authorize/install the vendor runtime, drivers and device
permissions. No proprietary library is redistributed. Metadata/playback on
Windows does not prove a connected amplifier, authorized eego installation,
Linux configuration or physical model acceptance.

The SDK opens an EEG stream with its native rate/reference/bipolar ranges.
Converted reference/bipolar signal values, raw native counters/trigger fields,
SDK timing and every resistance row stay in raw. These are **SDK values**, not
original amplifier ADC words. Unspecified units remain `unknown`; verified
annotations can be supplied through the native setup channel map.

The native driver can support impedance mode and configuration commands for
rates/ranges. This profile does not change modes or expose those commands.
Impedance rows may be inactive in the default signal stream; zero-filled or
present rows do not prove valid impedance. No impedance getter or automatic
mode switch is invented. Native hardware-control/query/log exposure remains
separate future work, including proper mode/rate rebinding before acquisition.

The native timestamps are assigned in the SDK acquisition thread. No hardware
trigger clock, synchronized electrode impedance, exactly-once delivery or
clinical interpretation is asserted. Sampling-rate readback is retained beside
the original static descriptor; native loss remains unknown. Bounded worker
reads, deadlines/leases, server authorization and DSP workers are shared with
other [BrainFlow profiles](../../../BRAINFLOW-PROFILES.md).

Each of the fourteen models passed descriptor/semantic tests **and actual
SDK5.23 playback** with every native row and all common EEG/EMG fields checked.
Wrong board/rate/timestamp-row bindings are rejected and release the owner.
Physical amplifier, proprietary runtime, mode/configuration, host platform
and clinical validation remain open. Source:
[pinned native driver](https://github.com/brainflow-dev/brainflow/blob/5.23.0/src/board_controller/ant_neuro/ant_neuro.cpp).

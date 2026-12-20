# OpenBCI Galea

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../GALEA.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**OpenBCI Galea → BrainFlow**

Versioned multi-metric bindings and actual SDK playback checked. Physical/vendor runtime and direct wire acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { brainFlowProfileDevice } from "health-codec-node/profiles"
~~~

<!-- end overview -->

[integration.json](integration.json) records the native protocol source and common factory. [Detailed data/access guide](../../../GALEA.md) documents complete native rows,selector/platform requirements,SDK transformations and remaining physical/control/wire gates.

Model-specific definitions live in the optional Node package's matching folder. Shared native acquisition/ownership stays in the existing coordinator;no SDK binary or vendor JavaScript runtime is bundled.

<!-- generated driver guide -->

## OpenBCI Galea native profile

`brainFlowProfileDevice('galea')` supplies typed EEG, EMG, electrical EOG,
PPG, EDA, temperature and motion getters through the pinned BrainFlow native
driver. It uses the existing isolated native process, bounded binary batches,
deadlines, lease/watchdog, authenticated server and optional DSP workers.
No vendor JavaScript wrapper or SDK binary is bundled.

```js
import { createHealthApi } from 'health-codec/api';
import {
  brainFlowProfileDevice,
  groupBrainFlowProfileBatch,
} from 'health-codec-node/profiles';

const sensor = createHealthApi({
  sensor: brainFlowProfileDevice('galea', {
    metrics: ['eeg', 'emg', 'eog'],
  }),
}).device('sensor');

try {
  await sensor.start({
    libraryPath,
    source,
    params: { ip_address: selectedAddress },
  });
  const result = await sensor.getEog();
  if (result.status === 'ok') {
    const simultaneous = groupBrainFlowProfileBatch(
      result.raw,
      sensor.api.profile(),
    );
    consume(
      simultaneous.data.eog,
      simultaneous.data.eeg,
      simultaneous.data.emg,
      result.raw,
    );
  }
} finally {
  await sensor.disconnect();
}
```

This profile is audited against SDK5.23 and requires that native version. Board3
and metric/preset selection are owned by the factory. Provide an explicit
`ip_address`; `allowDiscovery:true` is required to omit it. Native discovery
uses SSDP and can optionally filter by `serial_number`; a host source ID is not
a device attestation. Discovery, pairing and device/network permissions remain
native/host responsibilities. The native device connection is UDP port2390.

**Native preparation writes device defaults** and forces its default250Hz
electrical rate. Use an exclusively owned device. Normal prepare/start/stop
behavior belongs to the SDK, not a read-only claim by health-codec. No additional
gain/rate/calibration/configuration writes are introduced by this profile.

| Preset | Common groups | Native contents |
| --- | --- | --- |
| default0,250Hz | `getEeg`16 rows, `getEmg`6 rows, `getEog`2 rows |29 total rows, including two native clock/host-time diagnostics, packet counter, adjusted timestamp and marker |
| auxiliary1,50Hz | `getPpg`2 rows, `getEda`2 rows, `getTemperature`1 row, three axes each for accelerometer/gyro/magnetometer |20 total rows, including battery and native timing diagnostics |

EOG is electrical eye-movement data; it does not imply optical gaze coordinates,
pupil measurements or camera data. The driver converts signed24-bit ExG using
its current gain tracker. `raw` retains the entire converted SDK matrix, not
original UDP/ADC bytes. PPG red/IR channels retain native counts; no wavelength,
SpO2, HRV or cerebral NIRS inference is added.

EDA's **two rows have different semantics**: native sensor volts and the SDK's
conductance formula. They are not interchangeable channels with one shared unit.
The SDK temperature division and motion/magnetic scaling remain unchanged.
Unspecified units remain `unknown`; add verified row annotations in setup when
required. Invalid/nonfinite readings are not repaired by the profile.

The SDK retains device time and host receive-time diagnostics in `other_channels`
and adjusts its reported timestamp with its own offset/round-trip estimates.
Those original values stay in raw. No certified clock synchronization or loss
counter is invented. The auxiliary stream is selected from every fifth native
electrical packet. Different presets remain separate buffers/rates; same-preset
groups share arrays through `groupBrainFlowProfileBatch`. Normal read completion
leaves acquisition alive until disconnect, abort, deadline or native lease cleanup.

`.api.connection()` retains typed native reads, ready descriptors, software
markers and close; `.api.profile()` retains checked row/preset/rate bindings.
Native firmware configuration, gains/control replies and raw UDP logging are
not exposed by this wrapper. They require a separately owned direct/control
route. Existing [server](../../../SERVER.md) and [native bridge](../../../BRIDGES.md) delivery apply.

Both native presets and every semantic group passed actual5.23 synthetic
playback, including two EOG rows and same-frame grouping. Unit checks cover
selector/version ownership and malformed/missing preset rejection. This is
SDK matrix/lifecycle validation, not physical Galea/firmware/network acceptance.
See the [native profile inventory](../../../medical-profiles-coverage.json) and
[pinned driver](https://github.com/brainflow-dev/brainflow/blob/5.23.0/src/board_controller/openbci/galea.cpp).

# Shimmer devices

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

**Driver setup** · [Shimmer3/3R SDK interoperability and native Shimmer3](../../src/integrations/shimmer/README.md)

**External resources** · [BrainFlow boards](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html) · [Board implementation](https://github.com/brainflow-dev/brainflow/blob/5.23.0/src/board_controller/shimmer/shimmer3.cpp)

<details>
<summary>On this page</summary>

- [Minimal native setup](#minimal-native-setup)
- [Data offerings and limits](#data-offerings-and-limits)
- [Configured rate versus static metadata](#configured-rate-versus-static-metadata)
- [BrainFlow ABI compatibility](#brainflow-abi-compatibility)
- [Playback, native tools and sharing](#playback-native-tools-and-sharing)
- [Other Shimmer routes under review](#other-shimmer-routes-under-review)
- [Validation and references](#validation-and-references)

</details>
<!-- end guide navigation -->

The implemented route is **Shimmer3 through BrainFlow 5.23**, using the OS-paired
Bluetooth SPP serial port. It runs in the existing isolated native host and
uses the same common getters, raw matrix, processing and authenticated browser
server/gateway contracts as other BrainFlow profiles.

This native route does not support Shimmer3R, Verisense, USB/dock protocols or
direct Web Bluetooth. A separate [Shimmer3/3R SDK adapter](SHIMMER-SDK.md) now
implements the common workflow over a host-supplied official browser SDK and
selected transport, retaining emitted raw/calibrated/quality fields. The vendor
SDK is not a runtime dependency or bundled decoder. Verisense/dock routes remain
separate work.

## Minimal native setup

```js
import { createHealthApi } from 'health-codec/api';
import {
  brainFlowProfileDevice,
  groupBrainFlowProfileBatch,
} from 'health-codec-node/profiles';

const health = createHealthApi({
  sensor: brainFlowProfileDevice('shimmer3', { metrics: ['ecg', 'eda'] }),
});
const sensor = health.device('sensor');

try {
  const setup = await sensor.setup({
    libraryPath: brainFlow523Library,
    source: authorizedSource,
    params: { serial_port: pairedSerialPort },
  });
  if (setup.status !== 'ready') throw new Error('Sensor unavailable');
  const result = await sensor.getEcg();
  if (result.status === 'ok') {
    const frame = groupBrainFlowProfileBatch(
      result.raw,
      sensor.api.profile(),
    );
    consume(frame.data.ecg, frame.data.eda, frame.raw);
  }
} finally {
  await sensor.disconnect();
}
```

The profile owns board ID 68 and its selected preset. Live setup requires an
explicit serial port; `allowDiscovery` cannot replace it. The host must pair
the device in its OS first. The native driver checks hardware ID 3 and rejects
Shimmer3R. Prepare reads the current inquiry/configuration; selecting a getter
does **not** enable that sensor. Configure sensors/electrodes in the vendor
software before using this route. No sensor/rate, gain, calibration, SD-logging
or firmware writes are added by this profile.

Use an official 5.23 native BoardController library matching the OS/architecture.
On 2026-10-23, the official native release is 5.23.0 while the npm `brainflow`
wrapper's latest package is 5.19.0. The npm package alone therefore does not
supply this driver. health-codec uses its own ABI binding; it does not reuse
the old JS wrapper. No SDK binary is distributed in either package.

## Data offerings and limits

Available common getters are `getEcg`, `getEda`, `getTemperature`,
`getAccelerometer`, `getGyroscope` and `getMagnetometer`, limited to the metrics
selected in the factory. All use the SDK default preset. Same-preset getters
consume different native batches. Read once and use
`groupBrainFlowProfileBatch` to obtain simultaneous metric projections from
that exact SDK batch. Arrays and timestamps are shared with `raw`.

The actual SDK descriptor supplies 20 rows:

| Native rows | SDK offering | What is preserved / not inferred |
| --- | --- | --- |
| 0 | SDK-generated package counter | Not a hardware loss counter |
| 1–3 | Accelerometer | Native ADC counts; selected IMU source/configuration matters |
| 4–6 | Gyroscope | Native counts; no invented deg/s scale |
| 7–9 | Magnetometer | Native counts; no invented physical scale |
| 10–13 | ExG channels, named `ecg_channels` by this driver | Native 16/24-bit ExG counts represented in Float64; no ECG diagnosis, universal gain or volts conversion |
| 14 | EDA / GSR | **Already converted to microSiemens and clamped by the SDK**; original GSR ADC/range word is unavailable on this route |
| 15 | Temperature field | Native uncompensated counts; not asserted to be Celsius |
| 16 | Battery | Native ADC value in raw |
| 17 | First additional/other field | Mode/packet-dependent; not automatically labelled PPG, status or another sensor |
| 18 | SDK timestamp | Software receive-time reconstruction; original device tick counter is discarded by this driver |
| 19 | Software marker | Original native marker row |

`raw` is the complete **unedited BoardController matrix**, not the original
Shimmer wire packet. The driver zero-fills inactive/missing mapped rows and
retains only one additional row; several extra wire fields can be unavailable.
A row appearing in the descriptor does not prove an enabled or valid signal.
The profile intentionally has no `getPpg` or `getHrv`. Additional row 17 alone
does not establish an optical stream. Direct wire/SDK routes are needed for
complete PPG, ExG status, original GSR counts, original tick/CRC information and
other data omitted by this native driver.

Unspecified units stay `unknown` in the shared bridge. Supply explicit native
row annotations only after verifying the model/configuration. The full native
descriptor and software/native timestamps remain accessible on `.api` and raw
data. No clinical threshold, repair, interpolation or physiological inference
is performed by health-codec.

## Configured rate versus static metadata

The static Shimmer SDK description says 512 Hz, but a prepared device can use
another configured rate. On SDK 5.22+, health-codec reads
`get_board_sampling_rate` after preparation and before acquisition starts. The
batch/descriptor rate uses that integer nominal SDK report. Metadata preserves:

```js
descriptor.metadata.samplingRate;
// { source: 'native-session-integer', reportedHz, descriptorHz }
descriptor.metadata.description.sampling_rate; // original static SDK value
```

The instance API rounds fractional rates to an integer. This is a nominal
rate, not an exact hardware sampling-clock measurement. Original SDK timestamp
arrays remain unchanged; no precise device-time origin or UTC synchronization
is invented. Model binding checks the rate provenance before projecting rows.

## BrainFlow ABI compatibility

The C ABI changed in 5.22 despite the same major version. Calling its new
`get_board_descr` with the old argument list is unsafe. The native loader now
reads the version first and chooses the header-audited signature:

| SDK family | Board-description signature | Session rate |
| --- | --- | --- |
| 5.19–5.21 | Four arguments | Original static descriptor |
| 5.22–5.23 | Five arguments, including actual response-buffer size | Integer instance readback after prepare |

Unaudited major/minor versions fail before description/preparation rather than
guessing an ABI. The profile enforces its 5.23 minimum before board-description or device
preparation. The existing 5.19 test SDK remains installed separately; replacing
it was unnecessary. Actual Windows 5.19 and 5.23 native tests pass. Other
platform binaries and physical Shimmer firmware still need acceptance.

## Playback, native tools and sharing

For synthetic/recorded testing, set `playback: true` and
`params: { file: absoluteNativeTsv }`. The profile chooses native playback board
−3 with master board 68; it does not masquerade as live serial hardware. SDK
playback timestamp regeneration follows the native default.

`sensor.api.connection()` retains typed native reads, ready descriptors, marker
insertion and close. `sensor.api.profile()` returns exact validated metric/
preset/row/rate bindings. `sensor.command('describe', undefined)` and the native
marker command use existing server request/response contracts. See
[BRAINFLOW-PROFILES.md](../eeg/BRAINFLOW-PROFILES.md), [BRIDGES.md](../api/BRIDGES.md) and
[SERVER.md](../api/SERVER.md) for native process ownership, optional DSP, leases,
binary HTTP/socket delivery and host authorization.

Normal getter/iterator completion leaves the owned session alive. Disconnect,
abort or native lease expiry stops/releases it. Native loss counts remain null;
capacity and SDK-generated counters cannot prove loss-free sensor capture.

## Other Shimmer routes under review

| Device/link | Public route identified | health-codec status |
| --- | --- | --- |
| Shimmer3 RN42/RN4678 Classic SPP | BrainFlow 5.23 / OS serial | Implemented SDK profile; physical/firmware acceptance pending |
| Shimmer3 direct browser SPP | Official browser SDK over Web Serial | SDK adapter implemented; real SDK loopback/type checks; physical/platform acceptance pending |
| Shimmer3 RN4678 BLE | Model/radio-specific transparent UART | Vendor SDK itself requires injected transport; no assumed BLE coverage |
| Shimmer3R BLE / Classic SPP | Official browser SDK; distinct hardware/channel tables | SDK adapter implemented separately from the native driver; real SDK loopback/type checks; physical/platform acceptance pending |
| USB-C / wired docks / SmartDock | Separate dock command protocols | Not streaming LiteProtocol; integration pending |
| Verisense IMU / Pulse+ | Separate BLE/USB APIs and packet formats | Integration pending; no Shimmer3 parser reuse |

The browser SDK distinguishes raw/calibrated fields, CRC state, valid versus
invalid timestamp fields, trusted versus guessed channel widths and different
Shimmer3/3R inquiry layouts. The direct adapter preserves these distinctions.
Its platform availability and vendor hardware-validation notes remain separate
from tested health-codec coverage.

## Validation and references

Six profile/selector/raw/rate tests and four ABI/version/buffer tests pass.
Three new actual native checks cover current-SDK synthetic acquisition,
5.19/5.23 pre-prepare version gates, and Shimmer model playback. Existing native
BrainFlow profiles and LSL formats were regression-tested. Strict consumer
types enforce the serial selector, SDK-native metric set and explicit playback.
No physical Shimmer, vendor browser/radio session or clinical acceptance was
tested. [Machine-readable inventory](../../evidence/coverage/shimmer-coverage.json) records sources,
native descriptor, SDK digests and remaining routes.

Primary references: [released native driver](https://github.com/brainflow-dev/brainflow/blob/5.23.0/src/board_controller/shimmer/shimmer3.cpp),
[BrainFlow supported boards](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html#shimmer),
[official 5.23 release](https://github.com/brainflow-dev/brainflow/releases/tag/5.23.0),
[5.22 metadata ABI header](https://github.com/brainflow-dev/brainflow/blob/5.22.0/src/board_controller/inc/board_info_getter.h),
and [Shimmer's browser SDK](https://github.com/ShimmerResearch/shimmer-web-sdk).

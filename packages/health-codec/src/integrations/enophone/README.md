# Enophone EEG headphones

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../ENOPHONE.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Enophone → BrainFlow native host**

Versioned descriptor and actual SDK playback proof. Hardware, runtime and platform acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { brainFlowProfileDevice } from "health-codec-node/profiles"
~~~

<!-- end overview -->

[integration.json](integration.json) identifies the native protocol route, exact implementation and common factory. [Setup, native I/O and limitations](../../../ENOPHONE.md) and the [source/metadata inventory](../../../extended-medical-coverage.json) document each supported model, version, selector, output and unvalidated live boundary.

Model definitions live in the optional Node package's matching folder. Shared process acquisition, transport, workers and lifecycle stay in the existing coordinator. No vendor binary or earlier decoder runtime is bundled.

<!-- generated driver guide -->

## Enophone EEG

![Representative EEG headphones glyph](../../../assets/icons/enophone.svg)

The `enophone` native model profile supplies a typed `getEeg()` workflow through the optional Node BrainFlow adapter. It uses **paired Bluetooth Classic**, not browser GATT/Web Bluetooth. Physical headphones, radio behavior, Linux/macOS and mobile platforms have not been accepted here. Actual Windows SDK5.23 synthetic playback validates the model, data types, all native rows and cleanup.

```js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const headphones = createHealthApi({
  headphones: brainFlowProfileDevice('enophone'),
}).device('headphones');
await headphones.setup({
  libraryPath,
  source,
  params: { mac_address: pairedAddress },
});

try {
  const result = await headphones.getEeg();
  if (result.status === 'ok') consume(result.data.eeg, result.raw);
} finally {
  await headphones.disconnect();
}
```

`libraryPath` is the absolute installed BoardController path. `source` contains your authorized routing IDs and `transport: 'brainflow'`; its `deviceId` does not select or authenticate the headphones. Pair them in the OS first. Provide the OS Bluetooth identifier expected by the native library as `params.mac_address`. This profile requires it even when `allowDiscovery: true` is supplied: upstream paired-device discovery varies by platform, so it cannot silently select another headset. A `serial_number` is not a substitute. `ip_port` is the native RFCOMM/Bluetooth port (default1), **not an IP server**. Host settings remain passed through under `params` and validated by the native adapter. No acquisition happens at import/factory time; setup opens and starts the session.

## Native outputs and interpretation

Board37/preset0 has7 rows at a nominal250Hz: software/device package number0, EEG1–4, host timestamp5 and marker6. Native electrode labels are `A2,A1,C4,C3`. The EEG getter selects those four rows from the loaded descriptor. The original matrix—including counter, native time and marker—is returned unchanged as `raw`; sample arrays are shared with the semantic projection.

The audited driver parses20-byte records, converts big-endian words, performs integer division by256, then scales using a5V reference, 2^23 denominator, gain100 and1e6 multiplier. These are **SDK-converted electrical values**, not original signed ADC codes or wire bytes. Health-codec does not claim independent validation of that analog conversion, reverse it, calibrate it, apply filters or replace the native values. Row units stay `unknown` by default; a host can label them only with justified metadata. No impedance, signal-quality, contact, battery, audio or device log getter is inferred.

The timestamp is captured by the native host when it receives the first record byte. It is not a device capture clock or certified synchronized UTC. The native code waits for the remaining18 bytes but assumes they arrive in one read; fragmented delivery can discard/misalign data before resynchronization. This implementation does not repair that upstream parser. Delivered rate, physical sample loss and behavior under fragmented Bluetooth delivery require hardware acceptance. `raw.native.droppedSamples` remains `null`; a nominal250Hz descriptor is not evidence of uninterrupted delivery.

The concrete `.api.connection()` is a `BrainFlowSession`: `ready`, `read(0)`, `insertMarker` and `close`. `.api.profile()` provides validated model/rate/channel bindings. `groupBrainFlowProfileBatch` groups the same arrays without copying. Arbitrary device commands/configuration are not exposed; the audited Enophone driver reports configuration unsupported. Markers are software/native-ring events, not asserted hardware triggers.

## Runtime, efficient acquisition and validation

Supply the official SDK5.23+ and its matching `BrainFlowBluetooth` helper/dependencies. The source has Windows, Linux, macOS and Raspberry Pi Bluetooth paths; build options, OS pairing permissions and Linux BlueZ dependencies remain the host's responsibility. This is a Node desktop/gateway route; it does not imply iOS, Android, Capacitor or browser-native Bluetooth Classic support. No SDK binary is shipped, installed at import, or downloaded at runtime. The minimum5.23 floor records the audited release; stricter host floors are preserved.

The shared child process owns native threads, cleanup deadlines, one pending request, ring/frame limits and the existing binary browser gateway. There is no added per-channel polling, automatic reconnection or sample object allocation in JS. A forced process close is reported separately from confirmed native release; it cannot certify physical radio/device shutdown. [BRIDGES.md](../../../BRIDGES.md) explains queue, clock and capacity limits.

See the [source/descriptor inventory](../../../extended-medical-coverage.json), [unit and source-policy tests](../../../../health-codec-node/tests/extended-medical-profiles.test.mjs), [actual synthetic SDK playback](../../../../health-codec-node/tests/extended-medical.native.integration.mjs), and [strict consumer examples](../../../../health-codec-node/tests/extended-medical-types.ts). The pinned BrainFlow5.23 commit is `7994b54b4ee23898456d96446dc7e51ebfa18840`: [Enophone driver](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/enophone/enophone.cpp), [Bluetooth ownership/selection](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/bt_lib_board.cpp), and [official setup](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html#enophone). Live physical validation and an independent fragmentation-safe direct decoder remain outstanding.

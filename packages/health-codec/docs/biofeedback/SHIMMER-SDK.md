# Shimmer3/3R direct SDK adapter

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal setup](#minimal-setup)
- [Data, types and native controls](#data-types-and-native-controls)
- [Lifecycle and bounded work](#lifecycle-and-bounded-work)
- [Validation and source pin](#validation-and-source-pin)

</details>
<!-- end guide navigation -->

`health-codec/local/shimmer` interoperates with a host-supplied official Shimmer
browser SDK and its selected transport. This preserves data that the separate
[BrainFlow Shimmer3 route](SHIMMER.md) omits. It is a new adapter, with no vendor
runtime dependency or copied SDK decoder. Verisense and dock protocols remain
separate work.

## Minimal setup

```js
import { createHealthApi } from 'health-codec/api';
import {
  shimmerDevice,
  createShimmerProjection,
} from 'health-codec/local/shimmer';

// Shimmer3Client and transport come from the host's pinned official Shimmer SDK.
const groups = {
  gyroscope: [{ name: 'GYRO_X', kind: 'raw' }],
  events: [{ name: 'TIMESTAMP', kind: 'raw' }],
};
const sensor = createHealthApi({
  sensor: shimmerDevice(
    {
      model: 'shimmer3',
      transport: 'serial',
      ownership: 'exclusive',
      expectedDeviceId: expectedSdkLabel,
      createClient: () =>
        new Shimmer3Client({ debug: false, transport: selectedTransport }),
      batchFrames: 16,
    },
    groups,
  ),
}).device('sensor');
const project = createShimmerProjection(groups);

try {
  await sensor.start();
  const result = await sensor.getGyroscope();
  if (result.status === 'ok') {
    const sameFrames = project(result.raw);
    consume(sameFrames.gyroscope, sameFrames.events, result.raw);
  }
} finally {
  await sensor.disconnect();
}
```

Choose/pair the device in a user gesture before setup when required. Web Serial
must permit the SPP Bluetooth service class; Shimmer3 needs an injected
transport. Optional `open: (sdk, signal) => sdk.connect(transport)` preserves
the host's exact connection workflow. `expectedDeviceId` binds the emitted SDK
label, **not** an authenticated hardware identity or patient identifier.

For Shimmer3R, use its SDK client, `model:'shimmer3r'`, and the actual BLE/serial
transport. Hardware and firmware versions are read before inquiry, establishing
generation-sensitive layouts and firmware-specific status framing. Hardware
IDs 3/10 bind the two families. Trusted inquiry, exact channel IDs/widths/offsets
and known generation are required. Guessed layouts fail before START.

The SDK can stop acquisition, read calibration/configuration, or restore CRC
mode during connection. Supply a fresh exclusively owned client with unassigned
stream/disconnect callbacks. A client cannot be reused, even after closing.
The SDK's own configuration defaults and platform restrictions still apply.
Shimmer3 RN42 is Classic-only; RN4678 BLE cannot be inferred from SPP support.
A host can inject a Capacitor/native transport, but this adapter does not itself
implement or validate Shimmer on Capacitor, iOS or Android.

## Data, types and native controls

Every raw batch contains its descriptor and complete owned snapshots:

```js
result.raw.frames[0];
// { deviceId, fields:[{name,value,unit,kind}], raw:Uint8Array|null,
//   crcOk:boolean|null, timestampValid:boolean, sequence, extensions }
```

Raw and calibrated fields, status fields, nonfinite values, SDK units, invalid
timestamps, CRC failures, zero values and unknown own data members survive.
Packet bytes are copied when provided; some SDK paths leave `raw:null`.
Model-specific inquiry/configuration members remain in the complete inquiry
and `descriptor.inquiryExtensions`. Class instances become plain snapshots for
the existing HTTP/socket wire encoder; prototype methods remain on the SDK.
This is complete **emitted SDK data**, not a guarantee of complete wire data.

Mappings always specify both `name` and `kind` (`'raw'`, `'cal'`, or null).
The host assigns PPG/ECG/EEG/EMG/EDA semantics from actual sensors/electrodes.
An ADC/ExG label alone does not establish physiology. Mapping keys are `ppg`,
`ecg`, `eeg`, `eog`, `emg`, `eda`, `temperature`, `accelerometer`, `gyroscope`,
`magnetometer`, `pressure` and `events`. Configured getters retain concrete
types; absent fields fail acquisition without switching raw/cal preferences.

`.api.connection().sdk` retains the supplied client's exact native type and
documentation: sensor/rate/range/calibration operations, device/firmware info,
SD/file helpers and diagnostics where that class provides them. These native
methods are not standardized health-codec controls. Do not change configuration
or callback ownership while a common reader is active. Configuration is
re-inquired before each acquisition; field order/name/unit drift during a run
closes it. Native classes can expose additional protocols, but only their
ObjectCluster streaming route is adapted here.

Raw `TIMESTAMP`, SDK unwrapped milliseconds and any SDK `UNIX_TIMESTAMP` are
distinct native fields. A wall-clock anchor is not verified UTC synchronization.
`timestampValid:false` and `crcOk:false` stay visible; `crcOk:null` means not
checked. Local sequence numbers count emitted callbacks; `hardwareLossKnown`
stays false. SDK parser losses, default calibration and omitted/invalid fields
are not repaired or reclassified by health-codec.

## Lifecycle and bounded work

One reader owns the physical stream. A getter returns one fixed-size batch,
then stops; a stream holds acquisition until iteration ends. Read several
groups from that same raw batch using `createShimmerProjection(mapping)`.
Concurrent independent getters are rejected by the shared lease. Projection
caches field indices and references existing fields without numeric copies.

Default batches contain 16 frames; choose 1 for minimum latency (maximum 256).
There is no partial-batch flush timer or idle polling. A stalled device needs
the host's normal read timeout/cancellation. Partial frames at STOP are counted
in `lastStop.discardedPartialFrames`. `lastStop.status:'sdk-resolved'` means
only that the SDK method resolved: Shimmer3's SDK stop can swallow write errors
and drain without a hardware ACK. Rejected stops record `failed` and disconnect.

Each emitted frame is copied once because SDK buffers may be reused.
`maxBatchBytes` defaults to 1 MiB (max 16 MiB), also bounding unresolved callback
credit bytes; maximum 64 pending batches is an additional cap. Common buffers
independently default to four batches/1 MiB via `maxBufferedReadings` and
`maxBufferedBytes`. Frame limits are 256 decoded fields, 4096 raw bytes,
depth 12 / 16384 snapshot nodes; inquiry snapshots are bounded to 256 KiB.
Overflow fails visibly and releases the client without silent ring replacement.

There is no worker, radio access, SDK load or timer at import time. Run the
adapter/SDK in a host worker where its transport permits it; browser permission
and DOM restrictions still apply. Existing DSP workers can filter selected
data independently; no filtering/calibration is implicit in this adapter.

Cancellation detaches callbacks and closes the owner. Noncancelable SDK
pickers/commands are fenced: final disconnect awaits completion, preventing
a late command from reopening a closed session. A command that never settles
can delay cleanup; the host transport must supply suitable timeouts.

## Validation and source pin

Seventeen adapter checks cover ownership, batches, snapshots/wire fidelity,
identity/schema rejection, field drift, capacity, START/STOP uncertainty,
cleanup, cancellation and mapping. Two additional checks run the **actual SDK**
Shimmer3 and Shimmer3R clients with scripted loopback transports: real
handshakes, distinct inquiry layouts, fragmented frames, calibrated/raw fields
and model-specific gyro byte order. These are synthetic protocol sessions,
not physical radio/device acceptance. Strict TypeScript checks use both the
published health-codec declarations and the actual upstream SDK classes.

Validated reference: official SDK 0.5.9 at
[`0f4e5f7186b79de701b9b64d2916dd99db03a6f9`](https://github.com/ShimmerResearch/shimmer-web-sdk/tree/0f4e5f7186b79de701b9b64d2916dd99db03a6f9).
See its [ObjectCluster](https://github.com/ShimmerResearch/shimmer-web-sdk/blob/0f4e5f7186b79de701b9b64d2916dd99db03a6f9/src/core/ObjectCluster.ts),
[schema trust contract](https://github.com/ShimmerResearch/shimmer-web-sdk/blob/0f4e5f7186b79de701b9b64d2916dd99db03a6f9/src/devices/shimmer3r/streamSchema.ts)
and [transport contract](https://github.com/ShimmerResearch/shimmer-web-sdk/blob/0f4e5f7186b79de701b9b64d2916dd99db03a6f9/src/core/transport/types.ts).
The SDK source/build/type tooling remains temporary research material and is
excluded from both packages. [Coverage inventory](../../evidence/coverage/shimmer-coverage.json) tracks
remaining Verisense/dock, independent decoding and physical/platform gates.

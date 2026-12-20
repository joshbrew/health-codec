# Lab Streaming Layer (LSL)

<!-- generated overview -->

[Driver directory](../README.md#streams-and-recordings) · [Guide](../../../BRIDGES.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md) · [Example](../../../RECIPES.md#native-lsl-inlet)

**liblsl inlet/outlet, binary gateway and typed common handle**

Actual native loopback and Windows worker/browser proofs. Physical publishers, cross-host clocks and other platforms need acceptance.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { lslDevice } from "health-codec-node/lsl"
~~~

<!-- end overview -->

Integration ID: `lsl`. [Full guide](../../../BRIDGES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| native | implemented | [native.mjs](../../../../health-codec-node/src/integrations/lsl/native.mjs), [device.mjs](../../../../health-codec-node/src/integrations/lsl/device.mjs) | `health-codec-node`, `health-codec-node/api` |

Common handles: [lslDevice](../../../../health-codec-node/src/integrations/lsl/device.mjs) (`health-codec-node/lsl`). The native tools property is `.api`; common getters/streams remain on the handle. The aggregate `health-codec-node/api` reexports the same factory.

See [selected-backend setup and callbacks](../../../DEVICE-ACCESS.md) for resolver,
UID selection, prerequisites, native clocks, gateway access and cleanup.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Native LSL inlet

Install koffi@3.3.3 on the Node acquisition host. Supply the absolute liblsl path and intended publisher source ID. Select one exact stream. This example labels a host-verified EEG publisher as EEG.

~~~js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { lslDevice, resolveLslStreams } from 'health-codec-node/lsl';

export async function readLsl({
  libraryPath,
  publisherSourceId,
  targetUserId,
  signal,
  onReading,
}) {
  const matches = await resolveLslStreams({
    libraryPath,
    selector: { property: 'source_id', value: publisherSourceId },
  });
  if (matches.length !== 1)
    throw new Error('Select one exact LSL publisher');
  const uid = matches[0].id;
  const health = createHealthApi({
    inlet: lslDevice(['eeg'], { preserveRaw: true }),
  });
  try {
    const inlet = await health.start('inlet', {
      libraryPath,
      selector: { property: 'uid', value: uid },
      source: {
        targetUserId,
        connectionId: crypto.randomUUID(),
        deviceId: uid,
        transport: 'lsl',
      },
      includeXml: true,
      batchSamples: 128,
    });
    await consumeHealthStream(inlet.stream('eeg', { signal }), onReading);
  } finally {
    await health.close();
  }
}
~~~

Native inlets, clock correction and createLslOutlet are available from the same selected import. Outlet pushes use an explicit channel layout and timestamps from the outlet clock. The application chooses its clock-correction policy. Native acquisition executes in an isolated host. [LSL inlet/outlet and clock contract](../../../BRIDGES.md)

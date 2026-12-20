# Lab Streaming Layer (LSL)

<!-- generated overview -->

[Driver directory](../README.md#streams-and-recordings) · [Guide](../../../docs/api/BRIDGES.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md) · [Example](../../../docs/start/RECIPES.md#native-lsl-inlet)

**liblsl inlet/outlet, binary gateway and typed common handle**

Actual native loopback and Windows worker/browser proofs. Physical publishers, cross-host clocks and other platforms need acceptance.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Set up and read once

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

Install liblsl on the Node host. Resolve one publisher, then use its UID as the selector. Only label the stream EEG if the publisher sends EEG. Include `selector`, `libraryPath`, `source` in `setup` (`LslOptions`).

~~~js
import { createHealthApi } from 'health-codec/api';
import { lslDevice } from 'health-codec-node/lsl';

const sensor = lslDevice(['eeg']);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', setup);

  const result = await device.getEeg();

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `lslDevice` |
| --- | --- |
| Read once | `getEeg()` |
| Stream names | `eeg` |
| Commands | `device.command('describe')`, `device.command('clockCorrection')` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

The callback stops after ten readings. To stop earlier, have your Stop button call `await live.stop()`.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To receive batches of 100 samples for up to ten seconds, use this version with numeric data.

~~~js
const recording = device.record('eeg', {
  batchSize: 100,
  onBatch(batch) {
    console.log(batch);
  },
});

const timer = setTimeout(() => recording.stop(), 10_000);
try {
  const end = await recording.done;
  if (end.reason === 'error') throw end.error;
} finally {
  clearTimeout(timer);
}
~~~

Request `describe` through the shared command API.

~~~js
const response = await device.command('describe');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

Integration ID: `lsl`. [Full guide](../../../docs/api/BRIDGES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| native | implemented | [native.mjs](../../../../health-codec-node/src/integrations/lsl/native.mjs), [device.mjs](../../../../health-codec-node/src/integrations/lsl/device.mjs) | `health-codec-node`, `health-codec-node/api` |

Common handles: [lslDevice](../../../../health-codec-node/src/integrations/lsl/device.mjs) (`health-codec-node/lsl`). The native tools property is `.api`; common getters/streams remain on the handle. The aggregate `health-codec-node/api` reexports the same factory.

See [selected-backend setup and callbacks](../../../docs/api/DEVICE-ACCESS.md) for resolver,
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

Native inlets, clock correction and createLslOutlet are available from the same selected import. Outlet pushes use an explicit channel layout and timestamps from the outlet clock. The application chooses its clock-correction policy. Native acquisition executes in an isolated host. [LSL inlet/outlet and clock contract](../../../docs/api/BRIDGES.md)

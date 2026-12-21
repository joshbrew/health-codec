# Connect a device

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](API.md)

<details>
<summary>On this page</summary>

- [Connect a heart-rate strap and show each reading](#connect-a-heart-rate-strap-and-show-each-reading)
- [Pick how you receive data](#pick-how-you-receive-data)
- [Switch devices](#switch-devices)
- [When setup needs help](#when-setup-needs-help)
- [Bootstrap only the selected backend](#bootstrap-only-the-selected-backend)
- [First-class LSL and BrainFlow](#first-class-lsl-and-brainflow)
- [Customize callbacks, mappings and controls](#customize-callbacks-mappings-and-controls)
- [Audit scope](#audit-scope)

</details>
<!-- end guide navigation -->

[Try a recording first](../start/QUICKSTART.md) if you do not have a strap.

A **driver** knows how to talk to one device or service. You give it a name such as `strap`. Calling `health.start('strap', settings)` opens it and gives you an object you can use to read data.

## Connect a heart-rate strap and show each reading

Use a browser that supports [Web Bluetooth](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API). [Install Core](../start/QUICKSTART.md#1-choose-where-to-run-it) and use your app’s bundler. Put two buttons on a page served from localhost or HTTPS.

~~~html
<button id="connect">Connect strap</button>
<button id="stop" disabled>Stop</button>
<output id="pulse">Waiting for a reading</output>
~~~

Add this code to the JavaScript module for that page. The browser opens the device picker when you click **Connect strap**.

~~~js
import { createHealthApi } from 'health-codec/api';
import { heartRateDevice } from 'health-codec/api/local/heart-rate';

const connect = document.querySelector('#connect');
const stop = document.querySelector('#stop');
const pulse = document.querySelector('#pulse');

connect.onclick = async () => {
  connect.disabled = true;
  const health = createHealthApi({ strap: heartRateDevice() });

  try {
    const strap = await health.start('strap', {
      targetUserId: 'demo',
      connectionId: crypto.randomUUID(),
    });

    const live = strap.subscribe('heartRate', (reading) => {
      pulse.value = reading.hr + ' beats per minute';
    });

    stop.disabled = false;
    stop.onclick = () => live.stop();

    const end = await live.done;
    pulse.value = end.reason === 'error' ? 'Reading failed' : 'Stopped';
  } catch (error) {
    pulse.value = 'Could not connect';
    console.error(error);
  } finally {
    stop.disabled = true;
    stop.onclick = null;
    await health.close();
    connect.disabled = false;
  }
};
~~~

Wear the strap and select it in the picker. Each update replaces the number on the page. Click **Stop** to disconnect. You can then connect again.

Replace `'demo'` with your app’s ID for the wearer. Generate a new `connectionId` for each session.

## Pick how you receive data

Use one reader at a time unless your driver supports independent streams.

| If you want to… | Use |
| --- | --- |
| Read once | [`await strap.getHeartRate()`](API.md#read-one-value) |
| Display every reading | [`strap.subscribe('heartRate', showPulse)`](RECORDING.md#show-each-reading) |
| Collect a batch or draw a chart | [`strap.record('heartRate')`](RECORDING.md#wait-for-a-batch) |
| Save every message with its original data | [`strap.stream('heartRate')`](API.md#read-a-stream-yourself) |

The callback receives a measurement directly, so you use `reading.hr`. A single read also reports success or failure. Check `result.status` first, then use `result.data.heartRate.hr`.

## Switch devices

1. Copy the import and settings from the new [driver page](../../src/integrations/README.md).
2. Give the driver a name in `createHealthApi`. Use that same name in `health.start`.
3. Check the enabled names before choosing what to read. Firmware and permissions can still limit access.

~~~js
const available = strap.capabilities();

console.log(available.read); // What you can request once
console.log(available.stream); // What you can subscribe to
console.log(available.commands); // Controls this driver offers
~~~

To disconnect just this strap, use `await strap.disconnect()`. To close everything registered with `health`, use `await health.close()`.

## When setup needs help

`start` returns a ready device or throws. If you need to show a sign-in link or request permission, check `error.action` on a `HealthStartError`. Use `device.setup(settings)` when you prefer a returned status.

| Setup result | Next step |
| --- | --- |
| `ready` | Read data. |
| `action-required` | Follow the driver’s instructions for the action, such as approving permissions or completing sign-in. |
| Other status | Check the [failure table](API.md#bounds-failures-and-authorization). |

Starting a ready device reuses its connection. Disconnect before changing settings. Two calls with the same settings object can share setup while it is in progress. A conflicting request returns `busy`.

## Bootstrap only the selected backend

A **backend** is the extra software a driver needs to reach its source. Start with the [driver’s install command](../../src/integrations/README.md). The Core archive includes the JavaScript drivers. Use a driver’s specific import path to keep unrelated code out of your app.

| Source | What you need |
| --- | --- |
| Browser Bluetooth or serial | Core, a compatible browser and a user click to open the picker |
| Phone health records | [HealthKit or Health Connect](HEALTH-ORIGINS.md) and the user’s permission |
| A recording | A [file reader](../files/FILES.md) and access to the file |
| A cloud account | A [trusted server](CLOUD.md) to handle tokens and polling |
| LSL or BrainFlow | [Node and the native library](#first-class-lsl-and-brainflow) on the computer connected to the source |
| A browser using a remote device | A [server](SERVER.md) or [streaming gateway](BRIDGES.md#browser-gateway-and-worker) with permission to use that device |

See [installation details](../start/BACKENDS.md) for optional packages and how to check for them. Importing a driver never installs a native library.

### One-source recipes

- [Bluetooth heart rate](../../examples/one-bluetooth-device.mjs) takes a user ID, callback and cancellation signal. Call it from your Connect button.
- [EDF file](../../examples/one-edf-recording.mjs) takes file bytes or a `Blob`, a signal index and the exact channel label. It calls your function once per record.

<details>
<summary>Serve one LSL or BrainFlow stream to a browser</summary>

Install Core and the Node package in the host app. Check the native library path first.

~~~sh
node node_modules/health-codec-node/examples/one-device-gateway.mjs --check lsl <absolute-library-path>
~~~

Use `brainflow` in place of `lsl` for the synthetic board. The check prints missing package commands and checks whether the file exists.

Set the following environment variables on the host.

| Variable | Value |
| --- | --- |
| `HEALTH_CODEC_GATEWAY_TOKEN` | A random secret of at least 32 characters |
| `HEALTH_CODEC_GATEWAY_ORIGIN` | The exact origin of the browser app |
| `HEALTH_CODEC_TARGET_USER` | The authorized user ID for LSL |

Replace `--check lsl <absolute-library-path>` with `--serve lsl <absolute-library-path> <uid>` to serve the selected publisher. Use the printed URL and stream ID in the client. Pass the token privately. Stop the server with Ctrl+C.

```js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { gatewayDevice } from 'health-codec/api/bridges';

const health = createHealthApi({ inlet: gatewayDevice(['eeg']) });

try {
  const inlet = await health.start('inlet', {
    url,
    token,
    streamId: 'selected',
  });
  await consumeHealthStream(inlet.stream('eeg', { signal }), onReading);
} finally {
  await health.close();
}
```

Use the `eeg` label for the synthetic BrainFlow board or an LSL stream whose
semantic role the host has verified. The LSL recipe uses its exact UID.

</details>

## First-class LSL and BrainFlow

Choose [LSL](../../src/integrations/lsl/README.md) if another app is already publishing the signal. Choose [BrainFlow](../../src/integrations/brainflow/README.md) to start a board directly. Both examples run on the Node host.

### Read an LSL publisher

Supply the path to liblsl, the publisher’s source ID, the authorized source details and a function named `onReading`.

```ts
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { lslDevice, resolveLslStreams } from 'health-codec-node/lsl';

const streams = await resolveLslStreams({
  libraryPath: liblslPath,
  selector: { property: 'source_id', value: chosenPublisher },
});
if (streams.length !== 1) throw new Error('Choose one exact LSL stream');
const health = createHealthApi({
  inlet: lslDevice(['eeg'], { emptyPollMs: 10 }),
});

try {
  const inlet = await health.start('inlet', {
    libraryPath: liblslPath,
    source: authorizedSource,
    selector: { property: 'uid', value: streams[0].id },
    includeXml: true,
    batchSamples: 128,
  });
  await consumeHealthStream(inlet.stream('eeg'), onReading);
} finally {
  await health.close();
}
```

The publisher must actually send EEG. Check its metadata before assigning the `eeg` label. `command('describe')` gives the stream details. `command('clockCorrection')` reports the clock offset and leaves the original times intact.

### Read a BrainFlow board

Use the [board profiles](../eeg/BRAINFLOW-PROFILES.md) for known models. If you select rows yourself, check the board’s channel list. This example assumes EEG on preset 0 and motion on preset 1.

```ts
import { createHealthApi } from 'health-codec/api';
import { brainFlowDevice } from 'health-codec-node/brainflow';

const health = createHealthApi({
  board: brainFlowDevice({
    eeg: { preset: 0, channels: knownEegRows },
    accelerometer: { preset: 1, channels: knownMotionRows },
  }),
});

try {
  const board = await health.start('board', {
    libraryPath: boardControllerPath,
    source: authorizedSource,
    boardId: selectedBoardId,
    params: selectedBoardParams,
    presets: [0, 1],
  });

  const reading = await board.getEeg();

  if (reading.status === 'ok') {
    console.log(reading.data.eeg);
  }
} finally {
  await health.close();
}
```

The presets can have different clocks and sample rates. The Node host runs native calls in separate processes. A device can keep collecting while your callback is busy. Check the driver’s buffer limits and loss counters in the [bridge reference](BRIDGES.md).

## Customize callbacks, mappings and controls

| Tool | When to use it |
| --- | --- |
| `subscribe` | Receive each decoded value. Return `false` to stop. |
| `consumeHealthStream(stream, onReading)` | See every result, including failures. The next read waits for your callback. |
| `device.command(name, input)` | Run a control with the shared permissions and time limits. Remote servers must allow each command. |
| `device.api` | Access the local driver’s own client or methods. Native calls follow that client’s permissions and limits. |

For example, here is how to insert a software marker on a connected BrainFlow board.

~~~js
const marker = await board.command('insertMarker', {
  value: 12,
  preset: 0,
});

if (marker.status !== 'ok') {
  console.error(marker.status);
}
~~~

<details>
<summary>Sharing a stream and writing a custom driver</summary>

If a chart and a file writer need the same message, read once and send that message to both. Use `Promise.all` inside your callback if the two tasks can run together. Two readers on one connection can consume different messages or receive `busy`.

Pass a cancellation signal to `device.stream(metric, { ...request, signal })` where supported. Your callback must cancel its own work. Wait for cleanup to finish before starting another reader. Some drivers expose a receipt as `device.api.lastCloseResult`.

- [`defineHealthDevice`](API.md#lifecycle-and-plug-ins) lets you implement setup, getters, streams and controls.
- `pullDevice` reads on demand. Give independent readers different `readerKey` values.
- Import `callbackDevice` from `health-codec/api/callback` for a source that sends its own updates. Handle rejected pushes when its buffer fills.
- `gatewayDevice` connects a browser worker to one stream on the host.

Keep existing commands when extending the device. Use `commands: { ...definition.commands, myOperation }`.

</details>

## Audit scope

Run `npm run check` from the repository root to check the documentation examples, driver types, simulated streams and separate imports. For hardware and account testing, see [support by device](../reference/SUPPORT.md).

<details>
<summary>Recorded performance measurements</summary>

Reference run on Windows x64 with Node 22.18.0, using 4,096 batches of 128 samples per workload.

| Workload | Rows per batch | Median channel values/s | Peak RSS |
| --- | ---: | ---: | ---: |
| EEG filter chain | 8 | 24.4 million | 46.3 MiB |
| Native bridge encode and decode | 16 | 48.4 million | 47.6 MiB |

The bridge fixture encoded to 18,616 bytes per batch. The offline suite also
checks the queue budget independently of machine speed. A sustained 2,048-batch
producer retains exactly one 2 KiB batch while an awaited callback owns it and
releases that credit at stop. These baselines measure local software workloads.

</details>

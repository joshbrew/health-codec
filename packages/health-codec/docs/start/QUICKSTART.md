# Start here

[Run an offline example](../../examples/README.md) · [What changes by device](../../examples/README.md#what-changes-when-you-switch-devices) · [All guides](../README.md)

## Build the local packages

Use Node.js 22.18 or newer and npm. If you already have the release archives,
skip the build. Otherwise run these commands once in the repository root.

~~~sh
npm run setup
npm run build
npm run release:local
~~~

Open your [driver page](../../src/integrations/README.md) and run its install
command in the app that will use it. The paths assume the app has a copy of
the repository's `release/` folder. Use an ES module, such as a `.mjs` file
for Node or a browser module with a bundler. Browser pairing requires a user
action. A backend or phone bridge runs in its own host.

## Choose a device

Choose a [driver](../reference/DEVICE-ACCESS-COVERAGE.md), give it a name and start it.
Once connected, choose how you want to receive data.

| I want to… | Use |
| --- | --- |
| Get one reading | `await strap.getHeartRate()` |
| Show each new reading | [`strap.subscribe('heartRate', showHeartRate)`](#a-local-browser-device) |
| Wait for 100 samples per channel | [`await recording.getBatch(100)`](../api/RECORDING.md#wait-for-a-batch) |
| Keep recent samples in memory | [`board.record('eeg')`](../api/RECORDING.md#read-without-opening-another-device-stream) |
| Receive 100 samples at a time | [`board.record('eeg', { batchSize: 100, onBatch })`](../api/RECORDING.md#collect-samples-in-batches) |
| Compare two signals over the same five seconds | [`readHealthWindow`](../api/RECORDING.md#compare-signals-with-different-sample-rates) |

## A local browser device

Call `startListening` from a Connect button in a browser with Web Bluetooth.
Pass the current user's ID. The browser asks them to choose a strap.

```js
import { createHealthApi } from 'health-codec/api';
import { heartRateDevice } from 'health-codec/api/local/heart-rate';

const health = createHealthApi({ strap: heartRateDevice() });

function showHeartRate(measurement) {
  console.log(measurement.hr, 'beats per minute');
}

async function startListening(targetUserId) {
  const strap = await health.start('strap', {
    targetUserId,
    connectionId: crypto.randomUUID(),
  });

  return strap.subscribe('heartRate', showHeartRate);
}
```

Keep the subscription returned by `const live = await startListening(userId)`.
When the user clicks Stop, call `await live.stop()`, then `await health.close()`.

See [raw readings, errors and stop events](../api/RECORDING.md#handle-errors-and-stops)
or [device setup and customization](../api/DEVICE-ACCESS.md) for more control.

## A remote device or cloud service

```js
import { connectHealthServer } from 'health-codec/api/remote';

const health = await connectHealthServer(serverUrl, { token });

const device = await health.start('ring');

try {
  await consume(await device.getSleep(query));
} finally {
  await health.close();
}
```

An `http:`/`https:` URL selects HTTP; `ws:`/`wss:` selects sockets. This does not probe alternate transports or reconnect silently. Existing custom transports still work: `connectHealthServer(yourTransport)`.

Remote startup is **one request**. An already ready device is reused on the host without repeating setup or login mapping. Capability hints come from the authenticated handshake, without extra requests; actual reads/commands still check current authorization. The [server guide](../api/SERVER.md) shows the few-line host registry, worker-hosted demo and existing-server adapters. Account secrets, native SDK paths and physical-device selection stay in that registry.

## Same stream loop, native data intact

```js
const device = await health.start('board');

try {
  for await (const reading of device.stream('eeg', nativeSettings)) {
    await consume(reading);
    if (finished) break;
  }
} finally {
  await health.close();
}
```

Each `next()` requests one batch; awaiting `consume` naturally slows demand. Stream settings cross the remote connection once when opening, rather than with every pull. Native acquisition rings may continue filling independently; their queue/overwrite diagnostics remain authoritative. Normal iterator return leaves the device ready until explicit disconnect or its native idle lease expires.

Common readings preserve `{status, source, receivedTimeMs, data:{eeg:…}, raw, standard?}`. `raw` is the unchanged adapter response; `data` may be its native structure or a justified adapter projection. `standard` is optional. No universal PPG channel order, EEG unit, sleep stage model or timestamp meaning is invented. Use `getData({sleep:sleepQuery, heartRate:hrQuery})` for grouped native results with a separate result/failure per metric.

## Full access without a giant common schema

Local handles retain `.api`, with all the adapter's exact native methods and editor hints. For source-specific calls that should use the common authorization, deadlines and lifecycle, use typed commands:

```js
const board = await health.start('board', boardSetup); // boardSetup is local only.
const described = await board.command('describe');
const marked = await board.command('insertMarker', {
  value: 12,
  preset: 0,
});
```

The native BrainFlow adapter supplies `describe` and `insertMarker`; LSL supplies `describe` and `clockCorrection`. Marker insertion is an explicit software marker, not a hardware trigger. Clock correction returns evidence and never changes original sample timestamps. Command results are `{status:'ok', source, receivedTimeMs, data:nativeResult}` or a common failure; native fields such as `status` remain inside `data` unchanged.

Add your own operation with the same plain object pattern:

```ts
const definition = defineHealthDevice({
  ...existingDevice,
  commands: {
    inspect: (
      request: YourRequest,
      context: HealthOperationContext<YourSession>,
    ) => context.session.inspect(request),
  },
});
```

Local commands preserve method binding and exact request/output types. Direct `.api` access retains the native client's own policy and bypasses facade limits; commands use those limits. A remote host must explicitly allow each command in `exposeHealthDevice(device, setup, {commands:['inspect']})`. It does not expose SDK clients, arbitrary native paths or private commands. `capabilities().commands` reports the allowed names. Host-specific methods can therefore remain rich without being forced into a fake universal metric.

## Setup and backend differences

| Source | What `start` does | What remains source-specific |
| --- | --- | --- |
| Browser Bluetooth/serial | Runs its chooser/connection workflow | User gesture, selected device, GATT/serial settings, firmware |
| Native/Capacitor history | Runs its configured native setup | Platform permissions, supported history types, OS limits |
| Node BrainFlow/LSL | Opens the explicitly configured native session | Library path, board/presets, stream selector, native clocks |
| Already configured cloud client | Activates the provided client | OAuth grants, token storage/refresh, account targeting, provider quotas |
| Hosted source | Starts/reuses its configured host workflow | Host authorization, secret lookup, server command allowlist |

`start()` returns the same usable handle; it does not sample data or schedule polling. Repeated starts with the same in-flight request object share setup. A conflicting in-flight request returns `busy`. Once ready, start reuses the session: change configuration through explicit source controls or disconnect before starting with new configuration. A device still closing cannot be reopened through start.

For a login or chooser challenge, `HealthStartError` carries `result`, `code:'workflow'` and `action`. The explicit `device.setup()` API remains available when an application wants to handle readiness/challenges as values, or needs the native session locally. Complete the source's `beginLogin`/`completeLogin`/`refreshToken` workflow as appropriate; none of these are guessed or run as a side effect of a data read.

`AbortSignal` stays a control handle rather than serialized sensor data. A remote batch combines its metric query cancellation signals into cancellation of the whole network request/session. This differs from independent local per-metric cancellation; call separate getters if you need separate remote requests. Ordinary native fields named `signal` remain untouched. Command/stream operations on one native SDK may be mutually exclusive: a pending SDK call returns a bounded busy failure rather than creating an unbounded queue.

Exact native types and validation limits are in [API.md](../api/API.md), [LOCAL-API.md](../api/LOCAL-API.md), [BRIDGES.md](../api/BRIDGES.md) and each [integration folder](../reference/INTEGRATIONS.md). Choosing one source's typed handle does not grant another source's methods, data or permissions.

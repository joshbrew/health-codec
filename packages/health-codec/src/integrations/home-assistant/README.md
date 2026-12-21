# Home Assistant

<!-- generated overview -->

[All drivers](../README.md) / [Environment and home automation](../README.md#environment-and-home-automation) · [Detailed guide](../../../docs/environment/HOME-ASSISTANT.md) · [API reference and types](#api-reference-and-types)

**Watch a sensor change or look up earlier readings.** Connect to your Home Assistant server, authorize the app and select the entity IDs.

**External resources** · [Home Assistant WebSocket API](https://contributors.home-assistant.io/core/internals/websocket-api/)

<details>
<summary>Supported formats and testing limits</summary>

Selected WebSocket live/current and HTTP history/logbook

Real local HTTP/WebSocket and worker/package proofs. Actual HA server, grants and entities pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Your selected channels](#setup) | Live state feed · Core | Read, subscribe, save messages |
| [Your selected channels](#option-1) | Host query · Core | Request records |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Choose a reading · Live state feed · `homeAssistantDevice`

#### Setup

[Find the connection settings and examples](../../../docs/environment/HOME-ASSISTANT.md).

| Pass in | Where it comes from |
| --- | --- |
| `bindings` | Match your actual sensor IDs to the readings you want. |
| `input` | The data or connection your app gives the driver. Include `targetUserId`, `connectionId`, `url`. |
| `setup` | The value passed to the connection function when the driver starts. `HomeAssistantSetup`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ bindings, input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { homeAssistantDevice } from 'health-codec/local/home-assistant';

export async function runSensor({ bindings, input, setup, metric, request }) {
  const sensor = homeAssistantDevice(bindings, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    if (metric === undefined) {
      console.log(device.capabilities());
      return;
    }

    // Start task
    if (!device.capabilities().read.includes(metric)) {
      throw new Error('Choose a metric registered for this device');
    }

    const result = await device.read(metric, request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the names your setup enabled. This first call closes after listing the names.

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ bindings, input, setup, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Map entity IDs to metrics. Preserve entityId, state, status and unit. Treat unavailable or unknown states as missing data.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `snapshot`, `entity`, `currentUser`, `getConfig`, `getStates`, `getServices`, `ping`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Inspect the active mapping

Use the returned names when choosing a metric. This prints the available operations and the fields in one successful response.

~~~js
console.log(device.capabilities());
const item = await device.read(metric, request);
if (item.status !== 'ok') throw item;
const value = Object.values(item.data)[0];
console.log(value && typeof value === 'object' ? Object.keys(value) : value);
~~~

#### Subscribe to readings

Choose `metric` from the active stream list. Use the driver’s query as `request`, or `undefined` if none is required. The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(
  metric,
  (data) => {
    console.log(data);
    return ++count < 10;
  },
  request,
);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

const pending = [];
let count = 0;

try {
  for await (const reading of device.stream(metric, request)) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 4) {
      await saveBatch(pending.splice(0));
    }
    if (++count === 10) break;
  }
} finally {
  if (pending.length) await saveBatch(pending.splice(0));
}
~~~

#### Handle events and stops

Check `device.capabilities().stream.includes('events')` before selecting a device event feed. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(metric, {
  onData(data, reading) {
    console.log(reading.receivedTimeMs, data);
    return ++count < 10;
  },
  onError(error) {
    console.error(error);
  },
  onStop(end) {
    console.log(end.reason);
  },
}, request);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `homeAssistantDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Host query · Core · homeAssistantRestDevice</summary>

### Choose a reading · Host query · `homeAssistantRestDevice`

#### Setup

[Find the connection settings and examples](../../../docs/environment/HOME-ASSISTANT.md).

| Pass in | Where it comes from |
| --- | --- |
| `bindings` | Match your actual sensor IDs to the readings you want. |
| `input` | The data or connection your app gives the driver. Include `targetUserId`, `connectionId`, `url`. |
| `setup` | The value passed to the connection function when the driver starts. `HomeAssistantRestSetup`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ bindings, input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  homeAssistantRestDevice,
} from 'health-codec/local/home-assistant/rest';

export async function runSensor({ bindings, input, setup, metric, request }) {
  const sensor = homeAssistantRestDevice(bindings, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    if (metric === undefined) {
      console.log(device.capabilities());
      return;
    }

    // Start task
    if (!device.capabilities().read.includes(metric)) {
      throw new Error('Choose a metric registered for this device');
    }

    const result = await device.read(metric, request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the names your setup enabled. This first call closes after listing the names.

Pick a name from `read` for one reading. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ bindings, input, setup, metric, request })`.

**No data?** Check the selected source and permissions. Print `device.capabilities()` inside the task to see which requests are available.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value.

Map entity IDs to metrics. Preserve entityId, state, status and unit. Treat unavailable or unknown states as missing data.

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection` |
| `device.api.connection()` | `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Inspect the active mapping

Use the returned names when choosing a metric. This prints the available operations and the fields in one successful response.

~~~js
console.log(device.capabilities());
const item = await device.read(metric, request);
if (item.status !== 'ok') throw item;
const value = Object.values(item.data)[0];
console.log(value && typeof value === 'object' ? Object.keys(value) : value);
~~~

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.read(metric, request);
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `homeAssistantRestDevice`](#api-2)

</details>

<!-- end overview -->

[integration.json](integration.json) owns the route and canonical factory. [Setup,types and exact scope](../../../docs/environment/HOME-ASSISTANT.md).

The optional `health-codec/local/home-assistant` entry owns WebSocket auth,selected `subscribe_entities` cache reconstruction and native read tools. It shares the canonical callback and common API runtime. No HA installation,SDK,Node backend,HTTP poller or other device profile is imported.

The separate `health-codec/local/home-assistant/rest` entry owns bounded native HTTP/current/history/logbook reads and explicit auth grants. It reuses the canonical common API without loading the WebSocket/callback runtime. [REST setup](../../../docs/environment/HOME-ASSISTANT-REST.md).

Source contract/provenance: [source.json](source.json), [rest-source.json](rest-source.json), [final-source.json](final-source.json), [NOTICE](NOTICE). Selected read baseline3/3 complete;[final route/permission/deployment review](../../../docs/environment/HOME-ASSISTANT-FINAL.md). Live HA/accounts/devices are priority1,last. Next:ESPHome.

<!-- generated driver guide -->

## Home Assistant

<img src="../../../assets/icons/websocket.svg" width="22" height="22" alt="WebSocket protocol"> **Priority10 / selected review3/3 complete:** filtered native live entity access plus [separate optional REST/current/history/logbook/auth](../../../docs/environment/HOME-ASSISTANT-REST.md). [Final route,permission and deployment matrix](../../../docs/environment/HOME-ASSISTANT-FINAL.md). Actual HA installations/accounts remain priority1,last. Next:ESPHome.

```ts
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { homeAssistantDevice } from 'health-codec/local/home-assistant';

const home = createHealthApi({
  home: homeAssistantDevice(
    {
      heartRate: 'sensor.alice_heart_rate',
      temperature: 'sensor.bedroom_temperature',
    },
    { url: 'https://ha.example', targetUserId, connectionId },
  ),
}).device('home');

await home.start({ accessToken: () => credentials.currentAccessToken() });
const latest = await home.getHeartRate();
if (latest.status === 'ok') console.log(latest.data.heartRate, latest.raw);
await consumeHealthStream(home.stream('temperature'), async (reading) => {
  await saveReading(reading); // awaited;return false to stop this reader
});
await home.disconnect();
```

Choose only this entry. Browser/module-worker and Node 22+ native WebSocket work without an additional runtime package. An explicit `socketFactory(url)` can provide another compatible client; its complete inferred native type is retained at `home.api.connection().socket`. The host owns that factory's dependencies. Construction and imports make no connections. `.start` opens one owned socket, authenticates, optionally verifies `expectedUserId`, then subscribes to exactly the mapped entity IDs. It waits for both success acknowledgement and the initial snapshot. Token providers are called once per start; no hidden refresh, reconnect, poll or heartbeat loop is installed.

For LAN plaintext use an explicit private/loopback/`.local` URL and `allowInsecureLocal:true`. TLS is the default. Userinfo, query credentials, fragments, non-WebSocket protocols and public plaintext hosts reject. A base prefix is retained: `https://ha.example/hass/` becomes `wss://ha.example/hass/api/websocket`. HTTPS pages may block insecure WebSockets; use WSS or an explicitly selected trusted local gateway. Browser mixed-content/CSP/private-network policies and server authentication still apply.

## Setup and identity

Create an HA long-lived access token in the account's profile Security area or supply a host-owned access-token provider from an approved OAuth flow. A missing token yields a common `action-required` token hint. Supplying a configured factory token and a setup token together rejects; setup cannot change the server or entity bindings. Tokens are sent only in the native auth frame, never appended to URLs, returned in samples or included in adapter errors. The original socket is an explicit privileged native escape hatch; do not log its auth traffic.

`expectedUserId` optionally pins `auth/current_user.id` **before** entity subscription. HA's own permissions determine readable states. A missing/hidden entity is `not-present`; the adapter cannot infer whether it is absent, disabled, unavailable to that user or unauthorized. `targetUserId` is the application's fixed participant label, not proof that an HA account or an entity belongs to a patient. The host must authorize that mapping. HA attributes/context can contain sensitive location or native user identifiers; they are preserved for authorized callers rather than silently logged.

## Data and native tools

Only explicitly mapped common getters are typed, plus `getProfile` and `getEvents`. Mapping `heartRate` does not create `getEeg`. A host may bind any common metric, including a waveform-labelled metric, but this only exposes its native HA state/attributes:it does not decode or certify an EEG/PPG waveform. HA state strings retain `unknown`, `unavailable`, empty text and nonnumeric values. Strict finite decimal/exponent text has an optional numeric `value`; zero and negative zero remain valid. Unit text comes only from native `unit_of_measurement`, with no default, conversion or clinical interpretation. `HomeAssistantValue` is a separate HA projection; native state/attributes/context remain in `raw`.

Getters immediately return the latest selected cache and can be repeated independently across metrics. A getter's `raw` is the corresponding `HomeAssistantObservation`, with exact `frame.text`, parsed `frame.message`, expanded native view and original host `receivedTimeMs`. The compressed wire's `lc`/`lu` seconds are retained as numbers, including fractions; receipt time is separate. A delta with `lc` and no `lu` sets both to `lc`; context-ID-only deltas retain earlier parent/user IDs; explicit nulls and attribute removals are applied. No invented acquisition timestamp or unit is added. Raw initial/delta payloads remain unedited.

Streams first emit `kind:'cache-replay'`, then relevant changes. Their `raw` is a `HomeAssistantBatch`; the batch can contain changes for other explicitly selected entities from the same frame. Each observation retains its own frame/receipt, so an unrelated update does not refresh its timestamp. Removed entities remain explicit `removed`; a subsequent native addition restores them. `getProfile`/`getEvents` return the selected cache, not a permission-expanding account/location query. `events` streams deliver selected entity-change batches, not HA's unfiltered event bus or historical logbook.

`.api.connection()` exposes typed `currentUser()`, `getConfig()`, `getStates()`, `getServices()`, `ping()`, `entity(id)`, `snapshot()`, `source`, `serverVersion`, `closeResult`, and the original `socket`. Native read commands are explicit and permission-scoped; `getStates` returns all states permitted by the HA principal, while the common cache remains limited to host bindings. Expected native context/config/service/credential/MFA/state shapes are typed and validated. Unknown response fields remain in the original object. Native `getStates` ISO text and compressed numeric seconds remain distinct. No service actuation, template execution, event firing or admin command wrapper is advertised in this read baseline. Raw socket commands are host responsibility and must not collide with the adapter's IDs or subscription lifecycle.

## Ownership,bounds and efficiency

One socket per setup is owned and closed by this adapter. Independent handles can use the same server. Common streams use the existing canonical callback bridge:one reader per session, awaited callback credit, bounded buffering and deterministic cancellation. Getter-only usage updates the selected cache without queuing stream history. Push-only WebSocket cannot pause the HA producer; overflow closes with a sanitized error instead of dropping diffs and leaving an invalid cache. The direct `connectHomeAssistant(options,{push,fail})` route supports custom callbacks; initial state is available through `snapshot()` when connect resolves, then `push` receives live updates. An optional synchronous `filter(batch)` predicate runs before asynchronous push credit; it only controls delivery, the selected cache still updates. Awaitable push callbacks are bounded too. `fail` receives sanitized protocol/transport/capacity/lifetime errors.

Defaults:1..256 unique entity IDs; 1 MiB text frame (max 16 MiB), 16,384 JSON nodes, 24 nested levels; 8 MiB retained cache (max 64 MiB); eight pending native requests (max 64), four asynchronous push callbacks (max 64, aggregate retained bytes also bounded by `maxCacheBytes`); 10s token/auth/initial/request deadlines; 2s close deadline. Configure `maxMessageBytes`, `maxCacheBytes`, `maxPendingRequests`, `maxPendingBatches`, `operationTimeoutMs`, `closeTimeoutMs` explicitly. The common bridge adds default four readings/1 MiB; set `maxBufferedReadings`/`maxBufferedBytes` for selected larger workloads. Accounting includes expanded attributes accumulated across diffs and shared native frames. Maps are bounded to the selected set; no all-house discovery occurs unless a native caller explicitly requests it. Work runs where imported; browser workers or the optional existing Node server worker can isolate it without another backend.

Disconnect stops sample callbacks, rejects pending commands, requests unsubscribe for the exact subscription and closes the owned socket. Missing unsubscribe ACK still triggers native socket close at the deadline. `.api.lastCloseResult` records `{forced,socketClosed,unsubscribeAcknowledged}`. A forced receipt means physical socket closure was not confirmed; listeners/cache are released and late messages cannot change the session. Startup failures have the same cleanup receipt on `HomeAssistantError.closeResult`. Errors omit native server text, URLs, tokens and samples. `bufferStats()` exposes only canonical flow counters. Signal abort/request timeout terminates acquisition; there is no silent retry or token fallback.

## Optional existing server

```ts
// Your selected module exports createDevices();the host supplies its own credentials.
export function createDevices() {
  return {
    home: {
      setup: {},
      device: homeAssistantDevice(bindings, {
        url,
        accessToken: () => secrets.currentToken(),
        targetUserId,
        connectionId,
      }),
    },
  };
}
```

Use the existing authenticated `health-codec-node` demo/server worker or register the same definition with your own HTTP/socket handlers. Only the host that chooses the Node package loads that backend. Read results and raw frames use the canonical wire format. See [server guide](../../../../health-codec-node/README.md); the focused server fixture proves the selected cached reads with no actuation allowlist. Device credentials stay in the server module/secret provider, not an arbitrary remote setup payload.

## Evidence and remaining work

Reviewed primary protocol:[official WebSocket API](https://contributors.home-assistant.io/core/internals/websocket-api/) and pinned [Core2026.10.0 commands](https://github.com/home-assistant/core/blob/2026.10.0/homeassistant/components/websocket_api/commands.py), [diff codec](https://github.com/home-assistant/core/blob/2026.10.0/homeassistant/components/websocket_api/messages.py), [compressed state](https://github.com/home-assistant/core/blob/2026.10.0/homeassistant/core.py), [native user command](https://github.com/home-assistant/core/blob/2026.10.0/homeassistant/components/auth/__init__.py). No HA source/runtime is bundled; [provenance](source.json) and [audit](../../../evidence/audits/home-assistant-audit.json).

Focused checks cover fake-wire failure injection, strict consumer hints, actual Node/browser-worker WebSockets against an independent protocol peer, canonical authenticated HTTP worker, isolated offline core-only install and selected browser bundle. Those are software proofs, not acceptance of an installed Home Assistant server, production reverse proxy or real medical device. [Step 2 is implemented](../../../docs/environment/HOME-ASSISTANT-REST.md) as a separate optional REST historical/state/logbook/auth import. [Step 3 is complete](../../../docs/environment/HOME-ASSISTANT-FINAL.md):permissions, source/device ownership, deployment and final route limits are recorded; next:ESPHome. Priority 1 retains live accounts, actual device semantics, TLS/certificates, Origin/CSP/private-network and sustained reconnect/recovery acceptance.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Live state feed · Core · homeAssistantDevice

`health-codec/local/home-assistant` · [Type declarations](../../../dist/local/home-assistant.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `homeAssistantDevice(bindings, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `HomeAssistantSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `snapshot`, `entity`, `currentUser`, `getConfig`, `getStates`, `getServices`, `ping`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof homeAssistantDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  bindings: Parameters<typeof homeAssistantDevice>[0];
  input: Parameters<typeof homeAssistantDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ bindings, input, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof homeAssistantDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Your selected channels · Host query · Core · homeAssistantRestDevice</summary>

`health-codec/local/home-assistant/rest` · [Type declarations](../../../dist/local/home-assistant/rest.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `homeAssistantRestDevice(bindings, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `HomeAssistantRestSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.api` | Driver members · `connection` |
| `device.api.connection()` | Connection members · `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof homeAssistantRestDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  bindings: Parameters<typeof homeAssistantRestDevice>[0];
  input: Parameters<typeof homeAssistantRestDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ bindings, input, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof homeAssistantRestDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
~~~

</details>

[Back to Environment and home automation](../README.md#environment-and-home-automation) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

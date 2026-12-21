# ESPHome

<!-- generated overview -->

[All drivers](../README.md) / [Environment and home automation](../README.md#environment-and-home-automation) · [Detailed guide](../../../docs/environment/ESPHOME.md) · [API reference and types](#api-reference-and-types)

**Check a home sensor or listen for changes.** Select the device address and entities. Choose its web interface or the compatible native connection.

**External resources** · [Native API definition](https://github.com/esphome/esphome/blob/2026.10.1/esphome/components/api/api.proto)

<details>
<summary>Supported formats and testing limits</summary>

Selected HTTP/SSE plus optional native TCP/Noise

Independent codecs, real protocol peers, browser/worker/HTTP and offline package proofs. Actual firmware/device acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Your selected channels](#setup) | Host query · Core | Request records |
| [Your selected channels](#option-1) | Live state feed · Core | Read, subscribe, save messages |
| [Your selected channels](#option-2) | Live state feed · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Save a response](#save-a-response)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

### Choose a reading · Host query · `esphomeWebDevice`

#### Setup

[Find the connection settings and examples](../../../docs/environment/ESPHOME.md).

| Pass in | Where it comes from |
| --- | --- |
| `bindings` | Match your actual sensor IDs to the readings you want. |
| `input` | The data or connection your app gives the driver. Include `targetUserId`, `connectionId`, `url`. |
| `setup` | The value passed to the connection function when the driver starts. `EsphomeWebSetup`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ bindings, input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { esphomeWebDevice } from 'health-codec/local/esphome/web';

export async function runSensor({ bindings, input, setup, metric, request }) {
  const sensor = esphomeWebDevice(bindings, input);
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

Bind the entity ID or native key to your metric. Separate discovery metadata from state updates and check availability before using a value.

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

[API reference and types for `esphomeWebDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Live state feed · Core · esphomeEventDevice</summary>

### Choose a reading · Live state feed · `esphomeEventDevice`

#### Setup

[Find the connection settings and examples](../../../docs/environment/ESPHOME.md).

| Pass in | Where it comes from |
| --- | --- |
| `bindings` | Match your actual sensor IDs to the readings you want. |
| `input` | The data or connection your app gives the driver. Include `targetUserId`, `connectionId`, `url`. |
| `setup` | The value passed to the connection function when the driver starts. `EsphomeWebSetup`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ bindings, input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { esphomeEventDevice } from 'health-codec/local/esphome/events';

export async function runSensor({ bindings, input, setup, metric, request }) {
  const sensor = esphomeEventDevice(bindings, input);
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

Bind the entity ID or native key to your metric. Separate discovery metadata from state updates and check availability before using a value.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `fetch`, `entity`, `current`, `configuration`, `snapshot`, `stats`, `close` |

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

[API reference and types for `esphomeEventDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Your selected channels · Live state feed · Node · esphomeNativeDevice</summary>

### Choose a reading · Live state feed · `esphomeNativeDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/environment/ESPHOME.md).

| Pass in | Where it comes from |
| --- | --- |
| `bindings` | Match your actual sensor IDs to the readings you want. |
| `options` | Settings for this driver. Include `targetUserId`, `connectionId`, `host`. |
| `setup` | The value passed to the connection function when the driver starts. `EsphomeNativeSetup`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ bindings, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { esphomeNativeDevice } from 'health-codec-node/esphome/device';

export async function runSensor({ bindings, options, setup, metric, request }) {
  const sensor = esphomeNativeDevice(bindings, options);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ bindings, options, setup, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Bind the entity ID or native key to your metric. Separate discovery metadata from state updates and check availability before using a value.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `snapshot`, `entity`, `current`, `subscribe`, `close`, `stats` |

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

[API reference and types for `esphomeNativeDevice`](#api-3)

</details>

<!-- end overview -->

[integration.json](integration.json) owns this integration's routes and factories. [Setup,types,limits and staged coverage](../../../docs/environment/ESPHOME.md).

`health-codec/local/esphome/web` owns current entity-name/sub-device web GET reads for23 native kinds. `health-codec/local/esphome/events` independently owns live fetch/SSE selected states,configuration/uptime/sorting and opt-in raw logs. Both share the owned schema/selector validation and canonical common API;the live route selects its bounded callback runtime. Neither forces the other transport client,TCP/Noise,MQTT,SDK,server or firmware.

[source.json](source.json) pins current-read contracts;[event-source.json](event-source.json) pins SSE facts to2026.10.1 and the SSE parsing standard. [NOTICE](NOTICE) records provenance. The selected baseline4/4 is complete;[final source/permission/deployment review](../../../docs/environment/ESPHOME-FINAL.md) is authoritative for current scope. Actual devices/deployment are priority1,last.

`health-codec/local/esphome/native` is the separately selected pure native **wire codec**:184 message shapes,160 wire IDs,50 enum groups and882 fields,with owned protobuf/plaintext/opaque Noise framing. It does not dial TCP or perform Noise crypto/session setup. [Native guide](../../../docs/environment/ESPHOME-NATIVE.md),[native-source.json](native-source.json) and [NATIVE-NOTICE](NATIVE-NOTICE) cover exact scope,types and attribution. Step3a is complete;the independently selected transport and remaining native device workflow are described below.

`health-codec-node/esphome` now independently owns step3b:explicit IP/PSK Noise or explicit local plaintext,verified Hello/DeviceInfo labels,typed native sends/records,owned cancellation/queues and native .api.port. Crypto loads only for encrypted connect. [Transport guide](../../../docs/environment/ESPHOME-TRANSPORT.md) and [transport-source.json](transport-source.json) document exact scope and independent interoperability evidence. The selected device layer is documented below.

Step3c is now implemented through `health-codec-node/esphome/device` (canonical `esphomeNativeDevice`) and owner-only `health-codec-node/esphome/session`. [Selected device guide](../../../docs/environment/ESPHOME-DEVICE.md) and [device-source.json](device-source.json) cover exact identity resolution,catalog/cache limits,typed getters,callbacks and full native/proxy access. Selected baseline4/4 is complete;[final review](../../../docs/environment/ESPHOME-FINAL.md) covers camera lease renewal,native log crash-diagnostic effects and deterministic filtered callbacks. Schema-retained siren is compatibility coverage,not stock discovery support.

<!-- generated driver guide -->

## ESPHome

<img src="../../../assets/icons/esphome.svg" width="22" height="22" alt="ESPHome"> **Priority10 / selected baseline4/4 complete:** independent typed web reads/live SSE and native codec/TCP/Noise/selected-device workflow. [Final source,model,permission and deployment review](../../../docs/environment/ESPHOME-FINAL.md) · [Common native device guide](../../../docs/environment/ESPHOME-DEVICE.md). Actual configured devices/deployment remain priority1,last.

```ts
import { createHealthApi } from 'health-codec/api';
import { esphomeWebDevice } from 'health-codec/local/esphome/web';

const node = createHealthApi({
  node: esphomeWebDevice(
    {
      heartRate: { domain: 'sensor', name: 'Pulse', device: 'Bed 1' },
      activity: { domain: 'binary_sensor', name: 'Movement' },
      sleep: { domain: 'text_sensor', name: 'Sleep' },
    },
    {
      url: 'http://bedroom.local',
      allowInsecureLocal: true,
      targetUserId,
      connectionId,
    },
  ),
}).device('node');

await node.start({});
const r = await node.getHeartRate();
if (r.status === 'ok') console.log(r.data.heartRate.value, r.raw);
const metadata = await node.getProfile();
await node.disconnect();
```

Only `health-codec/local/esphome/web` is selected. Browser/worker and Node 22+ native fetch require no extra backend. An injected host fetch retains its complete inferred type at `.api.connection().client.fetch`. Construction/imports make no connections. Setup probes the first selected entity with `detail=all`; this is a readiness/identity-shape check, not a measurement emitted to a stream. Each getter then makes one explicit read. The definition advertises no polling stream or fake historical/log getter. Use the independent SSE route below for live delivery.

## Entity and expected-data coverage

The node must expose its configured `web_server`. Names are the exact current YAML/friendly entity names, not Home Assistant entity IDs or object-ID slugs. Configured sub-device names are separate path segments. Spaces, UTF8, ampersands, percent/hash/query characters are encoded independently. A selector is copied/frozen and response `id`, plus any reported domain/name/device, must match it. The supported wire format is `domain/name` or `domain/device/name`; older object-ID/name_id variants are not a parallel library format. Names must be nonblank, at most 120 UTF8 bytes, without slash/backslash or dot-only path segments. Use an addressable name or the appropriate future native route for entities outside these web path limits. The node's own compilation/features determine which domains/entities are present.

| Native domain | Expected web data |
| --- | --- |
| `sensor` | Formatted state and numeric/null value; optional native `uom` |
| `binary_sensor`, `switch` | Text state and boolean value; false stays false |
| `text_sensor` | Native state/value strings, including empty text |
| `button` | Stateless identity/metadata; no invented value or press |
| `fan` | Boolean value, state and optional speed/oscillation |
| `light` | Native value/state, capability-dependent color/brightness/temperature/effect fields |
| `cover`, `valve` | Native state, position/value, operation and optional tilt/assumed-state |
| `number` | **String** value, formatted state, optional string min/max/step and mode/unit |
| `date`, `time`, `datetime` | Native strings; no timezone, UTC or epoch inferred |
| `text` | Native value/state, length/pattern and optional mode; password masking remains native |
| `select` | State/value and optional native `option` array |
| `climate` | Native mode/state and optional **string** temperatures/humidity, capability/mode arrays |
| `lock`, `alarm_control_panel` | Native state and numeric enum value |
| `water_heater` | Native numeric mode, value, optional numeric temperatures/limits and capability flags |
| `infrared`, `radio_frequency` | Native identity/state, value and transmit/receive/frequency capability fields; no send command |
| `event` | Optional event type/types/class; current read is not an event history |
| `update` | Native update state/latest-version and optional installed-version/release metadata; no installation |

`EsphomeWebState<'sensor'>` and a literal `client.getEntity('configuredKey')` expose the selected domain's expected fields. A button has no `.value`; a number's value stays string; climate and water-heater temperature types remain different. Generic common getters retain the same concrete shape. Only mapped health getters are present; mapping a sensor to `ppg` does not turn its scalar current state into a waveform. The host supplies semantics and authorizes participant/device mappings.

Known optional metadata includes `domain`, `name`, `device`, `icon`, `entity_category`, `is_disabled_by_default`, `sorting_weight`, `sorting_group`. Request `{detail:'state'}` omits verbose metadata; missing units/attributes are not copied from an earlier read. Default `{detail:'all'}` obtains current metadata where emitted. Native sensor null/`NA`, quoted number NaN text, zero, false, empty strings, masked passwords and extensions remain intact. The library does not parse formatted strings or infer measurement units, device sampling clocks, patient identity or physical serial numbers.

## Native API and raw responses

```ts
import { createEsphomeWebClient } from 'health-codec/local/esphome/web';

const client = createEsphomeWebClient(
  {
    pulse: { domain: 'sensor', name: 'Pulse', device: 'Bed 1' },
    setpoint: { domain: 'number', name: 'Setpoint' },
  },
  options,
);
const pulse = await client.getEntity('pulse');
const selected = await client.getAll({ detail: 'all' });
await client.close();
```

Native reads return `{data,raw}`. `data` has the exact domain type; `raw` retains owned response bytes, text, parsed original JSON, HTTP status, host `receivedTimeMs`, retained-byte estimate and fixed source labels. Unknown fields remain available through `raw.message`/text/bytes. Receipt zero is valid; it is not an acquisition timestamp. `source.deviceId` is the adapter label `esphome-web`; the application's `connectionId` distinguishes registered node connections. Neither that label nor `targetUserId` authenticates hardware or a participant.

`getAll()` reads only selected descriptors, sequentially. Duplicate bindings to the same native entity share a response/receipt within that call; there is no discovery request, simultaneous-sampling assertion or lasting cache. Common `getProfile()` returns that typed selected entity/metadata map, including each native raw response. `.api.connection().client` exposes the same full native client and the original inferred fetch; `.api.lastCloseResult` preserves its cleanup receipt. The host fetch is a privileged escape hatch; custom requests made directly through it belong to the host's policy/lifecycle.

## Setup and authentication

`webServerReady:false` yields common setup guidance without I/O. Enable the device's web server in the firmware configuration, then clear that hint. This library does not install/flash firmware, change WiFi, enable OTA or alter node configuration. A normal setup probes one selected entity; 404, authentication or deployment failures remain source errors with sanitized codes/status rather than fabricated unavailable values.

An unauthenticated web server needs no credential parameter. For an explicitly configured Basic server:

```ts
import { esphomeWebBasicAuthorization } from 'health-codec/local/esphome/web';

await node.start({
  authorization: esphomeWebBasicAuthorization(username, password),
});
```

Keep credentials in the host's credential flow. A configured `authorization` cannot also be overridden at setup; server/entity selection cannot be changed through setup/read requests. The header helper preserves UTF8 and the native username/password separator; it is not auth discovery or a downgrade from Digest/Noise. It is sent only to the pinned endpoint, never in URLs, readings or errors. Read-only library methods do not make an unrestricted node account read-only on the device.

For Digest or another explicitly selected gateway scheme, provide a host authorization callback or a compliant host fetch. The callback receives `{url,method:'GET',signal,challenge?}`. It is called initially without a challenge and may return undefined. On a native 401 with `WWW-Authenticate`, the function gets exactly one bounded challenge opportunity for that same URL/method; it must compute the correct scheme/nonce/qop response. No Digest implementation or credential SDK is silently installed. Static headers do not retry/fall back. Function auth is limited to two native attempts within the same deadline/slot; credentials and upstream body/challenge text are excluded from errors. The host owns the Basic/Digest configuration, provider state and secret storage.

Current ESPHome web configuration supports explicit Basic/Digest selection; future defaults differ from historical releases. Set the intended mode in firmware and validate it on the real node. The referenced deployment guide also documents current `allowed_origins` and optional private-network settings. Browser CORS/preflight, CSP, mixed-content and private-network rules still apply. HTTPS is the library default; the built-in local HTTP route requires explicit `allowInsecureLocal:true` and a private/loopback/`.local` destination. A host-selected TLS gateway is an alternative. No browser auth cache, cookies, proxy or server is created automatically.

## Ownership,efficiency and limits

URLs reject userinfo, query credentials, fragments and unsupported schemes; an explicit gateway prefix is retained. Only `GET /domain/name` or `GET /domain/device/name` is generated, with optional `detail=all`. No action suffix, POST, OTA, write or node-control method is advertised. Fetch uses no cookies, cache, referrer or redirects; reported redirects/substituted final URLs reject even if an injected host fetch ignores policy. The host fetch/provider must honor cancellation and the fixed-endpoint policy.

Defaults:1..256 selected bindings; two pending requests (max 16); 256 KiB response (max 4 MiB); 16,384 JSON nodes, 24 levels and 131,072 body read steps; 10s total credential/challenge/fetch/body deadline (max 60s); 2s cleanup deadline (max 10s). Both declared and actual bytes are bounded. One geometrically grown buffer avoids per-chunk retained allocations; output bytes own exactly their content. UTF8/JSON, finite numerics, selected identity and known field shapes are checked; the schema tree is immutable. A monotonic deadline check also bounds microtask-only body streams. There is no idle timer, unbounded queue, prefetch, scheduler, automatic reconnect or durable history.

Abort/deadline closes the owned acquisition and rejects pending requests. Close is idempotent and publishes its receipt ownership before abort listeners can reenter. `{forced,pendingRequests}` reports host work that failed to settle by the cleanup deadline. Late credential results cannot initiate requests; late responses cannot repopulate a closed session. Disconnect does not revoke credentials, stop the device, disable its firmware or claim cancellation of an uncooperative host backend.

The optional existing authenticated Node server worker can register this same definition, with host-fixed credentials and selected resource keys. Canonical wire responses preserve bytes/native shapes; unlisted actuation commands remain denied. Choose the Node package only in the host that wants it; no server backend is pulled by this web import. [Server guide](../../../../health-codec-node/README.md).

## Live web events and callbacks

```ts
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { esphomeEventDevice } from 'health-codec/local/esphome/events';

const live = createHealthApi({
  node: esphomeEventDevice(
    {
      heartRate: { domain: 'sensor', name: 'Pulse', device: 'Bed 1' },
      sleep: { domain: 'text_sensor', name: 'Sleep' },
    },
    { url: 'https://node.example', targetUserId, connectionId },
  ),
}).device('node');
await live.start({});
const current = await live.getHeartRate(); // Latest observed state,or wait for first.
await consumeHealthStream(live.stream('heartRate', {}), async (reading) => {
  if (reading.status === 'ok') await save(reading.data.heartRate, reading.raw);
  // Return false to finish this subscription;disconnect owns acquisition cleanup.
});
await live.disconnect();
```

This entry uses browser/worker or Node 22+ streaming fetch, with no EventSource package, SDK or GET poller. The same authorization/header provider and deployment rules apply, but its pinned URL is `/events` under the configured gateway prefix. Only one source stream is acquired. Startup waits for the firmware's full configuration `ping`; it does **not** prove all selected entities were exposed or received. The firmware has no initial-state completion marker. An unobserved entity remains `undefined` and appears in `snapshot().unobservedKeys`; it is not reported missing, forbidden or unavailable. A selected getter waits up to `operationTimeoutMs` for its first state, then closes acquisition on deadline.

Common mapped getters return native domain fields with the corresponding state event as `raw`; SSE wire bytes are at `result.raw.raw.bytes`. `getProfile()` returns a typed cache snapshot. It keeps the latest detail-bearing state separately in `metadata`, without copying its optional units/name into later state-only payloads. `getEvents()` returns the current selected snapshot events, not a log archive or replay history. A common stream first replays relevant cached data, then delivers selected live changes. `consumeHealthStream` awaits the consumer callback; the bounded bridge handles a slow callback explicitly. Concurrent route subscriptions follow the canonical common adapter's ownership rules.

For full native access:

```ts
import { connectEsphomeEvents } from 'health-codec/local/esphome/events';

const c = await connectEsphomeEvents(
  {
    pulse: { domain: 'sensor', name: 'Pulse' },
    setpoint: { domain: 'number', name: 'Setpoint' },
  },
  { ...options, includeLogs: true },
  {
    filter: (event) => event.kind === 'state' || event.kind === 'log',
    push: async (event) => {
      await save(event);
    },
    fail: (error) => {
      report(error.code);
    },
  },
);
const pulse = await c.current('pulse'); // number|null
const setting = c.entity('setpoint'); // string value if observed
const config = c.configuration();
const selected = c.snapshot();
await c.close();
```

`.api.connection()` exposes this native session directly, including its original fully inferred `.fetch`, `.response`, `.entities`, `.source`, `.current()`, `.entity()`, `.configuration()`, `.snapshot()`, `.stats()` and `.close()`. `.api.lastCloseResult` retains common disconnect cleanup. Device getters and discriminated event `key` fields preserve literal selected domains. The native push/filter types include logs when `includeLogs:true` is inferred; unknown events require `includeUnknownEvents:true` for delivery. Startup frames populate the cache before connect resolves; callbacks deliver subsequent live events. This is not a historical lossless recording interface.

Native event kinds are `state`, `configuration`, `ping`, `sorting-group`, `log`, `unknown`. Full configuration includes `title`, `comment`, `ota`, `log`, `lang`, `uptime`; the periodic ping carries native uptime seconds. Sorting carries `name` and numeric `sorting_weight`. Logs retain original text, ANSI and multiline content; the firmware does not send a separate structured severity/tag here. `includeLogs` defaults false and does not change firmware `expose_log`. Client entity/log selection controls cache and callbacks only:the node may send all exposed entities/logs over this response. Configure firmware, credentials and gateway permissions for the intended disclosure boundary.

Raw events own exact complete SSE block bytes/text, parsed JSON or original text, host receipt/source labels and retained-byte estimate. Native `id` is distinct from inherited `lastEventId`; empty IDs reset inheritance, NUL IDs are ignored. IDs can repeat or be device millis counters; they are not UTC, unique sample IDs or supported resume cursors. `retryText` and a safe integer `retryMs` are hints only. There is no automatic reconnect, retry timer, Last-Event-ID header, deduplication or replay claim. Host applications can explicitly reconnect after their own policy/backoff decision.

The independently usable `createEsphomeSseDecoder()` handles UTF8/BOM, CR/LF/CRLF across chunk boundaries, comments, unknown fields, multiline data and inherited IDs. Raw comments/line endings/BOM stay intact for dispatched data events. Unterminated EOF data is discarded; invalid UTF8 rejects rather than silently replacing bytes. One active push iterator is allowed; consume or close it before another push/finish.

Live defaults:max 64 KiB complete frame (max 1 MiB); 1 MiB reader chunk (max 8 MiB); 4 MiB expanded selected cache (max 64 MiB); four pending asynchronous callbacks (max 64) and 1 MiB pending bytes (max 64 MiB); 128 sorting groups; 64 first-state waiters. A cache/frame/chunk/credit overflow closes with `capacity`, rather than silently dropping selected changes. One grown byte buffer bounds frame assembly; host chunks are copied before asynchronous yields so reused buffers cannot corrupt frames. A task yield every 64 dispatched events or 64 KiB/128reads keeps timers/cancellation responsive. Limits estimate expanded memory conservatively; they are not a JS heap hard quota.

The 10s startup deadline includes credential/challenge/headers/initial configuration. The 45s idle deadline (max 300s, explicit0 disables) observes complete dispatched wire events; comments alone do not keep it alive. `current()` first-state waits use the configured operation deadline. Abort/deadline closes the source. Close publishes one idempotent receipt before abort callbacks, clears caches, cancels the reader and fences late responses. A noncooperative fetch/reader cancel produces `{forced:true,pendingRequests:1}` after the bounded close deadline. The receipt describes source work, not completion of host-owned unresolved consumer callbacks or revocation of node access.

The same definition works behind the existing optional authenticated Node server worker with fixed host resources/credentials and normal canonical HTTP/socket request handlers. The core SSE import does not install that server or any native backend. Real Node/browser-worker protocol-peer tests exercise all 23 native schemas, raw logs, metadata separation, callbacks and four owned stream closures. The separate authenticated worker proof preserves nested raw bytes and denies unlisted actuation. Core-only offline installation and strict consumer hints also pass.

## Staged coverage and evidence

1. **Complete:** current web reads/metadata for 23 domains, typed native/common handles, host auth hooks, raw data and bounded owned lifecycle.
2. **Complete:** independent web SSE state/config-ping/sorting, opt-in raw logs and bounded native/common callback lifecycle.
3. **Complete:** [native wire codec3a](../../../docs/environment/ESPHOME-NATIVE.md) (184 shapes/882 typed fields), [optional authenticated TCP/Noise transport3b](../../../docs/environment/ESPHOME-TRANSPORT.md), and [selected native/common device workflow3c](../../../docs/environment/ESPHOME-DEVICE.md).
4. Final source/model/permission/setup/backend review.

98 focused checks (51 live/parser/lifecycle +47 current-read checks), strict306 factory/installed hints, actual Node/browser-worker HTTP/SSE peers, authenticated workers and offline core-only proofs support these increments. Current reads select23,796 bytes/three modules; live SSE selects43,418 bytes/four modules including the canonical common callback runtime and shared private error class. Each entry excludes the other transport client; TCP/Noise, MQTT, SDK, firmware, server and other integrations are not loaded. [Audit](../../../evidence/audits/esphome-audit.json), [read source facts](source.json), [SSE source facts](event-source.json), [owned manifest](integration.json).

The independent protocol examples are software proofs, not physical ESPHome/sensor acceptance. Actual firmware/features, identity/auth configuration, TLS/CORS/private-network behavior, sustained rates and cleanup remain priority 1, last. Source facts were reviewed against public2026.10.1 serializers/configuration; no upstream C++/Python source, firmware or SDK is redistributed. The split upstream source-license note is recorded in [NOTICE](NOTICE). Native device registers/sampling/raw electrical/optical protocols and cloud histories are not implied by scalar web entity access.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Host query · Core · esphomeWebDevice

`health-codec/local/esphome/web` · [Type declarations](../../../dist/local/esphome/web.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `esphomeWebDevice(bindings, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `EsphomeWebSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.api` | Driver members · `connection` |
| `device.api.connection()` | Connection members · `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Selection = Parameters<typeof esphomeWebDevice>[0];
type Definition = ReturnType<typeof esphomeWebDevice<Selection>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  bindings: Parameters<typeof esphomeWebDevice>[0];
  input: Parameters<typeof esphomeWebDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ bindings, input, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof esphomeWebDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
~~~

<a name="api-2"></a>

<details>
<summary>Your selected channels · Live state feed · Core · esphomeEventDevice</summary>

`health-codec/local/esphome/events` · [Type declarations](../../../dist/local/esphome/events.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `esphomeEventDevice(bindings, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `EsphomeWebSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `fetch`, `entity`, `current`, `configuration`, `snapshot`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Selection = Parameters<typeof esphomeEventDevice>[0];
type Definition = ReturnType<typeof esphomeEventDevice<Selection>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  bindings: Parameters<typeof esphomeEventDevice>[0];
  input: Parameters<typeof esphomeEventDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ bindings, input, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof esphomeEventDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-3"></a>

<details>
<summary>Your selected channels · Live state feed · Node · esphomeNativeDevice</summary>

`health-codec-node/esphome/device` · [Type declarations](../../../../health-codec-node/src/esphome-device.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `esphomeNativeDevice(bindings, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `EsphomeNativeSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `snapshot`, `entity`, `current`, `subscribe`, `close`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Selection = Parameters<typeof esphomeNativeDevice>[0];
type Definition = ReturnType<typeof esphomeNativeDevice<Selection>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  bindings: Parameters<typeof esphomeNativeDevice>[0];
  options: Parameters<typeof esphomeNativeDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ bindings, options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof esphomeNativeDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Environment and home automation](../README.md#environment-and-home-automation) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

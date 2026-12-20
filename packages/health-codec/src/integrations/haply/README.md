# Haply Inverse3.5 selected monitoring and native protocols

<!-- generated overview -->

[Driver directory](../README.md#haptics-and-input-devices) · [Guide](../../../docs/haptics/HAPLY-SERVER.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected Inverse3.5 browser/Node socket monitoring**

Native protocol/common/server and offline proofs. Vendor runtime, physical hardware and managed output remain separate.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Choose a route** · App-supplied data. Expand the other options below for their setup and examples.

### App-supplied data · `haplyDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/haptics/HAPLY-SERVER.md) for the accepted values.

`options` uses `HaplyMonitoringOptions { selection, endpointAccess, expectedServiceVersion, url }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { haplyDevice } from 'health-codec/local/haply/device';

const sensor = haplyDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor');

  const result = await device.getProfile();

  if (result.status === 'ok') {
    console.log(result.data.profile);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `haplyDevice` |
| --- | --- |
| Read once | `getProfile()`, `getDevices()`, `getActivity()` |
| Stream names | `activity` |
| Commands | `device.command('status')` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close`, `status`, `profile` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `activity` | `device_id`, `state`, `status` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('activity', (data) => {
  console.log(data?.device_id, data?.state);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('activity')) {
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

`onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('activity', {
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
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Device commands

Request `status` through the shared command API.

~~~js
const response = await device.command('status');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>haplyEventsDevice · App-supplied data · health-codec/local/haply/device</summary>

### App-supplied data · `haplyEventsDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/haptics/HAPLY-SERVER.md) for the accepted values.

`options` uses `HaplyEventsOptions { serviceUrl, serviceWideAccess, expectedServiceVersion, url }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { haplyEventsDevice } from 'health-codec/local/haply/device';

const sensor = haplyEventsDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor');

  const result = await device.getProfile();

  if (result.status === 'ok') {
    console.log(result.data.profile);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `haplyEventsDevice` |
| --- | --- |
| Read once | `getProfile()`, `getEvents()` |
| Stream names | `events` |
| Commands | `device.command('status')` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close`, `status`, `profile` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `events` | `data`, `name`, `category`, `level`, `message` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.data, data?.name);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('events')) {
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

Select `'events'` to receive the driver’s event data when enabled. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('events', {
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
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Device commands

Request `status` through the shared command API.

~~~js
const response = await device.command('status');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<!-- end overview -->

Owned source folder. [integration.json](integration.json) identifies the codec and selected monitoring routes,source files,shared helpers and common factories. [../../../HAPLY-SERVER.md](../../../docs/haptics/HAPLY-SERVER.md) documents the completed selected monitoring review and remaining output/runtime gates. [Local setup](../../../docs/haptics/HAPLY-MONITORING.md) and [protocol tools](../../../docs/haptics/HAPLY.md) remain independently selectable.

No runtime/SDK,WebSocket implementation,native driver or other device is imported here. `source.json` pins the public interface sources and records specification conflicts;native source values are not silently converted.

<!-- generated driver guide -->

## Haply server,sharing and ownership

![Haply monitoring](../../../assets/icons/haply.svg)

The selected Haply monitoring software baseline is **4/4 stages complete**:native protocol tools,selected connections,common handles and authenticated server review. Managed force/position output remains source-gated;actual vendor service,model/firmware,OS/browser-origin and throughput acceptance stays priority1,last. The new optional registry uses the existing worker/HTTP/socket service and canonical wire format. It does not start/install Haply Hub,the vendor service,an SDK or another native backend.

## Minimal HTTP demo

```js
import { haplyServerModule } from 'health-codec-node/haply/server';
import { startHealthDemoWorker } from 'health-codec-node/server';
import { connectHealthServer } from 'health-codec/api/remote';

const registry = haplyServerModule({
  device: {
    url: 'ws://127.0.0.1:10001/',
    expectedServiceVersion: '3.5.0',
    selection: { family: 'inverse3', deviceId: configuredId },
    endpointAccess: true,
  },
  audience: [
    { subject: 'owner', targetUserId: 'owner', endpointAccess: true },
  ],
});
const host = await startHealthDemoWorker({
  ...registry,
  ownerId: 'owner',
  deviceIds: ['device'],
  sockets: false,
});
const client = await connectHealthServer(host.url, { token: host.token });

try {
  const arm = await client.start('device');
  const frame = await arm.getActivity();
  await onFrame(frame);
} finally {
  await client.close();
  await host.close();
}
```

The demo binds loopback and generates an ephemeral token. It is a single-owner demo,not an account/consent/sharing database. Its `ownerId` becomes both subject and target,so that exact pair must appear in the registry. No data is acquired until setup/start. Pass all returned registry options intact,including native-close grace and operation timeout. HTTP needs only the core and optional Node server package;`sockets:true` explicitly selects the existing optional WebSocket hosting backend.

The [CLI](../../../../health-codec-node/examples/haply-server.mjs) reads at most64KiB of trusted JSON and accepts an owner ID:

```text
node examples/haply-server.mjs /absolute/trusted-haply.json owner-id
```

Add `--sockets` only when desired. It prints the local URL/token once,does not save credentials,and awaits owned cleanup on SIGINT/SIGTERM. Forced cleanup yields a failing exit code.

## Audience and native data scope

| Configuration/grant | Meaning |
| --- | --- |
| `device` | Pinned [selected monitoring options](../../../docs/haptics/HAPLY-MONITORING.md),without injected functions,signals or callbacks. |
| `events` | Optional independent service-event options,including its own explicit socket and HTTP service root. |
| audience `endpointAccess:true` | Whole-endpoint inventory/raw response access,including other detected devices. This is broader than a single selected device's projected activity. |
| audience `serviceWideEvents:true` | Independent global event access,including other sessions/devices. Device access alone does not grant it. |
| `resourceIds` | Optional host-selected application exclusivity;omitting it allows independent concurrent read-only monitors. |

The audience is1..64 unique exact `{subject,targetUserId}` pairs. Labels are not authenticated identities by themselves. The outer service must authenticate the caller and choose the allowed target/device IDs. Registry admission then checks both labels before any upstream version request/socket. A principal receives only the granted registrations:`device`,`events`,both or neither. The corresponding channel must be configured before a grant can enable it.

For a shared/LAN service,use your application's authorization:

```js
import { createHealthService } from 'health-codec-node/server';

const service = createHealthService({
  ...registry,
  authorize: async (auth) => {
    const account = await authenticateAndAuthorize(auth);
    return (
      account && {
        subject: account.subject,
        targetUserId: account.target,
        deviceIds: account.allowedHaplyRegistrations,
      }
    );
  },
});
// Your HTTP/socket/framework handler forwards service.request(auth,sessionId,command).
```

Authorization runs before each operation and again before response delivery. Revocation during an awaited event/state read prevents that response from leaving and closes the session's owned sockets. Native frame contents are not relabelled as belonging to a patient;the authenticated client/session supplies subject/target attribution while the profile declares the actual whole-endpoint/global raw scope. There is no inferred consent,Drive permission,persistence or upload.

## Canonical API and extension hooks

Remote clients use the same `start/getActivity/getEvents/getProfile/getDevices/stream/disconnect` vocabulary for their available registrations. `getDevices()` is the native **startup** inventory. `status` is the only allowlisted command and uses the reserved local-status lane. Native `.api`,arbitrary writes,control encoders,SDK paths,callbacks and provider modules stay on the host. Remote setup payloads are never forwarded to native configuration;they cannot retarget,change permissions or enable output.

For concrete editor hints,pass `HaplyServerDefinitions<'inverse3'>` from `health-codec-node/haply/server` as the definitions type to `connectHealthServer`. The server still filters unavailable registrations at runtime;types do not grant access. Original UTF-8 bytes,negative zero,unknown native fields and clock strings survive the canonical wire. No second JSON response format is introduced.

Business logic remains an existing trusted registry hook. Import the returned local `moduleUrl` in your own host registry,call its `createDevices(context)`,and add the existing registration `onReading`,`mapRead` or `mapControl` hooks where appropriate. `onReading` is awaited for successful reads/batch members/stream items and receives authenticated context. It does not imply persistence or exactly-once delivery. This JSON-only shortcut deliberately does not accept executable callbacks from clients or configuration files.

## Resources,threads and cleanup

The optional server already runs acquisition/decoding in per-session workers;the dedicated demo worker can also own HTTP/socket hosting. Upstream standard WebSocket/fetch implementations come from Node22. No extra Haply child process,SDK/native loader,thread per read or background probe timer is added. Quiet native event waits have no idle timer;remote calls retain the host's finite operation deadline(default30s,configurable up to300s),and client deadlines must exceed it. This is request/response supervision,not a realtime servo loop.

Haply permits independent monitoring sessions. No exclusive physical-resource key is invented by default. To impose application exclusivity,set stable `resourceIds.device` and/or `.events`. The returned keys apply within one service. Reusing an ID for aliases keeps it reserved until **every** aliased handle confirms disconnect. The shared server now snapshots resource maps and tracks per-handle reservation generations,so one disconnect or a mutated caller object cannot release another handle's reservation. Missing/forced startup or cleanup retains the optional resource quarantine even after worker termination. A new user or elapsed time is not a release acknowledgement.

These leases are not vendor controller ownership,OS/distributed locks or proof of physical stop. Host applications coordinate independent services and aliases. Native monitoring sends no actuator commands;the existing [control-contract conflicts](../../../docs/haptics/HAPLY.md) still prevent a managed force/position executor claim.

Validation covers exact audience/target admission,independent scope grants,parallel monitoring,pinned setup,HTTP/socket workers,native-only API exclusion,authorization before egress,shared aliases and real unacknowledged native-socket cleanup. The separate offline HTTP proof installs only `health-codec` and `health-codec-node`,with no workspace links or optional backends. Source-specific runtime and physical acceptance remain explicit gates in `haply-audit.json`.

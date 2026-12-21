# EMOTIV Cortex

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/EMOTIV.md) · [API reference and types](#api-reference-and-types)

**Subscribe to headset readings and status events.** Sign in through EMOTIV Launcher, approve the app and select a headset and licensed streams.

**External resources** · [Cortex authentication](https://emotiv.gitbook.io/cortex-api/authentication) · [Sessions](https://emotiv.gitbook.io/cortex-api/session) · [Subscriptions](https://emotiv.gitbook.io/cortex-api/data-subscription) · [Sample apps](https://github.com/Emotiv/cortex-example)

<details>
<summary>Supported formats and testing limits</summary>

Authorized Cortex WebSocket service

Typed requests/subscriptions/common handles implemented. Host Cortex license, grants and headset acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

The Node Cortex secure socket uses ws@8.22.0 and a running, authorized Cortex service.

### Choose a reading · Live Cortex subscription · `emotivDevice`

#### Setup

Sign in to EMOTIV Launcher and approve the app. For EEG, use { eeg: 'eeg' } as the mapping and 'eeg' as the metric. Set up the headset ID, account and credentials as shown in the [connection example](../../../docs/eeg/EMOTIV.md).

[Find the connection settings and examples](../../../docs/eeg/EMOTIV.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. |
| `setup` | Include the source, headsetId, expectedUser and credentials function from the Cortex example. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { emotivDevice } from 'health-codec/local/emotiv';

export async function runSensor({ mapping, setup, metric, request }) {
  const sensor = emotivDevice(mapping);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, setup, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Map the Cortex subscription type to a metric. Use the descriptor to interpret the sample columns. EEG rows, motion rows and system notices have different shapes.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `stats`, `call`, `subscribe`, `unsubscribe`, `activate`, `refreshToken`, `close` |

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

[API reference and types for `emotivDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `emotiv`. [Full guide](../../../docs/eeg/EMOTIV.md). [Machine-readable routes](integration.json).

- native: typed secure Cortex JSON-RPC,owner-bound sessions,nine stream families and native tools implemented; Launcher/license/physical validation required. Sources: [models.ts](models.ts), [contracts.ts](contracts.ts), [methods.ts](methods.ts), [rpc.ts](rpc.ts), [streams.ts](streams.ts), [client.ts](client.ts), [device.ts](device.ts). Imports: `health-codec/local/emotiv`.
- native: optional Node verified-TLS WebSocket factory using existing ws dependency; no global trust bypass. Sources: [../../../../health-codec-node/src/integrations/emotiv/socket.mjs](../../../../health-codec-node/src/integrations/emotiv/socket.mjs). Imports: `health-codec-node/emotiv`.

Common typed handle: [emotivDevice](device.ts) from `health-codec/local/emotiv`; full native tools use only `.api`.

[Native record/subject/marker/query types](objects.ts) complement all 50 method contracts. [Optional Node integration](../../../../health-codec-node/src/integrations/emotiv/README.md) owns the verified secure WebSocket boundary.

Imports are inert. See the guide for scope, clocks, permissions and validation limits.

<!-- generated driver guide -->

## EMOTIV Cortex

`health-codec/local/emotiv` provides an independent secure JSON-RPC client, an account/headset-bound session coordinator, nine native stream families and a common `emotivDevice` factory. All 50 methods in the reviewed official documentation have parameter/result hints and source-linked JSDoc. The main package adds no runtime dependencies or vendor SDK. Imports and factories perform no I/O.

## Common workflow

Install and sign in through EMOTIV Launcher first, register an application, approve its access, and select the exact connected headset ID. Raw EEG requires the appropriate vendor license and an explicitly activated session. The default `sessionStatus:'open'` does not request activation; an EEG getter never silently activates it or supplies a license debit. [Authentication](https://emotiv.gitbook.io/cortex-api/authentication), [sessions](https://emotiv.gitbook.io/cortex-api/session).

```js
import { createHealthApi } from 'health-codec/api';
import { emotivDevice } from 'health-codec/local/emotiv';

const headset = createHealthApi({
  headset: emotivDevice(
    {
      eeg: 'eeg',
      accelerometer: 'mot',
      events: ['dev', 'eq', 'met', 'sys'],
    },
    {
      source: {
        targetUserId,
        connectionId,
        deviceId: headsetId,
        transport: 'cortex-wss',
      },
      headsetId,
      expectedUser,
      credentials: () => hostCredentials,
      sessionStatus: 'active', // explicit licensed activation; omit for an open session
    },
  ),
}).device('headset');

const setup = await headset.setup({});
if (setup.status === 'ready') {
  try {
    const result = await headset.getEeg(); // one batch, then native unsubscribe
    if (result.status === 'ok') consume(result.data.eeg, result.raw);
  } finally {
    await headset.disconnect();
  }
} else if (setup.status === 'action-required') {
  showSetupAction(setup.action);
}
```

The variables and application callbacks above belong to your host. A public web page must not distribute a confidential application secret. Keep credentials/token persistence in an authorized local application or backend; expose only the specific device/data/native commands permitted to that caller. Host-pinned source, user, application ID, headset and credentials cannot be replaced by request setup. Supply `expectedApplicationId` when the host knows the native session's app ID. The optional HTTP/socket [server](../../../docs/api/SERVER.md) can expose the common vocabulary; a Cortex socket, credential provider or filesystem path is configured on the host.

`await headset.start({})` offers the shorter throw-on-challenge workflow and returns the usable handle; `HealthStartError.action` carries a required vendor step. The explicit `setup()` above handles readiness as values. Literal mappings expose only those common getters, with their precise batch types. Here `getAccelerometer()` returns the whole native **motion** batch, including other motion channels offered by that headset; it does not claim every channel is an accelerometer. `getEvents()` is a discriminated union of the selected native kinds. Choose semantic mappings that suit your application. Sequential getters describe successive intervals, not a synchronized multisensor snapshot. Common consumers have one active acquisition per physical session. For simultaneous streams use a separately owned `connectCortex({…,onBatch})` connection and `subscribe(['eeg','mot'])`; do not mix native subscription changes with a running common reader.

## Connection, approval and token lifecycle

The endpoint defaults to `wss://localhost:6868/`. Plain WebSocket, embedded credentials, query/fragment and non-root paths are rejected. Other loopback ports support an explicitly hosted service. Remote endpoints require `allowRemote:true`, valid TLS trust and host authorization; this is not automatic network discovery.

The browser uses its native `WebSocket` and platform trust store. It cannot install a CA or override TLS verification. Follow the current vendor installation/certificate procedure for that platform. A secure-context app's local-network permissions, browser policy and actual Launcher certificate remain platform validation requirements. The core coordinator contains no DOM/chooser API; it can run where worker WebSocket is available, but this increment did not validate a live browser/Launcher connection.

Node uses the optional package's explicitly installed `ws@8.22.0` peer. It loads only when opening the selected socket:

```js
import { readFile } from 'node:fs/promises';
import { connectCortex } from 'health-codec/local/emotiv';
import { createCortexNodeSocketFactory } from 'health-codec-node/emotiv';

const ca = await readFile(hostApprovedCaPath, 'utf8');
const connection = await connectCortex({
  source,
  expectedUser,
  headsetId,
  credentials: () => hostCredentials,
  createSocket: createCortexNodeSocketFactory({ ca }),
  onBatch: (batch) => consume(batch),
});

try {
  await connection.subscribe([
    'dev',
  ]); /* host controls acquisition lifetime */
} finally {
  await connection.close();
}
```

Without `ca`, Node uses its normal trust roots. An explicit CA is copied from host input; no certificate or key is bundled/read automatically. Verification of both certificate chain and hostname is always enabled. TLS >=1.2, no redirects/compression and a 1 MiB native payload ceiling are defaults. Never use global TLS environment bypasses.

Setup checks the exact Launcher username and matching OS account, requests app access, authorizes or uses an explicitly provided token, checks account information/EULA, selects the exact connected headset and creates a **new owned session**. It never adopts an existing session, picks the first headset or logs in with an account password. A disconnected selected headset can be connected only with `connectHeadset:true`; bounded 500 ms setup checks then wait for that selection. Continuous scanning is never started implicitly. USB-cable-only connections are rejected for acquisition.

Missing login, approval, EULA or headset connection yields an explicit `action-required` common setup result or `CortexWorkflowError` at the coordinator. EEG without explicit activation yields a license workflow error at the coordinator and an unsuccessful common read. Complete the requested vendor workflow, then explicitly retry. An unexpected user/OS identity change fails closed. Cortex is a single-user service, so a multiuser server needs explicitly isolated, correctly authorized service ownership rather than routing arbitrary requested usernames into one Launcher instance.

`initialToken` and async `onToken(token)` let the host own private storage. Persistence is awaited before a newly issued token is adopted. The documentation describes a two-day token lifetime; entitlement/account state may still invalidate it sooner. `refreshToken()` explicitly calls `generateNewToken`, waits for persistence and rechecks ownership; stop acquisition first. There is no hidden per-sample login, token polling, retry of mutations or reconnect. A persistence failure closes the owned connection. Tokens stay out of sensor batches, stats and generic error messages. `.native` RPC errors and native responses can contain private details and belong in host-controlled handling.

## Stream and output contracts

Each result retains the unedited parsed native sample objects in `samples`, original text in `frames`, the returned `descriptor:{streamName,sid,cols}`, source identity, owned session ID, per-stream batch sequence, receipt time and an explicit clock/loss label. A common successful reading contains `{data:{eeg:batch},raw:batch}` for the example EEG mapping. Native RPC calls return `{result,raw,text}`, where `raw` is the original JSON-RPC envelope. Expected result types are hints, not proof that an arbitrary vendor response satisfies every field.

| Native stream | Native data and important distinctions |
| --- | --- |
| `eeg` | Numeric channel microvolts, counter, interpolation/quality/hardware-marker columns and native `MARKERS` arrays, in returned column order |
| `mot` | Headset-specific numeric motion columns; gyroscope axes or quaternions, accelerometer/magnetometer as offered; no invented scaling or universal axis layout |
| `dev` | Battery/signal/contact-quality metadata, including nested channel/overall arrays |
| `eq` | Native EEG quality/battery/rate-quality fields; distinct from waveform samples |
| `pow` | Native channel/band power values, documented as absolute µV²/Hz; not time-domain EEG |
| `met` | Vendor performance estimates; unavailable values remain `null`, `.isActive` flags remain boolean |
| `com` | Native mental-command action string/power estimate |
| `fac` | Native eye/upper/lower facial action strings and powers |
| `sys` | Native training/detection system-event arrays; not treated as a fixed numeric sensor table |

Use the returned `cols`, not hardcoded model indexes. Nested groups stay nested. `cortexSampleView(sample,descriptor)` offers a labelled view alongside raw data, placing nested groups under `group:<index>`; it rejects `sys`, whose event schema is different. No null-to-zero conversion, channel reordering, smoothing, counter correction or vendor-interpolation removal occurs. Exact model/firmware/license capabilities come from the service and its subscription response; unsupported streams fail visibly. [Data subscription](https://emotiv.gitbook.io/cortex-api/data-subscription).

Sample `time` is **Cortex UTC seconds**. Receipt time is host milliseconds. Markers and headset-clock native methods use their own documented units in the parameter hints; a raw native method is never assigned a guessed common clock. Sample rate is taken from actual session headset settings for EEG/motion, and remains undefined for other kinds. Counters can wrap/reset; Cortex interpolation is retained. Source gaps, USB/radio loss, underlying interpolation and cross-batch discontinuities cannot be inferred away by a successful unsubscribe or callback.

For explicit DSP projection:

```js
import { cortexBatchToSignalBlock } from 'health-codec/local/emotiv';

const block = cortexBatchToSignalBlock(eegBatch, {
  channels: ['AF3', 'AF4'],
  unit: 'uV',
});
```

Select channels actually present in this descriptor. Only EEG/motion time-domain batches are supported. New Float64 channel buffers are allocated; raw objects remain intact. Counter/quality/marker columns cannot become amplitudes. Mixed-unit motion groups need separate projections with correct per-group units. Within-batch timestamps must match the native rate (default tolerance 1.01 ms), and interpolation flags reject conversion unless `allowInterpolated:true`. This helper does not resample, remove DC offsets, enforce cross-batch continuity or convert to an LSL acquisition clock. Reset downstream filter state at discontinuities. Existing [processing tools](../../../docs/start/RECIPES.md#streaming-signals) and workers accept the resulting SignalBlock.

## Complete native methods

Use `headset.api.connection().call(method,params)` for scoped tools. It injects this connection's token/session/headset where the documented method accepts them and rejects conflicting overrides. Lifecycle has dedicated `subscribe`, `unsubscribe`, `activate`, `refreshToken` and `close` methods. `headset.api.connection().rpc.call(method,params)` is the complete native escape hatch, with all 50 typed methods; it deliberately bypasses managed scoping and must not change the coordinator's session behind its back.

| Family | Typed methods |
| --- | --- |
| Account/authentication | `getCortexInfo`, `getUserLogin`, `requestAccess`, `hasAccessRight`, `authorize`, `generateNewToken`, `getUserInformation`, `getLicenseInfo`, `configOptOut` |
| Headset/mapping | `queryHeadsets`, `controlDevice`, `updateHeadset`, `updateHeadsetCustomInfo`, `syncWithHeadsetClock`, `configMapping` |
| Sessions/streams | `createSession`, `querySessions`, `updateSession`, `subscribe`, `unsubscribe` |
| Recording/export | `createRecord`, `stopRecord`, `queryRecords`, `getRecordInfos`, `updateRecord`, `deleteRecord`, `exportRecord`, `requestToDownloadRecordData` |
| Markers/subjects | `injectMarker`, `updateMarker`, `createSubject`, `querySubjects`, `updateSubject`, `deleteSubjects`, `getDemographicAttributes` |
| Profiles/training/detection | `queryProfile`, `setupProfile`, `getCurrentProfile`, `loadGuestProfile`, `getDetectionInfo`, `getTrainedSignatureActions`, `getTrainingTime`, `training`, `facialExpressionSignatureType`, `facialExpressionThreshold`, `mentalCommandActionSensitivity`, `mentalCommandActiveAction`, `mentalCommandBrainMap`, `mentalCommandGetSkillRating`, `mentalCommandTrainingThreshold` |

```js
const native = headset.api.connection();
const profiles = await native.call('queryProfile', {});
const record = await native.call('createRecord', {
  title: 'Explicit user session',
});
// Explicitly stop the record, select permitted record IDs and request export if needed.
```

Native optional profile/session alternatives are preserved. Configuration, scan and clock-changing calls are blocked while managed streams are active; stop them first. Native write/export/training/record/marker/opt-out calls remain explicit. Session ownership does not authorize arbitrary record IDs, subject changes or exports for a remote caller: configure your host allowlist and account policy. An accepted request can precede completion; native warnings/system messages may carry progress. No fabricated “export complete” helper is supplied. Export paths refer to the **Cortex service host**, not a browser download folder or remote client's machine. Recording/upload behavior depends on vendor settings/entitlements; a loopback WSS connection does not make vendor recording local-only. This adapter does not change those settings automatically.

## Efficiency, workers and cleanup

The RPC client uses one message listener with up to eight pending requests, monotonic request IDs, 10s operation/open deadlines, 2s graceful close and 1 MiB message/outbound budgets by default. JSON depth/node/array/key bounds reject malformed trees, accessors, sparse arrays, nonfinite or unsafe integral values. A request deadline or cancellation closes the uncertain socket; mutations are not replayed.

EEG defaults to 32 samples/batch, motion to 16; other streams deliver one native event per batch. One serialized async callback queue defaults to four pending batches and a 1 MiB retained raw-byte budget (including an allowance per frame). These are explicit queue/wire limits, not a total JavaScript heap guarantee. Batches are never timed/resampled into invented chunks. Smaller `batchSamples` reduce latency; larger values reduce callback/worker overhead. Consumer stalls beyond the operation bound and queue overflow fail visibly and close the owned session. Producer WebSocket messages have no credit/ACK mechanism; downstream bounds cannot prevent native radio/source loss.

The coordinator, JSON parsing and DSP projection can share a Node worker, transferring only newly allocated signal buffers to a consumer. The real worker test exercises this path over verified local TLS. In browsers use a dedicated worker only where the platform exposes WebSocket and permits the connection. Credentials/host access policy stay inside the appropriate authorized boundary. Do not detach buffers that another component still owns.

Each managed operation rechecks user/session ownership. Session-specific cancellation/close, login/logout/access-decline and active configuration-change warnings fence delivery. Partial subscription failure rolls back acknowledged successful subscriptions; uncertain rollback closes the owned session. `unsubscribe()` returns its native response plus `partialBatches` that the coordinator had not delivered. A common getter exposes that report as `.api.lastStopResult`; callbacks/consumer-owned data remain separate. Completion does not certify a lossless source interval.

`close()` unsubscribes where possible, requests closure of **only its created session**, then closes its socket. It never disconnects the global headset or closes another session. `CortexCloseReport` distinguishes forced teardown, native close acknowledgement and socket closure; `partialSamples` counts partial/early buffers at close, not every queued or application-owned sample. Keep the report before releasing a common connection via its `lastCloseReport` when available. A socket close cannot certify native session cleanup after a service/network failure. Host callbacks that ignore cancellation may continue their own side effects; generation fences prevent their results from reviving this connection.

## Evidence and remaining validation

Reviewed 75 official documentation pages and all 50 method contracts on 2026-10-22. Source hashes, parameter/result inventory, limitations and focused validation are in [emotiv-coverage.json](../../../evidence/coverage/emotiv-coverage.json). Official example reference: [Emotiv/cortex-example](https://github.com/Emotiv/cortex-example), commit `c7f561b91346f746d174a2ea5ddf4247e6fe43b9`, reported Cortex version 4.8.39. No example runtime is imported or bundled.

`contracts.ts` combines documented parameter tables, expected example-derived output fields and explicit core object overrides. Example-derived fields are optional; native extensions remain JSON-typed. Two invalid upstream JSON example blocks were excluded; `queryProfile` has an explicit expected profile-array override. The documentation is not a complete formal output schema, so version/license-dependent fields are not falsely guaranteed. Regenerate from a host-downloaded, SHA-256/size-manifested documentation directory with `node scripts/generate-emotiv-contracts.mjs <docs-directory> [report-json-path]`; research pages are not shipped.

24 focused protocol/coordinator/common-handle tests and six actual Node secure-WebSocket/worker tests pass. Strict main/public consumer and optional Node declarations pass. The TLS tests use short-lived synthetic certificates and synthetic service messages, including certificate/hostname rejection, unfollowed redirects, frame bounds, abort and real worker acquisition. No full-suite rerun, real Launcher/certificate, application credentials, paid quota, vendor records/exports, headset, physical signal, mobile platform or cloud behavior was tested.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Live Cortex subscription · Core · emotivDevice

`health-codec/local/emotiv` · [Type declarations](../../../dist/local/emotiv.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `emotivDevice(mapping)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `stats`, `call`, `subscribe`, `unsubscribe`, `activate`, `refreshToken`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Selection = Parameters<typeof emotivDevice>[0];
type Definition = ReturnType<typeof emotivDevice<Selection>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  mapping: Parameters<typeof emotivDevice>[0];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof emotivDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

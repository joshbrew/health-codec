# COROS

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/COROS.md) · [API reference and types](#api-reference-and-types)

**Compare a workout with sleep and recovery records.** Connect an authorized COROS account through its MCP service.

**External resources** · [COROS MCP server](https://github.com/coroslab/COROS-MCP)

<details>
<summary>Supported formats and testing limits</summary>

Authorized COROS MCP read client

Typed read client implemented. Live OAuth, account entitlements and device data acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read sleep once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Save a response](#save-a-response)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Sleep · Cloud request · `corosDevice`

#### Setup

Run on your server. Use an authorized account. Keep account tokens on the server. [Account setup](../../../docs/wearables/COROS.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `rpc`. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions, request })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { corosDevice } from 'health-codec/api/sources/coros';
import { createCorosClient } from 'health-codec/cloud/coros';

export async function runSensor({ clientOptions, request }) {
  const client = createCorosClient(clientOptions);
  const sensor = corosDevice(client);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getSleep(request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `sleep`. Look for `content`, `structuredContent`, `isError`. The connection closes after the read.

To try beat intervals or variability (hrv), change `device.getSleep(request)` to `device.getHrv()` in the task. Look under `result.data.hrv`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Sleep | `device.getSleep()` | `result.data.sleep` | `content`, `structuredContent`, `isError` |
| Beat intervals or variability (HRV) | `device.getHrv()` | `result.data.hrv` | `content`, `structuredContent`, `isError` |
| Heart rate | `device.getHeartRate()` | `result.data.heartRate` | `content`, `structuredContent`, `isError` |
| Activity | `device.getActivity()` | `result.data.activity` | `content`, `structuredContent`, `isError` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `content`, `structuredContent`, `isError` |
| Devices | `device.getDevices()` | `result.data.devices` | `content`, `structuredContent`, `isError` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `call`, `listTools`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.getSleep(request);
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Read two metrics together

Read two metrics in sequence. Check the result for each metric separately.

~~~js
const batch = await device.getData({
  sleep: undefined,
  hrv: undefined,
});

console.log(batch.results.sleep);
console.log(batch.results.hrv);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `corosDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `coros`. [Full guide](../../../docs/wearables/COROS.md). [Machine-readable routes](integration.json).

- cloud: MCP read client implemented; live OAuth/account validation pending. Sources: [cloud/client.ts](cloud/client.ts), [cloud/tools.ts](cloud/tools.ts), [device.ts](device.ts). Imports: `health-codec/cloud/coros`, `health-codec/api/sources`.

Common typed handle: [corosDevice](device.ts) from `health-codec/api/sources`; full native tools use only `.api`.

Imports are inert. See the guide for scope, clocks, permissions and validation limits.

<!-- generated driver guide -->

## COROS MCP

Independent typed read integration for COROS's official OAuth/MCP service. This is distinct from the Partner REST API. The self-service route requires each user to authorize their own account; it does not grant arbitrary-user access, webhook subscription, or partner activity sync. No COROS SDK/MCP SDK/old package is required at runtime.

```ts
import { createCorosHttpClient } from 'health-codec/cloud/coros';
import { corosDevice } from 'health-codec/api/sources/coros';

const watch = await createHealthApi({
  watch: corosDevice(
    createCorosHttpClient({ region: 'us', accessToken: hostTokenGetter }),
  ),
}).start('watch');
const sleep = await watch.getSleep({ days: 7 });
const hrv = await watch.getHrv({ days: 7 });
await watch.api.tools.queryRecoveryStatus();
await watch.disconnect();
```

`hostTokenGetter` can retrieve an already-authorized current token from the host token manager. It must be bounded; cancellation cannot forcibly terminate an arbitrary callback that ignores it. Constructing the client does not initialize MCP, query an account, perform login, register an application, start polling or write files. Common setup activates the configured client; the first actual read lazily negotiates the remote session. Closing the device closes its owned client/session. Do not share an owned client across independently disconnectable handles.

## Native tools and types

`watch.api` preserves the exact native client. `client.tools` has all 27 documented read/export operations with field-level parameter hints; `client.call(name,input,options)` has the same typed request map. `listTools({cursor})` returns one live catalog page and its native JSON schemas. It does not execute descriptions, follow links, automatically paginate, or enable newly discovered writes. The static read allowlist remains authoritative even if remote discovery advertises write tools.

| Group | Native tools |
| --- | --- |
| Activities | querySportRecords, getActivityDetail, analyzeActivityDetail, queryActivityLapData, queryCustomActivityLapData |
| Explicit FIT export | downloadActivityFitFiles, queryActivityFitFileDownloadUrls |
| Health | queryDailyHealthData, querySleepOverview, querySleepHrv, queryAvgHeartRate, queryRestingHeartRate, queryStressLevel, queryHealthCheckTimeSeries, queryStressTimeSeries, queryRecoveryStatus, queryMenstruationCycles |
| Training reads | queryFitnessAssessmentOverview, queryTrainingLoadAssessment, queryTrainingSchedule, queryTrainingPlanLibrary, queryTrainingPlanDetails, queryWorkoutLibrary, queryWorkoutDetails, queryScheduledWorkoutDetails |
| Identity/devices | queryUserInfo, queryDevices |

Results retain native `content`, optional `structuredContent`, `isError` and extensions. Many upstream examples are formatted text, not structured numeric records. No prose-table parser invents sleep stages, numerical HRV, sample clocks or arrays. `structuredContent` stays open until the vendor publishes/advertises its exact output schema. Native `isError:true` is retained as a tool result; a common `status:'ok'` means the transport call returned a valid native result, not that the vendor tool's operation succeeded. Inspect `isError`.

Common getters cover sleep, HRV, average/resting HR, activity, profile and devices. Common wrappers supply documented defaults for otherwise verbose native arguments; `.api.tools` retains the full native contract. Dates use native yyyyMMdd and the COROS account timezone. Sleep dates are wake-up dates. HRV is the vendor's reported result, not a derived raw-waveform measure. `queryHealthCheckTimeSeries` returns the latest complete check, not all checks; recovery status is current only. Explicit stress time ranges are limited to seven calendar days.

Runtime checks enforce the documented field names, required parameters, primitive/array types, valid calendar labels, bounded arguments, relevant days/limits and paired activity ID/sport type for files. Live `inputSchema` may be stricter than the published "main parameters" tables; an upstream rejection is returned without speculative parameter retries. Unknown operations are rejected locally.

## Transport, ownership and efficiency

`createCorosClient({rpc})` also accepts a host-owned structural MCP request transport. `createCorosHttpTransport`/`createCorosHttpClient` provide an independent browser/Node Streamable HTTP implementation. Region is explicit: global, mainland China, Europe or US. Only the four documented COROS HTTPS endpoints are built in. Region redirects are refused; credentials are never silently forwarded to a new host. Custom/local test transport belongs in the injected RPC/fetch boundary, not an account-supplied endpoint.

The HTTP route supports the vendor-documented MCP version 2025-06-18, initialization/initialized notification, session IDs/protocol headers, bounded JSON and incremental SSE POST replies, exact response IDs and native tool errors. There is one pending request per owned session, with no hidden queue, background GET stream, polling, reconnect, replay, SSE resumption, sampling, elicitation or executable prompt handling. A failed/aborted request fences the transport closed; explicitly close/disconnect to attempt session DELETE. Server requests requiring unsupported client behavior fail visibly. No repeated automatic initialization or protocol downgrade is attempted after failure.

Default limits: 30-second fetch deadline, 4 MiB response and 64 KiB request body, with explicit maxima. Standard fetch/response readers honor AbortSignal. SSE parsing stops and cancels the response when the matching result arrives. Native text, resources/base64 content and structured JSON remain intact; unsafe JSON integers are preserved as decimal strings. Redirects/cookies/referrer transmission are disabled. HTTP abort cannot prove cancellation of remote tool execution; session cleanup is best effort and endpoint behavior applies. DELETE 404/405 is accepted as expired/unsupported session termination; other errors remain visible. No close operation revokes the user's account grant.

`allowFiles:true` is required for either FIT export tool, including direct transport calls. They share the vendor quota of 50 files per platform user per 24 hours, up to ten per call. File responses/URLs remain native. No returned link, local path, resource reference or embedded content is executed, fetched, written to disk or recorded into Drive automatically. Keep temporary URLs/embedded files out of routine health-history polling/storage. Use existing FIT readers only after an explicit authorized download.

Host applications can poll explicit common/native reads with their normal scheduler and account quota policy. This service provides reports/recent windows rather than a complete raw archive contract; no durable exact-object/deletion mirror or gap-free daily history is claimed. The Partner REST API remains separately approval-gated. Browser CORS/live MCP policy and physical watch/model compatibility are unvalidated.

## OAuth lifecycle

`createCorosOAuth({region})` provides explicit dynamic public-client registration, authorization URL construction with mandatory state/S256 verifier and MCP resource audience, form code exchange and refresh. The host owns random verifier/state creation, one-use transaction binding, registered redirect, callback HTTP handler, encrypted storage and serialized refresh. No password is accepted, no browser is controlled and no external registration or token flow runs merely by import.

The official scopes are `openid offline_access mcp.tools`. Client metadata registration is explicit, not repeated on refresh. Keep the same client ID for its refresh token. Persist the returned token set before reads; retained refresh tokens follow standard omitted-token semantics while returned rotated tokens replace them. Actual `expires_in` controls expiry. No endpoint or unverified JWT claim is treated as proof of a different participant's identity. The official profile tool returns native reports; map/verify identity only against a trusted current account contract. No token revocation endpoint is guessed.

Public OAuth endpoints are fixed per selected region: `/connect/register`, `/oauth2/authorize`, `/oauth2/token`; resource is `/mcp`. All responses/request bodies have bounds; error text, credentials and token material are not emitted as diagnostics. Live registration/consent/token/CORS/refresh behavior remains to be validated with a consenting account.

## Sources and audit

[Official COROS MCP repository](https://github.com/coroslab/COROS-MCP), [tool guide](https://github.com/coroslab/COROS-MCP/blob/main/docs/en/tools.md), [setup and regional endpoints](https://github.com/coroslab/COROS-MCP/blob/main/docs/en/getting-started.md), [official OAuth helper reference](https://github.com/coroslab/COROS-MCP/blob/main/skill/coros_mcp_login_gateway/scripts/coros_mcp_login.py), [self-service access](https://support.coros.com/hc/en-us/articles/53181619102996-Build-on-COROS-MCP), [Partner REST access](https://support.coros.com/hc/en-us/articles/53181766856724-Partner-API-Access), and [MCP 2025-06-18 transport specification](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports).

Reviewed 2026-10-22. [Machine-readable coverage](../../../evidence/coverage/coros-coverage.json) records tools, source hashes and exclusions. Focused synthetic JSON/SSE/session/OAuth/type and loopback checks are used; no live login/token/watch or account data was used. No upstream skill instructions were executed; its public source was reference material for the protocol only.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Cloud request · Core · corosDevice

`health-codec/api/sources/coros` · [Type declarations](../../../dist/integrations/coros/device.d.ts) · [Client types](../../../dist/cloud/coros.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createCorosClient(clientOptions)` | The client to pass to `corosDevice`. |
| `corosDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep(request)` or `await device.getSleep()` | `result.data.sleep` |
| `await device.getHrv()` | `result.data.hrv` |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getDevices()` | `result.data.devices` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `call`, `listTools`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Driver = ReturnType<typeof corosDevice>;

type SensorInputs = {
  clientOptions: Parameters<typeof createCorosClient>[0];
  request: Parameters<Driver['getSleep']>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof corosDevice>;
type ClientOptions = Parameters<typeof createCorosClient>[0];
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getSleep']>;
type Reply = Awaited<ReturnType<Device['getSleep']>>;
type SleepData = typeof result.data.sleep;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'sleep'
  | 'hrv'
  | 'heartRate'
  | 'activity'
  | 'profile'
  | 'devices'
>['data'];

type Native = Device['api'];
~~~

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

# Fitbit

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/health-services/GOOGLE-HEALTH.md) · [API reference and types](#api-reference-and-types)

**Read sleep, steps and heart rate after Fitbit syncs.** Connect the wearer’s Google Health account and request permission for each record type.

**External resources** · [Google Health overview](https://developers.google.com/health/about) · [REST reference](https://developers.google.com/health/reference/rest) · [Data types](https://developers.google.com/health/data-types)

<details>
<summary>Supported formats and testing limits</summary>

Google Health REST through the shared Google Health provider

Synthetic OAuth, storage, window and signature checks. Live Google project/user/data acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read sleep once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Save pages](#save-up-to-two-sleep-pages)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Sleep · Cloud request · `googleHealthDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/health-services/GOOGLE-HEALTH.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `accessToken`, `scopes`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { googleHealthDevice } from 'health-codec/api/sources/google-health';
import {
  createGoogleHealthDataClient,
} from 'health-codec/cloud/google-health';

export async function runSensor({ clientOptions }) {
  const client = createGoogleHealthDataClient(clientOptions);
  const sensor = googleHealthDevice(client);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getSleep();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `sleep`. Look for `dataPoints`, `nextPageToken`. The connection closes after the read.

To try heart rate, change `device.getSleep()` to `device.getHeartRate()` in the task. Look under `result.data.heartRate`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Sleep | `device.getSleep()` | `result.data.sleep` | `dataPoints`, `nextPageToken` |
| Heart rate | `device.getHeartRate()` | `result.data.heartRate` | `dataPoints`, `nextPageToken` |
| Beat intervals or variability (HRV) | `device.getHrv()` | `result.data.hrv` | `dataPoints`, `nextPageToken` |
| Steps | `device.getSteps()` | `result.data.steps` | `dataPoints`, `nextPageToken` |
| Activity | `device.getActivity()` | `result.data.activity` | `dataPoints`, `nextPageToken` |
| Glucose | `device.getGlucose()` | `result.data.glucose` | `dataPoints`, `nextPageToken` |
| Weight | `device.getWeight()` | `result.data.weight` | `dataPoints`, `nextPageToken` |
| Nutrition | `device.getNutrition()` | `result.data.nutrition` | `dataPoints`, `nextPageToken` |
| Hydration | `device.getHydration()` | `result.data.hydration` | `dataPoints`, `nextPageToken` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `autoRunningStrideLengthMm`, `name`, `autoWalkingStrideLengthMm`, `membershipStartDate` |
| Devices | `device.getDevices()` | `result.data.devices` | `pairedDevices`, `nextPageToken` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `identity`, `profile`, `settings`, `irnProfile`, `list`, `reconcile`, `get`, `rollUp`, `dailyRollUp` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save up to two sleep pages

Use your storage function `saveBatch` to store each response with its original payload. Follow the returned token only after a successful write. Keep the same filters across pages.

~~~js
const first = await device.getSleep();
if (first.status !== 'ok') throw first;
await saveBatch([first]);

const token = first.data.sleep.nextPageToken;
if (token) {
  const next = await device.getSleep({ pageToken: token });
  if (next.status !== 'ok') throw next;
  await saveBatch([next]);
}
~~~

#### Read two metrics together

Read two metrics in sequence. Check the result for each metric separately.

~~~js
const batch = await device.getData({
  sleep: undefined,
  heartRate: undefined,
});

console.log(batch.results.sleep);
console.log(batch.results.heartRate);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `googleHealthDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `fitbit`. [Full guide](../../../docs/health-services/GOOGLE-HEALTH.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [google-health.ts](../google-health/cloud/google-health.ts) | `health-codec/cloud/google-health` |

Common handles: [googleHealthDevice](../google-health/device.ts) (`health-codec/api/sources/google-health`). The native tools property is `.api`; common getters/streams remain on the handle.

Shared implementations: [Shared family](../google-health).

Uses the Google Health implementation and googleHealthDevice; no duplicate client.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Cloud request · Core · googleHealthDevice

`health-codec/api/sources/google-health` · [Type declarations](../../../dist/integrations/google-health/device.d.ts) · [Client types](../../../dist/cloud/google-health.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createGoogleHealthDataClient(clientOptions)` | The client to pass to `googleHealthDevice`. |
| `googleHealthDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep()` | `result.data.sleep` |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `await device.getHrv()` | `result.data.hrv` |
| `await device.getSteps()` | `result.data.steps` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getGlucose()` | `result.data.glucose` |
| `await device.getWeight()` | `result.data.weight` |
| `await device.getNutrition()` | `result.data.nutrition` |
| `await device.getHydration()` | `result.data.hydration` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getDevices()` | `result.data.devices` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `identity`, `profile`, `settings`, `irnProfile`, `list`, `reconcile`, `get`, `rollUp`, `dailyRollUp` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  clientOptions: Parameters<typeof createGoogleHealthDataClient>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof googleHealthDevice>;
type ClientOptions = Parameters<typeof createGoogleHealthDataClient>[0];
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getSleep']>;
type Reply = Awaited<ReturnType<Device['getSleep']>>;
type SleepData = typeof result.data.sleep;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'sleep'
  | 'heartRate'
  | 'hrv'
  | 'steps'
  | 'activity'
  | 'glucose'
  | 'weight'
  | 'nutrition'
  | 'hydration'
  | 'profile'
  | 'devices'
>['data'];

type Native = Device['api'];
~~~

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

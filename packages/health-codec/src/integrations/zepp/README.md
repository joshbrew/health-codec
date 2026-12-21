# Zepp / Amazfit

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/ZEPP.md) · [API reference and types](#api-reference-and-types) · [Example](../../../docs/start/RECIPES.md#zepp-watch-to-google-drive-and-sheets)

**Show the latest watch update, including heart rate, steps and sleep.** Use a snapshot from the watch receiver or saved archive. The example also works with the sample below.

**External resources** · [Supported watches](https://docs.zepp.com/docs/reference/related-resources/device-list/) · [Compatibility](https://docs.zepp.com/docs/guides/framework/device/compatibility/) · [Permissions](https://docs.zepp.com/docs/reference/device-app-api/newAPI/app/requestPermission/) · [Google Sheets setup](https://developers.google.com/sheets/api/quickstart/nodejs)

<details>
<summary>Supported formats and testing limits</summary>

GTR4 app/foreground/background → phone → host → Drive/Sheets

Watch build, synthetic queues and selected software checks. Physical GTR4, background reliability and live Google acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read heart rate once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Try sample data](#try-it-without-a-device-or-account) · [Save a response](#save-a-response) · [Try a command](#device-commands)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-zepp-0.1.0.tgz
~~~

Install the watch app and pair the companion first for live uploads. For stored snapshots, connect the authorized account or archive reader. The optional Google OAuth host uses google-auth-library@11.3.1.

### Heart rate · Synced watch snapshot · `zeppSnapshotDevice`

#### Setup

This reads one saved watch update. Pass a fresh snapshot each time. [Set up watch uploads](../../../docs/start/RECIPES.md#zepp-watch-to-google-drive-and-sheets) if you need the data source.

| Pass in | Where it comes from |
| --- | --- |
| `snapshot` | One decoded Zepp snapshot from your receiver or an authorized archive. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ snapshot })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { zeppSnapshotDevice } from 'health-codec-zepp/device';

export async function runSensor({ snapshot }) {
  const client = { readSnapshot: () => snapshot };
  const sensor = zeppSnapshotDevice(client);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.dir(result.data, { depth: 4 });
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `current`, `last`, `resting`. The connection closes after the read.

To try steps, change `device.getHeartRate()` to `device.getSteps()` in the task. Look under `result.data.steps`.

##### Try it without a device or account

Save the block above as `sensor.mjs`. Add these lines at the bottom and run `node sensor.mjs`. Look for `current: 72` in the output. Remove these test lines when you connect your own data.

~~~javascript
await runSensor({
  snapshot: {
    schema: 'health-codec.zepp.snapshot.v1',
    observedAt: 0,
    heartRate: { current: 72 },
  },
});
~~~

**No data?** Confirm the watch has synced and the chosen field is present in the snapshot.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `result.data.heartRate` | `current`, `last`, `resting`, `samples` |
| Steps | `device.getSteps()` | `result.data.steps` | `current`, `target` |
| Sleep | `device.getSleep()` | `result.data.sleep` | `info`, `stages`, `stageConstants` |
| Oxygen saturation | `device.getOxygenSaturation()` | `result.data.oxygenSaturation` | `value`, `time`, `retCode` |
| Temperature | `device.getTemperature()` | `result.data.temperature` | `current`, `time` |
| Motion | `device.getAccelerometer()` | `result.data.accelerometer` | `samples` |
| Rotation | `device.getGyroscope()` | `result.data.gyroscope` | `samples` |

Call a getter again to refresh the data. This connection has no live subscription.

The defaults are heart rate, steps and sleep. For oxygen, for example, pass `{ metrics: ['bloodOxygen'] }` to `health.start` as the second argument and use `getOxygenSaturation()`. Temperature uses `skinTemperature`. The watch must have uploaded that field.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('snapshot')` |
| `device.api` | `readSnapshot` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.getHeartRate();
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Read two metrics together

Read two metrics in sequence. Check the result for each metric separately.

~~~js
const batch = await device.getData({
  heartRate: undefined,
  steps: undefined,
});

console.log(batch.results.heartRate);
console.log(batch.results.steps);
~~~

#### Device commands

Request `snapshot` through the shared command API.

~~~js
const response = await device.command('snapshot');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. The watch uploader runs independently. Stop any refresh timer your app started.

[API reference and types for `zeppSnapshotDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `zepp`. [Full guide](../../../docs/wearables/ZEPP.md). [Machine-readable routes](integration.json).

Selected review **3/3 complete**, overall **partial/gated**: [final model/access sources](final-source.json) and the [setup matrix](../../../docs/wearables/ZEPP-MODELS.md) separate watch API/layout, Ring, Pro, store provenance and approved cloud access. The [common watch/archive workflow](../../../../health-codec-zepp/DEVICE.md) provides `zeppSnapshotDevice` from `health-codec-zepp/device`; [workflow sources](workflow-source.json) document native clocks/subscriptions and Google access. The [Helio Strap broadcast handle](../helio-strap/README.md) remains separate. Existing Google delivery remains the selected cloud bypass.

- native: watch app and passive App Service implemented; physical GTR 4 validation pending. Sources: [../../../../health-codec-zepp/app/lib/sensors.js](../../../../health-codec-zepp/app/lib/sensors.js), [../../../../health-codec-zepp/app/app-service/collector.js](../../../../health-codec-zepp/app/app-service/collector.js), [../../../../health-codec-zepp/README.md](../../../../health-codec-zepp/README.md). Imports: `health-codec-zepp/data`.
- cloud: Google Drive bypass implemented; live account validation pending. Sources: [../../../../health-codec-zepp/lib/google-drive.mjs](../../../../health-codec-zepp/lib/google-drive.mjs), [../../../../health-codec-zepp/lib/queue.mjs](../../../../health-codec-zepp/lib/queue.mjs), [../../../../health-codec-zepp/server/google-host.mjs](../../../../health-codec-zepp/server/google-host.mjs), [../../../../health-codec-zepp/GOOGLE.md](../../../../health-codec-zepp/GOOGLE.md). Imports: `health-codec-zepp/google-drive`, `health-codec-zepp/queue`, `health-codec-zepp/server`.
- cloud: Zepp Cloud expected-model research only; client deferred in favor of Google. Sources: [cloud/models.ts](cloud/models.ts). Imports: No runnable route.



Imports are inert. See the guide for scope, clocks, permissions and validation limits.

<!-- generated driver guide -->

## Zepp / Amazfit

Selected public software review **3/3 complete**; overall family **partial/gated**. [Helio Strap broadcast](../../../docs/wearables/HELIO-STRAP.md) and the optional [watch/Google common workflow](../../../../health-codec-zepp/DEVICE.md) provide typed native/common access. The [model and setup matrix](../../../docs/wearables/ZEPP-MODELS.md) separates watch API/layout requirements, Ring, Pro components, phone-store provenance and partner-cloud approval. Background permission setup now handles immediate/late/duplicate results and changed selection. [Final observations](final-source.json), [final audit](../../../evidence/audits/zepp-final-audit.json). Physical/accounts remain deferred; simulator stays paused.

The [standalone Zepp package](../../../../health-codec-zepp/README.md) owns the watch app, companion and optional Google host. [Google dataset/API guide](../../../../health-codec-zepp/GOOGLE.md). [Route metadata](integration.json). [Coverage audit](../../../evidence/coverage/zepp-coverage.json).

The watch sends selected native readings through the Zepp phone companion and authenticated host to the user's Drive archive. One-minute delivery is the default for foreground batches and passive background snapshots. The watch settings expose 18 selectable readings, including foreground motion, GPS, barometer and compass. Optional Google Sheets sync publishes sparse, timestamped rows with source identity. The Task Manager Wearable data dashboard reads the spreadsheet and imports reviewed values to the active profile. Named reader/editor grants and link-public reading remain explicit owner actions. [Collection and import guide](../../../../health-codec-zepp/GOOGLE.md)

Public imports belong to optional `health-codec-zepp/{device,data,google-drive,queue,server}`. Only `/device` needs the optional `health-codec` peer; data/Drive/queue/server do not. Core gains no Zepp/Google dependency. API-level 3.0+ is required by the watch app's App Service/LocalStorage. See the standalone guide for GTR 4 firmware, registration and physical phone HTTPS setup.

The updated preflight passed 58 focused checks, strict types, the official GTR 4 build, isolated package installs and an Edge module worker. The portable server works without core or the Google SDK. Real-watch background behavior and live Google-account delivery remain pending.

`cloud/models.ts` remains expected-model research, not a client or live entitlement. Current [partner onboarding](https://devopen.zepp.com/docs/getting-started/partner-onboarding) requires enterprise/application/data approval and distinguishes health-summary push from activity FIT ping-pull. No universal polling is inferred, and the requested Google bypass remains intact. No enterprise access, private strap history or Helio Ring native sensor compatibility is claimed.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Heart rate · Synced watch snapshot · Zepp · zeppSnapshotDevice

`health-codec-zepp/device` · [Type declarations](../../../../health-codec-zepp/lib/device.d.mts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `zeppSnapshotDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `await device.getSteps()` | `result.data.steps` |
| `await device.getSleep()` | `result.data.sleep` |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `await device.getTemperature()` | `result.data.temperature` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getGyroscope()` | `result.data.gyroscope` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `await device.command('snapshot')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `readSnapshot` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Client = Parameters<typeof zeppSnapshotDevice>[0];

type SensorInputs = {
  snapshot: Awaited<ReturnType<Client['readSnapshot']>>;
};
~~~

The typed function starts with `export async function runSensor({ snapshot }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof zeppSnapshotDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'heartRate'
  | 'steps'
  | 'sleep'
  | 'oxygenSaturation'
  | 'temperature'
  | 'accelerometer'
  | 'gyroscope'
>['data'];

type Native = Device['api'];
~~~

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

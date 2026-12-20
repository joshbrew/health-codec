# Zepp / Amazfit

<!-- generated overview -->

[Driver directory](../README.md#watches-and-rings) · [Guide](../../../docs/wearables/ZEPP.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md) · [Example](../../../docs/start/RECIPES.md#zepp-watch-to-google-drive-and-sheets)

**GTR4 app/foreground/background → phone → host → Drive/Sheets**

Watch build, synthetic queues and selected software checks. Physical GTR4, background reliability and live Google acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-zepp-0.1.0.tgz
~~~

Install the watch app and pair the companion first for live uploads. For stored snapshots, connect the authorized account or archive reader. The optional Google OAuth host uses google-auth-library@11.3.1.

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Synced watch snapshot · `zeppSnapshotDevice`

#### Setup

**Watch data** · Use `health-codec-zepp` with the core package.

Pass the configured snapshot client for the selected wearer. Read the latest available snapshot after the watch and companion have synced.

~~~js
import { createHealthApi } from 'health-codec/api';
import { zeppSnapshotDevice } from 'health-codec-zepp/device';

const sensor = zeppSnapshotDevice(client);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor');

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `zeppSnapshotDevice` |
| --- | --- |
| Read once | `getHeartRate()`, `getSteps()`, `getSleep()`, `getOxygenSaturation()`, `getTemperature()`, `getAccelerometer()`, `getGyroscope()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| Commands | `device.command('snapshot')` |
| `device.api` | `readSnapshot` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `heartRate` | `current`, `last`, `resting`, `samples` |
| `steps` | `current`, `target` |
| `sleep` | `info`, `stages`, `stageConstants` |
| `oxygenSaturation` | `value`, `time`, `retCode` |
| `temperature` | `current`, `time` |
| `accelerometer`, `gyroscope` | `samples` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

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

`cloud/models.ts` remains expected-model research,not a client or live entitlement. Current [partner onboarding](https://devopen.zepp.com/docs/getting-started/partner-onboarding) requires enterprise/application/data approval and distinguishes health-summary push from activity FIT ping-pull. No universal polling is inferred,and the requested Google bypass remains intact. No enterprise access,private strap history or Helio Ring native sensor compatibility is claimed.

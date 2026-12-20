# Fitbit

<!-- generated overview -->

[Driver directory](../README.md#watches-and-rings) · [Guide](../../../docs/health-services/GOOGLE-HEALTH.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Google Health REST through the shared Google Health provider**

Synthetic OAuth, storage, window and signature checks. Live Google project/user/data acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Set up and read once

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Account data** · Run the client on a trusted host. Keep credentials there and handle renewals in the app.

Use the authorized account and check the [provider guide](../../../docs/health-services/GOOGLE-HEALTH.md) for grants and query limits.

Pass `request`, `accessToken`, `scopes` in `clientOptions`. Supply the HTTP request function from your host.

~~~js
import { createHealthApi } from 'health-codec/api';
import { googleHealthDevice } from 'health-codec/api/sources/google-health';
import {
  createGoogleHealthDataClient,
} from 'health-codec/cloud/google-health';

const client = createGoogleHealthDataClient(clientOptions);
const sensor = googleHealthDevice(client);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor');

  const result = await device.getSleep();

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `googleHealthDevice` |
| --- | --- |
| Read once | `getSleep()`, `getHeartRate()`, `getHrv()`, `getSteps()`, `getActivity()`, `getGlucose()`, `getWeight()`, `getNutrition()`, `getHydration()`, `getProfile()`, `getDevices()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| `device.api` | `identity`, `profile`, `settings`, `irnProfile`, `list`, `reconcile`, `get`, `rollUp`, `dailyRollUp` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

Read two metrics in sequence. Check the result for each metric separately.

~~~js
const batch = await device.getData({
  sleep: undefined,
  heartRate: undefined,
});

console.log(batch.results.sleep);
console.log(batch.results.heartRate);
~~~

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

Integration ID: `fitbit`. [Full guide](../../../docs/health-services/GOOGLE-HEALTH.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [google-health.ts](../google-health/cloud/google-health.ts) | `health-codec/cloud/google-health` |

Common handles: [googleHealthDevice](../google-health/device.ts) (`health-codec/api/sources/google-health`). The native tools property is `.api`; common getters/streams remain on the handle.

Shared implementations: [Shared family](../google-health).

Uses the Google Health implementation and googleHealthDevice; no duplicate client.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

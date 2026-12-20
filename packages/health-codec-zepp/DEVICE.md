# Common watch and archive access

Install `health-codec` and `health-codec-zepp` when using `health-codec-zepp/device`. Core is an optional peer: the existing data, Drive, queue and server entries work without it. The device entry imports only the common coordinator and portable snapshot validator. It does not load a server, Google SDK, phone bridge, radio driver, watch build tools or other device profiles.

```js
import { createHealthApi } from 'health-codec/api';
import { zeppSnapshotDevice } from 'health-codec-zepp/device';

// receiver is an existing authenticated local receiver or Google host.
const watch = createHealthApi({
  watch: zeppSnapshotDevice({
    readSnapshot: () => receiver.latest()?.raw ?? null,
  }),
}).device('watch');
await watch.start({ metrics: ['heartRate', 'steps', 'sleep'] });
const sleep = await watch.getSleep();
if (sleep.status === 'ok') console.log(sleep.data.sleep.info?.totalTime);
const together = await watch.command('snapshot'); // One acquisition, all selected metrics.
await watch.disconnect();
```

`start()` configures this handle. It does not start the watch, prompt for permissions, change sharing or log into Google. The host supplies acquisition once, with `readSnapshot({ signal, metrics })`. Forward those options to the underlying transport when possible. A direct receiver lookup is synchronous; an HTTP or worker client can await a response. The callback returns the canonical `ZeppSnapshot`, or `null` if nothing is available. Getters acquire independently; use `command('snapshot')` when all metrics must come from one capture.

The native client is preserved exactly on `.api`, including any additional typed operations you supply. Common disconnect cancels/fences pending reads and allows a new start. It does not close a shared receiver, invalidate host tokens or stop someone else's polling job. The host owns those operations and must close them when appropriate. Use the common coordinator's concurrency/deadline options for bounded requests; callbacks must honor their signal to stop their underlying work. No interval or polling task is installed by this adapter.

## Reading a Google archive record

Keep the existing Google archive format. A validated manifest gives exact file IDs, resource keys and SHA-256 hashes. Pick an explicit record instead of assuming that file order means newest. This example uses a recipient's token obtained by the host's existing login/refresh workflow:

```js
import {
  parseDriveBatch,
  readGoogleDriveFile,
} from 'health-codec-zepp/google-drive';

// manifest has already passed validateManifest(); descriptor belongs to its batches.
const source = {
  async readSnapshot({ signal }) {
    const text = await readGoogleDriveFile({
      fileId: descriptor.fileId,
      resourceKey: descriptor.resourceKey,
      accessToken: await getRecipientAccessToken(),
      signal,
    });
    const batch = await parseDriveBatch(text, descriptor.sha256);
    if (batch.datasetId !== manifest.datasetId)
      throw new Error('dataset-mismatch');
    return (
      batch.records.find((row) => row.id === selectedRecordId)?.data ?? null
    );
  },
};
const archived = createHealthApi({
  watch: zeppSnapshotDevice(source),
}).device('watch');
await archived.start({ metrics: ['sleep'] });
const result = await archived.getSleep(); // Same data.sleep/raw contract as the receiver.
await archived.disconnect();
```

For an explicitly public file, use `readPublicDriveFile({ fileId, resourceKey, apiKey, signal })` instead. It sends no OAuth header. An API key grants no private access. Named recipients use their own account/token and app authorization; sharing a file does not authorize every app automatically. See [Google ownership and sharing](GOOGLE.md). The fetch adapter combines cancellation with its finite timeout/body limits; injected request handlers must honor `DriveRequest.signal` too. Host token refresh itself remains host-owned. This API does not choose an account, enumerate other users' files or turn on public sharing.

## Expected results and limits

| Operation | Successful common data | Native meaning |
| --- | --- | --- |
| `getHeartRate()` | `data.heartRate: ZeppHeartRate` | Native bpm fields and any buffered foreground callback samples with watch observation times |
| `getSteps()` | `data.steps: ZeppSteps` | Optional native `current` and `target` counts |
| `getSleep()` | `data.sleep: ZeppSleep` | Native info, stages and stage constants; durations and local-midnight-relative boundaries are minutes |
| `getOxygenSaturation()` | `data.oxygenSaturation` | Selected `bloodOxygen` reading with native value, time and result code |
| `getTemperature()` | `data.temperature` | Selected `skinTemperature` reading with native surface temperature and time |
| `getAccelerometer()` | `data.accelerometer` | Callback tuples with observation time and native XYZ in cm/s² |
| `getGyroscope()` | `data.gyroscope` | Callback tuples with observation time and native XYZ in deg/s |
| `command('snapshot')` | `data: ZeppSnapshot` | One validated envelope containing the selected available metrics |

Setup defaults to heart rate, steps and sleep. Opt into other metrics by their snapshot keys. The snapshot command exposes GPS, barometer, compass and passive fields without dedicated common getters. [Sensor and sample fields](GOOGLE.md#dataset-contract)

Getter `raw` is the validated, detached, selected canonical snapshot, not an unrestricted native SDK object. It keeps `schema`, `observedAt`, optional capture/device fields and the original selected metric values. It excludes unselected metrics. This is the same validator/schema used by existing ingestion and Google records, not another interchange format. Additional archive metadata (`source`, `receivedAt`, record IDs) remains on the original typed `DriveRecord`; obtain it through the host client when needed. The common coordinator's `receivedTimeMs` is read completion time, not archive receipt time.

An excluded metric returns `unsupported/metric-not-selected` without acquisition; an absent metric returns `unsupported/metric-unavailable`; no available selected snapshot returns `source-error/snapshot-unavailable`. Invalid input returns a sanitized common failure. Missing data is never fabricated. `observedAt` is device capture UTC milliseconds with no accuracy guarantee; sleep boundaries are not converted to UTC. There is no raw PPG, inferred HRV, full watch-history export or implied streaming/polling endpoint here.

Foreground sensor subscriptions are generation-fenced. Stop invalidates old callbacks before cleanup and clears cached live current. Both native removals are attempted after failures; failed removals remain pending and block restart until an explicit cleanup retry succeeds. Passive snapshots do not register continuous measurement. The watch page exposes a retryable cleanup state. Physical GTR 4, firmware/background operation, battery use and live Google-account acceptance remain deferred; simulator work remains paused.

Primary native references: [HeartRate](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/HeartRate/), [Step](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Step/), [Sleep](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Sleep/), [Time](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Time/).

See the [model/setup matrix](../health-codec/docs/wearables/ZEPP-MODELS.md) for API/layout eligibility, background permission cancellation and separate Ring/Pro/store/cloud gates. The native permission page handles immediate approval, asynchronous results and stale callbacks; the common handle does not substitute for that user-owned watch setup.

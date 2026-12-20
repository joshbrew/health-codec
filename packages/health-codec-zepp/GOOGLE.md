# Google delivery and sensor datasets

This route uploads selected Zepp sensor snapshots to a folder **owned by the signed-in Google user**. It does not call Zepp Cloud. The watch uses Bluetooth to the Zepp companion, which sends to your authenticated host. The host owns Google OAuth, refresh, account routing and upload policy.

[Common device getters](DEVICE.md) let a receiver snapshot or verified archived record supply the same `getHeartRate()`, `getSteps()` and `getSleep()` handles. The envelope and archive format stay canonical. Public/private file readers accept `signal`; the default fetch transport combines caller cancellation with its bounded deadline. Import the common entry only if you need it; it is separate from Google login and server startup.

## Host setup

Explicitly install `google-auth-library@11.3.1` in the host project for Google login/refresh. It is an optional peer; data, queues, portable Drive REST calls and the local receiver do not require it. Importing the host does not load it. An injected OAuth client can also satisfy this boundary. No packages are installed automatically. See [backend isolation](../health-codec/docs/start/BACKENDS.md).

Enable the Google Drive API in your own Google Cloud project. Create a **Web application OAuth client**, configure its consent screen/test users, and register the exact redirect URI `http://127.0.0.1:8789/oauth/callback`. Set `HC_GOOGLE_CLIENT_ID` and `HC_GOOGLE_CLIENT_SECRET` in the host environment using your secret manager. Neither belongs in `app.json`, watch settings, URLs, source files or a published package. See [Google's web-server OAuth guide](https://developers.google.com/identity/protocols/oauth2/web-server).

For persistent hosting and a read-only setup doctor, use the [service CLI](SERVICE.md). External OAuth apps left in Testing have a seven-day refresh-token lifetime for the requested Drive/Calendar scopes; long-running deployments need the applicable production setup and still handle revocation. [Google expiration rules](https://developers.google.com/identity/protocols/oauth2#expiration).

For restart-safe collection, also set `HC_STORE_KEY` to a securely stored, base64-encoded **32-byte random key**, then run `npm run zepp:google`. Keep the same key for subsequent starts. It is not written beside the files. Without it, the host explicitly runs memory-only: credentials, device binding and pending host data do not survive exit. Do not reuse an encrypted data directory under another key; a key mismatch fails closed. File permissions use the host account's OS protection; AES-GCM supplies confidentiality/authentication, not a shared workstation's account policy or forensic erasure.

The dashboard performs Google sign-in, dataset creation, Flush, named recipient reader/editor grants, direct recipient removal and explicit anyone-with-link read access. It shows the actual Drive ACL instead of equating “public off” with “nobody else has access.” OAuth requests only `openid`, `email`, `drive.file`; it uses one-use expiring state, S256 PKCE, verified identity nonce/audience and offline refresh. Refresh is single-flight and saved before reuse. No Google token is returned to the watch/dashboard.

`drive.file` authorizes app-created or explicitly selected/opened files. A recipient's separate app may need Google Picker / Open With to authorize the shared folder/files for that app, or a suitable separately approved read scope. Signing in alone does not grant every file an app can access. The portable reader takes the **recipient's** authorized token; it never lends the owner's token. Resource keys may also be needed for link readers. [Drive sharing](https://developers.google.com/workspace/drive/api/guides/manage-sharing), [resource keys](https://developers.google.com/workspace/drive/api/guides/resource-keys).

The CLI writes ignored `app/lib/bridge-config.js` for the development ingest pair. Physical `build` and `preview` use an unpaired copy. Set both the HTTPS endpoint and its ingest token in Zepp settings on the physical phone. Host credentials stay on the host. The host groups pending uploads before writing Drive batches, with a default flush delay of 60 seconds. Set `HC_ZEPP_DRIVE_FLUSH_SECONDS` to an integer from 15 to 3600 to tune that delay independently of the watch interval.

## Dataset contract

```text
Health Codec · Zepp sensors/           # private, user-owned My Drive folder
  dataset.json                        # typed index, exact batch IDs and SHA-256
  2026-10-22-<content-hash>.json        # immutable bounded batch
  ...
```

The manifest schema is `health-codec.drive.dataset.v1`: `datasetId`, `folderId`, `createdAt` (UTC ms), `source: 'zepp-os'`, explicit unit map and `batches`. Each descriptor has `fileId`, `sha256`, `count`, `startTimeMs`, `endTimeMs`, and optional `resourceKey`. Consumers fetch exact IDs, not arbitrary URLs or assumed anonymous folder listings.

Each `health-codec.drive.batch.v1` batch has the same `datasetId` and an array of records:

```json
{
  "id": "<sha256 of dataset ID + host device ID + native snapshot>",
  "observedAt": 1792627200000,
  "receivedAt": 1792627201200,
  "source": {
    "provider": "zepp-os",
    "deviceId": "<host-assigned>",
    "capture": "background-passive"
  },
  "data": {
    "schema": "health-codec.zepp.snapshot.v1",
    "observedAt": 1792627200000,
    "capture": "background-passive",
    "steps": { "current": 0, "target": 6000 }
  },
  "summary": { "steps": { "current": 0, "target": 6000, "unit": "count" } }
}
```

`data` retains the selected native metric values without changing units or substituting zero for unavailable data. `summary` provides a compact view alongside them. The envelope adds source/clock context; it does not claim that a device UTC clock is synchronized or that the last heart-rate reading occurred at the snapshot time. `receivedAt` is host enqueue time, separate from the watch's `observedAt`. Retried records retain their first queued receipt time.

| Snapshot member | Expected native output |
| --- | --- |
| `heartRate` | `current`, `last`, `resting`: optional finite number or null; bpm. Foreground callbacks populate current; passive background current is null. Native zero/sentinel values remain native. |
| `heartRate.samples` | Up to 512 ordered callback readings with `bpm` and app-observed watch `observedAt` in ms. `dropped` reports overflow. The summary includes the count and leaves full samples under `data`. |
| `steps` | `current`, `target`: optional finite number or null; count. |
| `sleep.info` | `score`, `deepTime`, `startTime`, `endTime`, `totalTime`: optional finite numbers. Durations are minutes; start/end are minutes relative to native local midnight. |
| `sleep.stages` | Array of `{model,start,stop}`; stage codes interpreted using `stageConstants`; stage start/stop use native midnight-relative minutes, not UTC timestamps. |
| `sleep.stageConstants` | Native `WAKE_STAGE`, `REM_STAGE`, `LIGHT_STAGE`, `DEEP_STAGE` numeric codes. |
| `device` | Optional model string and width/height, without account identifiers. |
| `capture` | `manual`, `foreground-live` or `background-passive`. |
| `part` | Zero-based index when a large collection window is split for Bluetooth delivery. |
| Optional passive fields | `calories` in kcal, `distance` in SDK units, `standing` hours, `fatBurning` minutes, `pai` native scores, `bloodOxygen` native value/time/result code, `stress` native value/time, `skinTemperature` native surface temperature/time, `wearStatus` native status and `battery` percent. |
| Native metric `updates` | Foreground steps, calories burned, distance, standing, fat-burning time, blood oxygen, stress, wear status and battery can include up to 256 timestamped native change readings each. |
| `accelerometer`, `gyroscope` | Foreground tuples `[observedAt, x, y, z]` in cm/s² and deg/s respectively. Up to 2,048 callbacks per sensor per buffer. |
| `location`, `barometer`, `compass` | Foreground tuples `[observedAt, latitude, longitude]` in WGS84 decimal degrees, `[observedAt, pressureHpa, altitudeM]`, and `[observedAt, headingDegrees]`. Up to 256 callbacks each. |

The snapshot schema retains compatibility with existing stored snapshots. Readers must use the updated validator to read the new optional fields and live sample batches.

The watch's selection removes entire metrics **before transport**, including their native data. Runtime validation rejects unknown root/metric/sleep fields, account/credential fields, invalid numeric shapes, overly deep/non-JSON values and oversized input. It does not invent firmware fields. A new native field requires an explicit versioned implementation/type review.

The watch's Home/live preview cards request only their selected displayed metrics. Live split-batch retries resume at the unacknowledged group with the same timestamps and fragment payloads, without draining native buffers again for that pending window. Only a boolean `accepted: true` receipt advances the foreground send queue. A selection change between replies stops the old foreground session before further groups are sent; pause/destroy generations fence delayed acknowledgements and failures. Failed native cleanup keeps its retry guidance and prevents settings-button navigation until release succeeds. Data already acknowledged by the phone remains in its persisted outbox; changing selection does not rewrite previously accepted observations. Background delivery filters retained packets against consent and requires an explicit durable phone receipt, as described below.

The background service uses the documented [Time.onPerMinute event](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Time/); it does not add global timers or assume an undocumented unregister API. Each start owns a session guard. Destroy fences its native callback and pending completion before cleanup, including when a runtime reuses the service object. Failed startup consent/time registration exits; transient consent/time/snapshot failures defer work to a later native minute. Invalid observation clocks never sample or send. Sensor teardown failures cannot prevent consent withdrawal from exiting the service, and a later destroy callback can retry cleanup.

Retained background fragments keep their observation times and a narrowing set of allowed metrics. Every native minute observes deselection even off cadence or during a send. Before each packet, current consent narrows that set again. Re-selecting an observed withdrawn metric cannot restore its old buffered data. Changing enable/selection increments a persisted consent revision; restarting under a different revision discards the old retry window rather than resurrecting previously withdrawn fields. Messages already persisted on the phone remain there. Actual service lifetime, reboot behavior and radio delivery remain physical-device acceptance work. [App Service lifecycle and limitations](https://docs.zepp.com/docs/guides/framework/device/app-service/)

### Durable background handoff

The collector owns one bounded watch outbox (`app/lib/watch-outbox.js`) and a native file adapter (`app/lib/watch-file-store.js`). Background messages have one canonical envelope:

```js
// Watch → phone; payload remains the unchanged canonical Zepp snapshot.
const watchMessage = {
  method: 'HEALTH_CODEC_BACKGROUND',
  params: { packetId, payload },
};
// Phone → watch, only after its persisted outbox accepts the payload.
const phoneReceipt = {
  method: 'HEALTH_CODEC_RECEIPT',
  params: { packetId, accepted: true, storage: 'queued' },
};
```

Packet IDs are opaque random correlation identifiers on the existing paired BLE channel, not authentication credentials. A packet keeps its ID and exact payload across retries and journal restoration. The companion validates its envelope and snapshot, persists through the existing endpoint-bound phone queue, then sends the receipt independently of HTTP delivery. Replaying a lost receipt uses the same native snapshot and the phone queue's canonical deduplication. Transport completion alone never advances the watch queue; duplicate, unknown, out-of-order, non-boolean or non-durable receipts cannot remove its head. Foreground `HEALTH_CODEC_SNAPSHOT`/`HEALTH_CODEC_BATCH` request receipts retain their existing contract. Watch and companion must be installed together for the background protocol.

`health-codec-outbox-a.json` and `health-codec-outbox-b.json` hold alternating generations with checksums and a read-back verification. The preceding slot remains during replacement. One malformed/torn slot can fall back to the preceding checked generation; both invalid slots or conflicting equal generations stop restoration without overwriting files. CRC32 detects storage damage and does not authenticate malicious edits. Native filesystem/stat failures stop/defer work. The schema limits one captured window to 64 packets and 196,608 JSON characters; each packet reserves transport-envelope headroom within the phone message bound. Each journal slot has a 524,288-byte read limit. There is no eviction of a pending window to make room for a newer one.

Zepp permits App Service file writes while screen-off or in AOD. The adapter checks `getSettings().screen.status === 2` or `getScene() === SCENE_AOD` and defers otherwise. A fresh window is not sent until its journal commit succeeds. Receipts/pruning update memory immediately and checkpoint when allowed; if a local receipt commit fails, restart replays the previously saved packet safely. Destroy attempts a final legal checkpoint, closes only its own receipt listener, and fences late callbacks. No global timer, HTTP request or high-power acquisition is added to App Service. [File restrictions](https://docs.zepp.com/docs/guides/framework/device/app-service/), [display status](https://docs.zepp.com/docs/reference/device-app-api/newAPI/display/getSettings/), [AOD scene](https://docs.zepp.com/docs/reference/device-app-api/newAPI/app/getScene/)

Consent filtering assigns new correlation IDs when a payload changes, preventing a delayed receipt for earlier content from accepting the replacement. Saved allowed metrics must contain every retained metric. While the service is stopped, a changed consent revision invalidates the window on restoration. Metadata, sensor units, original observation times and native fragment numbers stay intact. The phone's configured endpoint/pairing is bound when it accepts the observation; the watch receipt proves phone persistence, not Google upload or Google-account ownership.

This is bounded retry retention, not continuous lossless offline recording. Later sampling intervals wait while a window is pending, and data captured before its first successful journal write remains volatile. Native flash behavior under real power loss, radio/companion lifetime, capacity and battery cost need the physical soak test. Older-slot recovery and interrupted local receipt commits can replay previously accepted data; end-to-end exactly-once delivery is not claimed.

### Watch sensor initialization

`app/lib/sensors.js` creates an inert coordinator. Constructing it, enumerating `.api` or stopping an unused coordinator does not instantiate native sensors. HeartRate, Step, Sleep and Time are cached lazily, as the optional passive sensors already are. A failed constructor is not cached: a later selected read can recover after native availability or permissions change. Passive snapshots omit the unavailable metric and retain other selected readings, including zero values. Observation time remains required; an unavailable/invalid clock prevents capture rather than inventing a timestamp. Device metadata is best-effort: valid native dimensions/source code are retained, unavailable fields are omitted, and host-assigned device ownership is unchanged.

Explicit `.api.heartRate`, `.api.steps` and `.api.sleep` access resolves the corresponding native object without subscribing. Repeated access and stop/restart retain its identity and full SDK methods; direct native access can throw the SDK's own availability/permission error. Getter JSDoc uses the installed Zepp SDK declarations, so native history and sensor-specific methods retain their actual hints. The bounded live drain also documents native bpm, UTC observation times and overflow count. Direct SDK subscriptions remain owned by their caller; the coordinator removes the registrations it created.

For live acquisition, a selected core constructor or registration failure rolls back already acquired registrations; the app can report startup failure without silently claiming a partial core session. Cleanup is registered only after successful construction and before registration, preserving install-then-throw recovery. Native callback read/clock failures are isolated, invalid sample values/times do not enter buffers or host callbacks, and a later valid event resumes normally. Host callback exceptions keep their existing behavior; this does not hide application errors.

From the repository root, validate the public consumer declarations and the watch helper's SDK-specific hints separately:

```powershell
node node_modules/typescript/bin/tsc -p packages/health-codec-zepp/tests/tsconfig.json
node node_modules/typescript/bin/tsc -p packages/health-codec-zepp/tests/tsconfig.watch.json
```

The watch consumer check uses the package's installed `@zeppos/device-types` declarations and Bundler resolution for Zepp imports. It checks callback values, canonical selections, snapshot/sample shapes and native methods, including rejected methods from another sensor. It does not execute native APIs or establish firmware availability.

## Host recovery and retry status

The demo host uses one scheduler implementation for Drive uploads, Zepp archive-to-Sheets sync and optional Google Health publishing. Each pipeline has its own retry state; their work shares the host's existing exclusive operation lock. A busy host retries scheduled work after one second without counting a provider failure. Pending Drive batches continue after one second, pending Zepp Sheets files after five seconds, and Google Health uses its configured interval when caught up.

Manual sync and scheduled attempts use the same path. Temporary/quota failures schedule an automatic retry even when the failure came from a manual request and no timer was pending. Drive/Zepp Sheets backoff starts at at least one minute; Google Health starts at its configured publishing interval. Repeated failures back off to one hour, and a longer provider `retryAfterMs` can extend the wait up to 24 hours. Malformed/infinite delays are ignored. A quota deadline survives manual calls, new sensor arrivals, pause/enable and reconnect within that host process. Explicit non-quota attempts can recover immediately after a sharing, grant, connection or storage repair. Permanent failures stop automatic work until an explicit retry or reset.

Signing in through the OAuth callback restores a pending Drive outbox schedule without needing another sensor upload. Encrypted queued data and prepared batch/checkpoint identities retain their existing formats. Retry timers are in memory and reset when the host process restarts; configured durable queues remain persisted. Disconnect cancels the pipelines, and closing the host fences late job results and clears timers. A host clock adjustment that makes a retry timer fire before its provider deadline reschedules the remaining wait.

Drive and Google Health login callbacks acquire the same operation lock as publishing. If another operation owns it, the callback returns HTTP 409 `busy` without consuming the login transaction, disconnecting the paired owner or changing pipeline errors. Retry that callback page after the operation finishes, while the login transaction is still valid. An admitted Drive callback that fails login or owner validation still pauses the connection; it cannot silently rebind retained records to another account.

Always `await host.close()` before restarting with the same durable directory. Close is idempotent: it aborts host/archive transport signals, stops timers and the listener, fences future work, and waits for admitted work to settle. A remote upload already accepted before cancellation can be ambiguous; the saved immutable plan remains available and restart recovers its original file ID/hash instead of preparing a replacement. Failed listener startup also closes the previously bound archive and timers before returning the listen error. Custom request adapters must forward the signal and enforce finite deadlines, and supplied session/publisher operations must settle; shutdown does not forcibly terminate application code. Direct archive `close()` aborts active requests and fences replies; applications using an archive/queue without this host must also await their own operation promises before reusing a store.

The authenticated `GET /api/status` response is typed as `GoogleHostStatus` from `health-codec-zepp/server`. Inspect `drive`, `sheets.retry` and `googleHealth?.retry` for `GoogleHostSyncStatus`: `state`, `failures`, optional `dueAtMs`, `code` and `lastSuccessAtMs`. States are `paused`, `idle`, `scheduled`, `running`, `retrying`, `blocked` or `closed`. Times are host UTC milliseconds. Sheets `pending` is the remaining file count from the latest successful pass, or `null` before one completes. Status contains no raw provider response body. Control failures keep the existing 400 response (409 for busy); when a retry delay is available, `GoogleHostOperationError` includes `retryAfterMs` and the HTTP response includes `Retry-After` in seconds.

An application can supply its existing OAuth coordinator as `startGoogleHost({ session })`, typed by `GoogleHostSession`, instead of loading the optional Google login backend. Profile/token/login/disconnect operations can be synchronous or asynchronous where the implementation permits; the host awaits an asynchronous login URL. The coordinator owns grants, refresh, callback validation and persistence. Host retry scheduling does not change that ownership or open another listener.

## Minimal embedding

The portable archive works with your existing Google account coordinator, including a browser's GIS/GAPI session. The taskmanager's existing owner/ACL/account-lifecycle patterns informed this implementation; the Zepp companion cannot load those DOM SDKs itself. Supply an account-bound token callback and close the archive before changing accounts:

```js
import { createGoogleDriveArchive } from 'health-codec-zepp/google-drive';
import { createSensorDriveQueue } from 'health-codec-zepp/queue';

const archive = createGoogleDriveArchive({
  expectedPermissionId: signedInDrivePermissionId,
  getAccessToken: () => yourGoogleSession.accessToken(),
});
const queue = createSensorDriveQueue({ archive, dataset, deviceId, store });

// Your authenticated HTTP/socket handler resolves owner/device; never trust
// a participant ID, token or destination supplied inside the sensor payload.
await queue.enqueue(nativeSnapshot); // acknowledge only after this resolves
await queue.flush(); // one bounded batch, driven by your scheduler
```

`store.load/save` must be atomic and isolated per owner/device. A custom transport can be injected as `request`; its security/deadline/size contract is documented in the types. No import starts timers or uploads. To initialize a dataset, call `prepareDataset()`, persist the returned plan, then `createDataset(plan)` and persist the result. The queue likewise persists the exact batch plan **before** upload. Pre-generated Drive file IDs let ambiguous retries recover via existing files instead of creating duplicates. [Drive file creation](https://developers.google.com/workspace/drive/api/guides/create-file).

### Restoring a retained queue

The queue keeps the existing `health-codec.drive.queue.v1` format. It captures the dataset destination when constructed, so later edits to the caller's plan object cannot redirect retained records. Use another explicitly bound queue/store to change destinations. `SensorQueueStore.load()` can return its retained object: the queue owns its transaction containers and publishes a new completed state after commit. A rejected enqueue, prepared-plan save or final removal does not mutate the previously retained state through a shared reference. The store still owns atomic persistence and serialization across writers.

Every read checks binding, bounded arrays, unique/nonoverlapping pending/sent IDs, receipt shape and prepared FIFO metadata. `status(): Promise<SensorQueueStatus>` checks metadata without rehashing all payloads. `flush(): Promise<SensorQueueFlushResult>` validates the selected native snapshots and their content IDs before preparing a new upload. A restored plan is hash-verified and compared with the exact pending FIFO records, device, native data, original receipt times, count and observation bounds before any resumed Drive request. Batch envelope, record and source fields must match the canonical schema. A matching immutable batch already present in Drive can acknowledge its existing file ID instead of a newer unused allocation.

Removal follows a matching archive acknowledgement and a successful atomic save. Invalid acknowledgement metadata, failed local removal or an ambiguous earlier Drive result retains the prepared plan and pending records for retry. Original receipt time zero is valid and is preserved. A saved plan can resume even if a later queue instance uses a smaller batch size; newly prepared work uses the new budget.

Queue failures expose `DriveError.code`, including `queue-binding-mismatch`, `invalid-queue-state`, `invalid-prepared-batch` and `invalid-committed-batch`. Malformed non-null stored values are not treated as an empty queue. The host's typed `pending` status distinguishes `{ busy: true }` from `{ error: code }`; integrity failures stop the pipeline until explicit recovery. Inspect or restore the configured atomic store under its existing owner/writer lock, then explicitly retry. The library retains damaged data and does not guess a replacement checkpoint, relabel records or silently evict them.

Private recipient and public reader examples:

```js
import {
  readPublicDriveFile,
  readGoogleDriveFile,
  validateManifest,
  parseDriveBatch,
  walkDriveManifests,
} from 'health-codec-zepp/google-drive';

const text = await readGoogleDriveFile({
  fileId: manifestId,
  accessToken: recipientToken,
});
// Alternatively, only after the owner enabled link access:
// const text = await readPublicDriveFile({ fileId: manifestId, apiKey, resourceKey });
const manifest = validateManifest(JSON.parse(text));
for await (const page of walkDriveManifests({
  manifest,
  readPage: (link) =>
    readGoogleDriveFile({
      fileId: link.fileId,
      resourceKey: link.resourceKey,
      accessToken: recipientToken,
    }),
}))
  for (const descriptor of page.batches) {
    const body = await readGoogleDriveFile({
      fileId: descriptor.fileId,
      accessToken: recipientToken,
      resourceKey: descriptor.resourceKey,
    });
    const batch = await parseDriveBatch(body, descriptor.sha256);
    if (batch.datasetId !== manifest.datasetId)
      throw Error('Wrong dataset');
    // Route batch.records to your app; de-duplicate using each stable record.id.
  }
```

A public API key identifies the reading app; it does not unlock private files. Restrict that key for the intended API/origins. For public history, use `readPublicDriveFile` for the root, each linked page and batch, forwarding each link's resource key. `walkDriveManifests` hash-checks pages, checks dataset/folder identity, detects cycles and bounds traversal. This sample processes batches sequentially; production consumers can bound date ranges using descriptors and cache immutable hash-verified files instead of reloading the entire history.

### Phone outbox validation and recovery

The phone queue and public `health-codec-zepp/data` entry use the same `validateSnapshot` and `canonicalJson` function implementations, stored in portable `app/lib/snapshot.js`. This module imports only the metric catalog; it has no Google, server, crypto or native sensor dependency. The package includes both shared files. Public imports, snapshot schema, native values/clocks, content hashes and existing outbox row fields stay unchanged.

Every new batch is validated and detached before a successful durable save can be acknowledged. Wrong metric types, invalid clocks, prohibited fields and malformed samples refuse the entire batch. Object accessors/custom serialization hooks cannot substitute another accepted snapshot. Payload field order no longer creates a new queued duplicate. Already stored duplicate observations remain retained until a host acceptance; they are not silently discarded during restoration.

On restoration, the queue checks the stored string length before JSON parsing, then its maximum 128 rows/256,000 characters, exact `{ payload, endpoint, pairing }` row fields, valid original HTTPS or literal development-loopback endpoint, 64-character hexadecimal pairing and each canonical snapshot's 32,768-character limit. A missing storage value means no queue; an empty or malformed stored string means damaged state. No current setting or development fallback repairs an invalid stored binding implicitly. Damaged state reports **Queue unavailable · data retained**, refuses new acceptance, and does not send or rewrite its rows. Stop the companion before restoring an intact outbox under its original bindings; retain/export damaged data for explicit investigation rather than deleting it or assigning another owner's token.

A cache is keyed by the exact stored string, so repeated wakes do not parse and validate an unchanged outbox again. Each mutation owns a separate row array; a failed durable save cannot publish that mutation through the cache. Any changed stored string is revalidated. Host acknowledgements still reload current state, remove only acknowledged observations from their original binding and preserve concurrently queued data. Closing during a request retains its uncommitted rows and suppresses late diagnostics. Changing pairing during a request does not send old rows with new credentials; a successful old-bound acknowledgement removes only the old-bound rows. The existing four-request wake budget, retry waits and phone OS lifetime limits remain in force.

## Spreadsheet rows and import state

Drive holds the canonical JSON archive. In the host dashboard, choose **Enable Sheets sync** to create a wearable spreadsheet inside the existing dataset folder. The spreadsheet inherits that folder’s current Google permissions. Enable the Sheets API in the same Google Cloud project as the host’s OAuth client. The existing `drive.file` grant covers both the archive and the spreadsheet the host creates. Future archive uploads schedule Sheets sync. **Sync Sheets now** can resume a backfill or retry it after access is restored. Pausing Sheets sync leaves the archive and existing sheet data in place. [Sheets authorization](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/batchUpdate#authorization-scopes)

Each callback yields one row with its own UTC `observedAt` in milliseconds. Snapshot-only metrics use the watch snapshot time and retain the native measurement clock in `nativeJson` when present. Missing fields leave empty cells and equal timestamps stay distinct. Readings include provider, paired device ID, device type, and model or native model code when available. Scalar values and units are separate columns. Original readings, including native JSON too large for a Sheets cell, remain in the Drive archive.

The host writes to `Readings YYYY-MM-DD` tabs using UTC dates. The hidden `Health Codec sync` tab tracks file ID, SHA-256, offset within that immutable file, and each day tab’s next row. Each block and its checkpoint commit in one `RAW` Sheets request. A late batch may add rows to an earlier tab. The read API sorts by numeric observation time. Use one writer per workbook and treat the generated tabs as managed data. Put formulas or manually sorted views in a separate tab. Once a workbook reaches Google’s cell limit, start a new archive/workbook. [Sheets usage limits and atomic requests](https://developers.google.com/workspace/sheets/api/limits)

Before appending to an existing day, the Zepp writer checks its grid capacity, canonical header and last committed reading. Header and boundary reads share one small [Sheets batchGet request](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets.values/batchGet), once per touched day per sync pass. It validates the ledger shape, unique file/day identities, safe offsets and real calendar dates; selected immutable batches must also match their descriptor counts and time bounds. Input manifest routing is captured before asynchronous work. These are append-boundary checks, not a scan or cryptographic audit of previously completed workbook history.

`sheet-sync-state-missing` means reading tabs remain without their ledger. `sheet-untracked-data` means a day contains cells without a usable tail checkpoint. `invalid-sheet-sync-state`, `sheet-tab-missing` and `invalid-wearable-sheet` indicate malformed state or missing/edited managed data. These stop publishing without guessing new offsets or overwriting the affected day. The host reports a blocked Sheets pipeline; independent Drive uploads remain available. Restore the managed cells and their matching ledger from the same consistent backup, then explicitly retry **Sync Sheets**. Alternatively provision a separate empty workbook and replay from the immutable archive. Do not delete just the hidden ledger to reset sync. A completely blank day tab left after structural creation but before its first values write can resume automatically. Existing completed checkpoints and observation timestamps retain their original format.

In Task Manager, open **Trackers → Wearable data**. **Preview Zepp** shows labeled example readings before linking an account. Connect the Google account that can read the spreadsheet, then use **Find in Drive** or paste its link. Discovery searches Health Codec names visible to this app, so renamed or shared workbooks can still be linked by URL. Choose a date range and narrow it by device or metric. The overview shows the latest available value for each displayed metric. **Refresh every minute** rechecks the selected window while this page is visible, including late uploads with earlier observation times. Review heart rate, steps or sleep duration before saving a real reading to the active profile. Tracker entries retain the observation time and avoid duplicate imports of the same row. Example rows remain in the preview.

Dashboard refreshes use one timer after the preceding request finishes. Hiding the app cancels its current reading/search and clears refresh timers; a cancelled reply cannot replace the displayed window. With **Refresh every minute** enabled, returning requests a fresh window subject to the workbook's retry deadline. With it disabled, return does not start a dashboard read. Failed refreshes retain the last successful rows and their **Checked** time.

Dashboard reads and goal monitoring use the same retry policy: quota/temporary failures back off from one minute to 15 minutes, honoring a longer `Retry-After` up to 24 hours; access/format/sign-in failures wait five minutes automatically. The dashboard shows the retry time and disables **Load readings** during a quota wait; submitting the form also respects that wait. A manual load can retry non-quota failures after the underlying problem is corrected. **Reconnect Google** opens sign-in for expired credentials. Dashboard waits are per workbook and remain in memory across page/profile navigation within the same Google connection. Reloading or replacing the connection resets that local dashboard state. Dashboard browsing and the shared goal monitor remain independently scheduled consumers.

### Task Manager goals and alerts

1. Link Google in Task Manager and load a real wearable workbook under **Trackers → Wearable data**. Preview data cannot create rules.
2. Choose **Goals & alerts → Add goal or alert**, then select a device and scalar metric. Steps use `steps`, heart rate uses `bpm`, and sleep minutes are explicitly converted to `hrs`. Other scalar metrics retain their supplied units. Vector and structured data stay available in the dataset and cannot become scalar threshold rules.
3. Choose **Goal progress** or **Threshold alert**, enter a name, condition and value, and set the maximum reading age. No threshold value is preselected. Save the rule.

For a new goal, choose **Today only**, **Daily for 7 days**, or **Daily for 28 days**, and a check-in time. The app creates one normal task per planned day, with zero points by default, through the existing Plan and Google calendar pathway. The date range is bounded and does not renew automatically. You can also link an existing goal and choose a specific compatible task.

New task times use the active profile's timezone, even if the browser is in another timezone. A repeated daylight-saving hour uses its earlier occurrence; a skipped time moves forward by the clock change. A daily plan retains its creation timezone and exact task links so later profile changes cannot silently redirect a reading into a different day's task. Editing a rule retains those task dates; create another plan to change its date range. Pausing or changing a rule leaves its existing tasks in the normal plan.

Daily readings update their matching observation day independently, so a late final reading from yesterday can complete yesterday's linked task after today's counter has arrived. The latest observed value replaces that source's daily progress row; successive daily step counters are never added together. Each saved check-in retains its original observation time and source identity. Older readings cannot overwrite a newer row for that same day. Automatic completion still requires the linked task's actual due date to match the observation day; a task moved to another day is not completed under its former day link.

Today-only goals also request local-day candidates. For example, a late 7,000-step reading at 23:59 can complete that day's goal even if the watch has already uploaded a 10-step reset at 00:01. Goal date limits are applied before choosing the newest observation, so the reset cannot hide the eligible earlier reading. Freshness, account/source matching and one-time completion still apply. Goals and thresholds sharing the same source and day timezone reuse the same query; thresholds use the newest eligible observation without a goal's date restriction.

The current day's reading drives a daily goal's Home/Goals percentage. After midnight the display waits for today's reading rather than carrying yesterday's completed target forward. Task cards in Today, plan review rows, the day planner and task dialogs show that task's own reading. Future tasks wait for their day instead of showing today's counter. Bounded daily plans and today-only goals stop automatic refreshes after the midnight following their end date plus the freshness allowance. Daily plans use their captured timezone; today-only goals use the profile timezone.

Home cards, the Goals list and the goal dialog use the same reading progress and freshness status as the rule panel. A positive lower-bound target shows the current value divided by the target, capped at 100%; strict `above` conditions remain below 100% until satisfied. Upper-bound, zero and signed targets show condition satisfaction as 0% or 100%. This reading percentage does not complete a task or award points. Threshold rules show **Monitor** instead of a task-completion percentage. Stale observations keep their value and timestamp for review, with **Waiting for a fresh reading**; paused and stale rules do not count as on pace.

**Complete the linked task** is optional. It applies only to the chosen task owned by that profile, with compatible units, self-report verification and no required location proof, on the same observation day. Completion and points are recorded once through the existing task workflow. Newly created wearable goals and review tasks use zero points; existing task point settings remain in effect.

Threshold alerts use the app's existing Support alerts and can optionally create a review task on a threshold crossing. Acknowledge an alert here or in Support. Repeated readings in the same breached episode do not reopen an acknowledged alert or create more tasks. A reading back within the condition resolves the open alert; a later crossing starts another episode. **Pause rule** stops evaluation and resolves its open alert. Resuming allows the next fresh reading to be evaluated again.

Open wearable alerts also appear in a compact notice across app pages for the active profile. **Review wearable alert**, **Review alert** in a rule, and **Open** in the Support inbox open the same detail card. It separates the **triggering reading** from the **latest reading from that source**, with observation timestamps, the captured condition and threshold, provider/device/metric, and a source row ID. **Open source workbook** opens the original workbook under Google's existing access permissions. **Open review task** opens the exact task created for that episode; **Open goal** opens the linked goal.

**Acknowledge alert** closes the notice without completing its review task. The rule's **View last alert** button keeps the captured observation available after acknowledgement or recovery. Each new breach episode replaces the rule's current alert snapshot; previous observations remain in the source dataset and earlier review tasks remain in the plan. No alert-history archive or notification-delivery service is implied by this current-alert view.

The optional `wearable_event_json` column on `care_alerts` stores that typed snapshot and review-task ID. It does not copy Google account email or credentials from the rule. Later readings and rule edits do not rewrite an existing episode's captured value or threshold. A later crossing captures its own event. Older alerts without a snapshot display their existing recommendation and explicitly say the original observation was not saved. Existing app-owned Sheets headers gain appended columns when their current columns match the expected prefix. A custom or reordered column in an app slot stops the save with an actionable schema message; custom columns after the complete app header are preserved.

Saving an edit preserves the rule's paused state. Renaming a monitor or changing its follow-up-task option preserves its current episode and acknowledgement. Changing its source, mode, condition, threshold or freshness limit closes the old open alert. Source and mode changes clear the old reading; other criteria changes keep its timestamp for ordering and show a waiting state until a fresh row is reevaluated. An older cached reading cannot take the place of a newer observation during an edit. Enabling automatic completion can evaluate the current fresh row once. Completed task targets, points and evidence are retained when a rule is edited, unlinked or assigned to another task.

Google pushes run one at a time against a separate snapshot. Their returned state is reconciled with edits made while the request was running. Newer local pauses, readings and acknowledgements take precedence; returned calendar references are retained, and a coalesced row save stays queued when its contents changed during the write. Signing out prevents the old push from committing into the new session.

One shared monitor checks enabled rules for the active profile across app pages. Reads run sequentially; the next pass starts 60 seconds after the previous pass finishes. A daily goal and threshold on the same source share a read; distinct daily timezones retain separate day queries. Hiding the app cancels pending reads and timers. Returning starts a fresh pass, subject to any Google retry delay. Cancelled or old-session replies cannot update goals, including an update already queued in React. It rereads the freshness window so late uploads can be considered, ignores older observations after newer data has been applied, and accepts corrections to the current row. Rules match the exact Google account, workbook, provider, device, metric and canonical unit. Stale or future-dated readings cannot trigger progress or alerts. Rules are independent of the dashboard's **Refresh every minute** switch.

The monitoring notice reports quota, access, format and sign-in failures. Quota and temporary failures back off from one minute to at most 15 minutes, honoring a longer Google `Retry-After` up to 24 hours. Access, format and sign-in failures wait five minutes between automatic attempts. A failed workbook does not stop other workbooks. **Check again** retries non-quota failures after access or data has been corrected; it cannot bypass quota waits. Retry delays survive rule edits and account changes in memory, without showing another account's failures. Reloading the page resets these local delays. **Reconnect Google** starts the normal sign-in workflow when credentials expire. Enabled rules linked to a different or disconnected Google account show a paused notice, including when other rules can still run.

Disconnecting or replacing a Google session cancels pending sign-in and invalidates queued wearable updates. Late OAuth callbacks and profile responses cannot restore the old runtime or overwrite the replacement account's token/profile. A cancelled initialization cannot open a sign-in prompt later.

**Task Manager must remain open and visible for rule monitoring.** This feature does not schedule a server monitor or deliver push alerts while the app is closed or hidden. The watch's background collector and host upload pipeline can continue independently; Task Manager reevaluates fresh data on return. A disconnected account or inaccessible workbook is reported in the app.

Rule configuration and its latest observation live in the optional `wearable_rule_json` column on the normal goal record, saved through the existing private profile sync. Check-ins, tasks and alerts use their existing stores and sharing permissions. Full sensor datasets stay in the source workbook. Older goals without this column continue to load normally. Automated tests exercise synthetic rows, repeated polling, account isolation, task completion and Google sync routing; real watch and live Google acceptance remain pending.

From the repository root, run `npm run test:wearable-rules` for focused rule, completion, polling, session-lifecycle and concurrent-sync regressions. After `npm run build`, run `npm run test:wearable-dashboard` for the synthetic Google/Sheets browser workflow, including hidden-page cancellation, quota/access recovery, paused account rules, rule edits, pause/resume and alert-to-goal changes. The browser check uses the existing local Playwright installation and Edge; it does not connect a real account.

**Saved workbooks** keeps up to 12 successfully loaded links, with their Google Sheets titles, in this browser for the active profile and Google account. Select **Use another workbook** to add a link. Switching workbooks loads the selected dates and resets the device and metric filters. **Forget workbook** removes the link from this browser’s list. Google still checks access on each read. Fetched readings stay in memory until you save a reviewed reading.

Reviewed tracker imports bind the active profile, normalized Google account, workbook, provider, device, metric and native row ID. Repeated saves of the same value are no-ops. Loading a corrected source row does not change the saved tracker entry; **Review → Save to tracker** explicitly updates that entry's value, source metadata and observation time under its existing check-in ID. A corrected timestamp does not create another row. Another account or workbook gets its own import even when the native row ID is reused. Only supported heart-rate, step and sleep scalars map to existing numeric trackers; other metrics remain available for browsing and goal/threshold rules.

Each new reviewed import stores a source pointer, device type/model and original scalar value/unit in the check-in's private response reference. Sleep minutes are preserved there while the tracker uses hours. Raw sensor payloads remain in the source workbook. Google account email participates in the import ID hash and is not copied into this reference. Corrections create local audit/change records and reuse a pending check-in save; Google upserts by the same check-in key. An older in-flight push cannot restore the previous value. Account/profile/session changes during hashing or a queued update reject the save. Imported standalone readings do not change task proof or award points.

Earlier imports without source references remain unchanged. Their missing account/workbook attribution cannot be inferred safely; the source-bound identity applies to new reviewed imports rather than relabeling historical rows.

For custom apps, `driveBatchRows(batch)` projects a verified Zepp archive directly. The provider-neutral `readWearableSheet()` export from `health-codec-zepp/google-sheets` reads both watch and cloud tabs and returns sparse rows ordered newest first, with the workbook title when Google provides it. [Google Sheets metadata and field masks](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/get)

Daily goal monitoring uses `latestPerDayTimezone` with an exact provider, device and metric. The reader retains one candidate per local day while scanning, so dense newer samples cannot evict yesterday's final sample. The normal freshness window, paging, cancellation, limit and raw row format still apply. No observation-time cursor is advanced past late data.

```js
const daily = await readWearableSheet({
  spreadsheet,
  getAccessToken,
  provider: 'zepp-os',
  deviceId: 'my-watch',
  metric: 'steps',
  fromTimeMs: Date.now() - 24 * 60 * 60_000,
  toTimeMs: Date.now(),
  latestPerDayTimezone: 'America/Los_Angeles',
  limit: 28,
});
```

## Google Health and Fitbit

Google Health is the supported cloud route for Fitbit and Pixel Watch data after the earlier Fitbit Web API shutdown. It can also return records from other sources. The publisher supports steps, heart rate, HRV (RMSSD), sleep minutes, oxygen saturation, nutrition energy and hydration volume. Google Health and Drive use separate OAuth grants. [Migration and device coverage](https://developers.google.com/health/about) · [Cloud adapter and native data types](../health-codec/docs/health-services/GOOGLE-HEALTH.md)

To use the existing `npm run zepp:google` host, enable Google Health API for a Web OAuth client and register `http://127.0.0.1:8789/oauth/google-health/callback`. Provide `HC_GOOGLE_HEALTH_CLIENT_ID`, `HC_GOOGLE_HEALTH_CLIENT_SECRET`, `HC_GOOGLE_HEALTH_OWNER_ID`, `HC_GOOGLE_HEALTH_TARGET_USER_ID`, and the existing `HC_STORE_KEY` in the host environment. The owner and participant IDs are host-assigned identifiers for the authorized pairing. `HC_GOOGLE_HEALTH_METRICS` accepts comma-separated native type names, with `steps,heart-rate,sleep` as the default. Set `HC_GOOGLE_HEALTH_HISTORY_START` to an optional `YYYY-MM-DD` to control backfill. The client also needs the existing Drive and Sheets project setup. [Google Health setup](https://developers.google.com/health/setup)

Connect Drive in the host first, then use **Connect Google Health** and **Enable Sheets publishing**. Granted metrics are scheduled hourly and the host checks for completed data every ten minutes by default. **Publish available readings** writes data already collected by the scheduler. Pausing Sheets publishing leaves the Google Health poller running. The Google Health workbook is created outside the Zepp sharing folder, and the host checks owner-only Drive access before publishing. Paste the workbook link into **Trackers → Wearable data**. Disconnecting Google Health clears the local OAuth grant and stops polling. Existing workbook rows stay in Drive. [Google Health data policy](https://developers.google.com/health/policies/health-api-developer-user-data-policy)

The host lists polling status for each selected metric. **Permission missing** means that the account’s OAuth grant omitted that metric. A Google access denial can also occur with a grant in place, for example when the project lacks the corresponding API entitlement. **Refresh status** checks the current schedule and any retry. **Reconnect Google Health** replaces an expired or revoked grant only for the original Google Health identity. Restart restores missing authorized schedules and preserves existing retry and blocked states. Changing the configured metrics or history start requires disconnecting and reconnecting the same identity so Health Codec can rebuild the provider’s scoped checkpoints. Use the Google Cloud console and the intended test account to verify live entitlement and OAuth refresh. [Google Health setup](https://developers.google.com/health/setup) · [Google OAuth refresh](https://developers.google.com/identity/protocols/oauth2/web-server)

Applications with an existing `CloudEngine` can import `createGoogleHealthSheetPublisher()` from `health-codec-zepp/google-health-sheets` and pass `{ publisher }` as `startGoogleHost({ googleHealth: { publisher } })`. The publisher accepts an authenticated principal, exact cloud account/owner/participant binding, selected metrics, and an atomic checkpoint store. One writer owns a workbook. The optional cloud code and encrypted SQLite backend load only for the configured cloud route.

Google Health rows preserve native physical time and reported device model and form factor. A source-group ID represents the metadata Google actually provides. Matching model metadata cannot distinguish individual units of the same model. Rows with only a civil clock stay in the cloud store and are counted as missing physical time. Raw records and values too large for Sheets remain in the encrypted store. Nutrition energy is separate from calories burned. Nutrition read entitlement still needs a live check.

Cloud checkpoints use store sequence and complete API windows, so a late correction can replace or remove its previous rows. Dense vitals are written in bounded 15-minute blocks, with each block and its revision committed together. Large historical imports remain subject to Sheets quotas and workbook capacity. The existing archive and the cloud database retain the original records. Task Manager imports reviewed scalar check-ins as copies. Later cloud corrections update the workbook and leave those manually reviewed check-ins as saved.

## Samsung Health on Android

The Samsung publisher reads Health Connect through the existing Android companion and scopes every read to Samsung Health (`com.sec.android.app.shealth`). In Samsung Health, enable sharing with Health Connect. In the [Android development companion](../health-codec-native/README.md), choose the metrics, grant read access, and tap **Sync to Sheets**. The default selection is steps, heart rate, and sleep, with blood oxygen and nutrition available to opt in. Actual rows depend on what Samsung Health has shared. [Samsung Health Connect FAQ](https://developer.samsung.com/health/health-connect-faq.html) · [Health Connect change tokens](https://developer.android.com/health-and-fitness/health-connect/sync-data)

The development app takes a short-lived access token for the owner’s Google project with Drive and Sheets APIs enabled and the `drive.file` grant. It clears the input immediately and holds the token in memory during the sync. The publisher can use an existing OAuth session through its `getAccessToken` callback when embedded in another Android app. The example creates a dedicated, owner-only workbook. Paste its link into **Trackers → Wearable data**. The Android app runs sync in the foreground on request.

The publisher saves one scoped Health Connect change token per metric before backfill and commits each page’s rows and continuation checkpoint together. A late change can replace or delete earlier rows while preserving individual heart-rate sample timestamps and duplicate times. The workbook retains Samsung publisher and reported device model/type. Group IDs describe observed metadata, including phone and wearable groups. Sleep minutes use the union of explicitly asleep stages. The sleep row stays sparse when those stages are unavailable. Nutrition energy uses the native kcal component when it is unambiguous. An expired token requires reconciliation and surfaces an error instead of silently skipping records.

For embedding, create a `createHealthConnect()` client scoped to `[samsungOrigin]` with a stable target user and phone-store ID. Then import `createSamsungSheetPublisher()` from `health-codec-zepp/samsung-sheets` and call `publisher.sync()`. Reuse the same device ID, workbook and history start on subsequent runs. The reader handles the workbook using the same columns and date/metric/device filters as the other publishers.

Zepp's documented `Calorie` sensor reports energy expenditure. Zepp has a phone Food Log, and its public watch SDK has no documented feed for it. Food logs from an authorized source can use their native record IDs and the existing phone health-store change cursor for updates and deletions. Confirm that the chosen app actually publishes nutrition records before enabling that source. [Zepp Food Log](https://us.amazfit.com/blogs/blog/how-to-use-the-amazfit-food-log) · [Calorie SDK](https://docs.zepp.com/docs/reference/device-app-api/newAPI/sensor/Calorie/) · [Health Connect data types](https://developer.android.com/health-and-fitness/health-connect/data-types) · [Health Codec history and change cursors](../health-codec/docs/health-services/HEALTH-HISTORY.md)

## Apple Health on iPhone

Build the [iOS development companion](../health-codec-native/README.md#healthkit-device-acceptance) on a Mac and enable the HealthKit capability. In **Apple Health to Google Sheets**, choose the metrics and tap **Choose Apple Health read access**. Steps, heart rate and sleep stages are selected initially. Resting heart rate, blood oxygen, respiratory rate, SDNN HRV, active energy, body mass and food entries are optional. Apple Watch readings are available when they have reached the iPhone’s Health store and the user grants access. HealthKit keeps read grants private, so an empty response can mean that nothing changed, no matching records exist or access was withheld. [Apple HealthKit authorization](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data)

Choose a history date and supply a short-lived owner token from a project with Drive and Sheets enabled and the `drive.file` grant. Tap **Sync to private Sheets** to copy the selected readable records. The example clears the token field immediately and verifies owner-only Drive permissions on each run. Open the resulting workbook link in **Trackers → Wearable data** while signed in to the owner’s account. The example runs on demand in the foreground. [Google Sheets scopes](https://developers.google.com/workspace/sheets/api/scopes)

For an existing OAuth app, pass its token callback to the optional publisher. Check ownership through the same Drive archive before each sync.

```js
import { createHealthKit } from 'health-codec/local/health';
import { createHealthKitSheetPublisher } from 'health-codec-zepp/healthkit-sheets';

const client = createHealthKit({
  bridge,
  targetUserId,
  deviceId,
  connectionId,
});

try {
  await client.requestReadAccess(['steps', 'heartRate', 'sleep']);
  const spreadsheet = await archive.privateWearableSpreadsheet(
    'healthkit',
    { create: true },
  );
  const publisher = createHealthKitSheetPublisher({
    client,
    spreadsheet,
    getAccessToken,
    fromTimeMs,
  });
  const result = await publisher.sync();
  // If result.pending is true, continue with another sync.
} finally {
  client.close();
}
```

Reuse the workbook, target user, stable phone-store ID and any publisher filters across syncs. `readHealthKitSheetStart()` restores the committed start date. A nil HealthKit anchor starts backfill. Each metric’s subsequent anchors are stored with the page writes in a separate hidden sheet. Late samples use their observation time, and HealthKit deletions clear prior rows. Empty pages leave the anchor in place. The publisher uses 32-change pages, one active publisher per workbook per process and a default budget of at least one page per selected metric. Oversized writes split before the anchor advances. An invalid or oversized cursor stops the sync for reconciliation. Use one writer across apps or processes for the workbook. [Apple anchored queries](https://developer.apple.com/documentation/healthkit/hkanchoredobjectquery)

Rows carry the reported publisher and available device model and manufacturer. The device filter groups matching metadata. Sleep rows describe individual category intervals and retain the native stage in their details. Food entries keep the mapped nutrient components, with a scalar kcal value when there is exactly one energy component. Exact native times remain in the detail cell. Changing read permissions controls future reads. Use Drive to remove previously copied data. The optional module loads independently of the iOS bridge and other device backends. The signed iOS app and live Google delivery still need acceptance.

## Shared care goal review

In **Goals**, open a goal and use **Plan together** (also available in the goal detail popup). A care provider with editor access to the wearer’s participant context can explain the plan and select **Request wearer review**. The wearer can **Agree to this plan** or **Ask for a change**, with an explanation for a change request. Messages remain anchored to the same goal in the existing support-message records. Other authorized care-circle editors can join the discussion; viewers have read access. Unrelated staff roles confer no access. Paused/archived contexts and revoked editor membership stop new writes.

This panel reviews an existing plan. Existing task schedules, completion, verification and points continue through their normal flows; a review response does not complete tasks, grant points or activate drafts. The separate **Care companion → Goals & progress** proposal workflow installs prepared tasks only after wearer agreement, with stale-plan/access checks and preserved completion evidence. Current-plan review is collaboration metadata, not a cryptographic signature or a clinical consent record.

When signed in, the actor is resolved from a unique profile matching the Google account; choosing another profile to view does not impersonate its wearer. Without Google, profile switching is local preview. Each person should use their own linked account for shared responses. Queued care writes retain their original actor, and the Google sync pass checks that actor/account and current permissions before any bulk writer runs. A wrong-account or revoked-access update remains local for review rather than being published through a change-log write. Changes for different goals/authors are queued separately.

The current agreement uses one optional `Goal.care_agreement_json` field (`GoalAgreement` v1) appended to the existing goals Sheet schema. It records a review ID, wearer/provider IDs, request/response timestamps, response and SHA-256 plan fingerprint. The fingerprint includes the goal, schedule, task requirements/points and wearable criteria; task completion and incoming sensor readings do not invalidate it. Changed terms require a fresh review ID. Old responses cannot approve a replacement review. Hashes identify the reviewed terms; Drive permissions still enforce file access.

The shared panel creates `goal_discussion` support messages with `source_pid` set to the goal ID. These are intentionally shared with people who can read that wearer’s Drive folder; addressing a person does not create a private thread. Staff-only notes stay outside this shared message projection. The writer updates the wearer’s archive and then its scoped change markers, so the other client can discover the change without copying another wearer’s data or private staff notes. No new chat database, public grant or recipient permission is created automatically. The existing Drive context must grant the relevant account access; schema/header failures retain queued updates.

The planner shows **Saved on this device** while records await sync. Choose **Sync queued changes** when connected. A queued message can still be awaiting delivery or acknowledgement. The separate task manager application provides the care companion and its Node workspace. This repository includes the [Zepp host and delivery tools](SERVICE.md). Sensor history stays in the linked wearable Sheets. Physical background operation and live account delivery still need testing.

## Ownership, access and reliability

The demo has one paired owner/device identity and one serialized writer per dataset. Each operation checks Drive ownership; another Google account cannot silently inherit the pairing or pending data. Local Disconnect removes credentials and pauses acceptance, while existing files and recipient/public grants remain in Drive. It does not revoke Google's app authorization; the owner can revoke that separately in their Google account. To change ownership, drain/export pending records, stop the host and provision a separate state directory/pairing. Ownership transfer is not disguised as an editor grant.

Named support readers can read, and editors can modify archived files. Read-only support is the default. Link-read access is explicitly opt-in and covers **existing and future** files under the folder. Turning it off removes that folder's anyone permission; named/domain/inherited grants and already downloaded copies remain. Workspace policy may forbid sharing; failures leave work queued and are shown without printing Google response bodies/tokens.

The index is hash-checked, not signed. Editors/owners with permission can change files/indexes; hashes detect mismatches relative to a trusted index, not malicious changes by an authorized writer. One host/lease must serialize index and ACL mutations. There is no Drive-wide atomic transaction or protection against independent competing writers. Retain and retry an uncertain prepared plan until both the immutable file and index succeed; record IDs support downstream deduplication beyond the host's bounded recent-ID cache.

| Boundary | Limit / scheduling |
| --- | --- |
| Watch | Live delivery every 60 seconds by default and opt-in passive minute events. Dense windows are split into sequential Bluetooth requests. The background capture window is journaled with receipts; foreground live buffers remain bounded in memory. |
| Phone | 128 records / 256,000 serialized characters, each snapshot ≤32,768 characters. Up to four HTTP requests per wake with one object or up to 32 objects per request. Full or corrupt queues fail without eviction. |
| Host demo | 128 pending records, up to 32 records per flush and a 60-second default batching delay. Remaining queued fragments drain in bounded follow-up flushes. Quota and temporary errors use capped exponential delay and Retry-After. |
| Drive batch | Up to 128 records, 1 MiB UTF-8 JSON and a 32,768-node canonicalization limit. The host splits large pending sets across files as needed. |
| Dataset index | Portable writer limit 4,096 batches / 1 MiB per page; hosted service rotates at 3,500 with hash-verified linked history. No automatic deletion. |
| Zepp workbook | Hosted rollover at eight million allocated cells; original workbook catalog discovers up to 256 parts. File checkpoints and observation timestamps remain separate. |
| Transport | Google HTTPS origin only, no redirects/cookies, 15-second timeout / 2 MiB response by default |
| Encrypted store | Atomic replacement, AES-256-GCM; 8 MiB plaintext maximum, authenticated read; filesystem availability still required |

The demo HTTP host binds only `127.0.0.1`, checks Host, separates an ingest-only pairing capability from a browser HttpOnly session, and checks Origin+CSRF for dashboard mutations. The optional [persistent service](SERVICE.md) adds encrypted restart state, an OS directory lease, separate ingress/reviewer capabilities, rotation, freshness, Calendar delivery and deployment templates. Multi-user apps supply their authenticated principals, per-owner stores and TLS. Expose only your intended authenticated ingress, never the control dashboard through a public tunnel.

If you provide your own `/snapshots` receiver, accept both a JSON object and an array of up to 32 objects. Validate the whole request before persistence and acknowledge only after persistence succeeds. The built-in Drive host enqueues each request atomically.

Collection and Google uploads run after explicit setup/consent, not at package import. `queued` means persisted at the receiving layer, **not** already uploaded to Drive. Memory-only mode is explicitly not crash durable. Phone background lifetime, native HTTP timeout enforcement, reconnect behavior, watch service restart, actual Google quotas, Workspace policy, device clocks and battery are pending real GTR 4/account tests. Build and fixture success do not establish physical acquisition or live Google delivery.

The phone outbox isolates its persisted data from status reporting. Failures writing the delivery label/count or running an observer do not turn a completed queue write into a rejection. The host must acknowledge with HTTP 202 and boolean `accepted: true`; a truthy string, invalid JSON, failed request or failed local removal retains the selected rows. If the host committed before its reply was lost or the local removal failed, replay uses the original snapshot and binding for host deduplication. Pause/empty states refresh the pending count without a network request.

Phone host retries are event-driven, with one request in flight and at most four bounded requests per wake. Temporary/network/429 failures back off from one minute to 15 minutes; pairing/permanent 4xx failures wait five minutes. A numeric or standard HTTP-date `Retry-After` can extend the delay to at most 24 hours. New enqueues cannot bypass a wait. Retry state is scoped to endpoint/pairing in companion memory, resets after a successful local acknowledgement and is not persisted across companion restart. The queue payload schema and original observation times stay unchanged. No background timer or Google token is added to the phone.

# health-codec-native

[All packages](../README.md) · [Device API](../health-codec/docs/api/API.md) · [Choose a source app](../health-codec/docs/api/HEALTH-ORIGINS.md) · [HealthKit](https://developer.apple.com/documentation/healthkit) · [Health Connect](https://developer.android.com/health-and-fitness/guides/health-connect)

Optional, read-only Capacitor 8 plugin for the local HealthKit and Health Connect APIs in `health-codec`. It is separate from Bluetooth, serial, live signal processing and cloud accounts. No cloud keys, old device-decoder packages or automatic collection are required.

[Source-app selection](../health-codec/docs/api/HEALTH-ORIGINS.md) applies native filters to history and changes, binds opaque checkpoints and reports bridge capabilities.

Android checks cover 16 native record tests plus three actual app checks; filtered change-token behavior uses the official fake's documented override where its implementation is absent. Apple Swift remains uncompiled/unvalidated here.

The JavaScript client is in `health-codec/local/health`. This package supplies Swift/HealthKit and Kotlin/Health Connect implementations of its native-host interface. The `example/` development companion can publish selected Apple Health or Samsung Health readings to a private Sheets workbook for Task Manager’s Wearable data view. [Apple publishing setup](../health-codec-zepp/GOOGLE.md#apple-health-on-iphone) · [Samsung publishing setup](../health-codec-zepp/GOOGLE.md#samsung-health-on-android)

Private and unpublished. Public license, npm naming and release packaging decisions are still pending. Android builds/tests can run here; the Swift implementation requires an Apple/Xcode environment for compilation and device validation.

## Local use

Build `packages/health-codec` first, then install/build this package. In an existing Capacitor 8 host, install both local package directories and sync the native platforms. Register explicitly:

```js
import { Capacitor } from '@capacitor/core';
import {
  createHealthKit,
  createHealthConnect,
} from 'health-codec/local/health';
import { createCapacitorHealthBridge } from 'health-codec-native';

const store = (
  Capacitor.getPlatform() === 'ios' ? createHealthKit : createHealthConnect
)({
  bridge: createCapacitorHealthBridge(),
  targetUserId: authorizedLocalParticipantId,
  deviceId: stableLogicalStoreId,
  connectionId: crypto.randomUUID(),
});
const availability = await store.availability();
// Run only from your user's explicit access flow:
// await store.requestReadAccess(['heartRate', 'steps']);
```

Constructing or importing the API never requests permission, reads records, installs timers or starts syncing. Browser fallback reports `unsupported` and rejects record operations; it does not fabricate native support.

The device's store belongs to its local owner. `targetUserId` is a host-authorized routing label, not a query for another person's data. Keep `deviceId` stable between sessions if resuming cursors. The client captures immutable source identity, and never switches an existing operation when the app's active profile changes. The host remains responsible for participant authorization and any later storage or sharing.

## Record coverage

The [expanded history guide](../health-codec/docs/health-services/HEALTH-HISTORY.md) documents all 32 Health Connect and 66 cataloged HealthKit families, structured nutrition, paired pressure and workout data, provider differences and current platform limits. The initial common set below remains supported.

| Metric | HealthKit | Health Connect | Canonical unit/shape |
| --- | --- | --- | --- |
| `heartRate` | Quantity samples | Parent record with irregular samples | bpm; quantity or paired typed arrays |
| `restingHeartRate` | Yes | Yes | bpm |
| `steps` | Yes | Yes | count |
| `activeEnergy` | Yes | Yes | kcal |
| `bodyMass` | Yes | Yes | kg |
| `bloodOxygen` | Yes | Yes | percentage points (98.5, not 0.985) |
| `respiratoryRate` | Yes | Yes | breaths/min |
| `sleep` | Category intervals | Session with stage intervals | stages with native stage codes retained |
| `hrvSdnn` | Yes | No | ms, SDNN |
| `hrvRmssd` | No | Yes | ms, RMSSD |

SDNN and RMSSD are separate metrics. Heart-rate history is not raw PPG, and neither BPM nor these stored summaries are converted into fabricated beat intervals. Different providers' sleep classifications are preserved with original codes/native types; no clinical equivalence or totals are inferred.

Every record retains its native ID, native type, UTC millisecond interval and source application. Device manufacturer/model, source version and modification time are included when supplied. Health Connect timezone offsets and HealthKit's optional timezone metadata are retained. Missing timezone information is not replaced with the phone's current timezone. Series retain their parent IDs for updates/deletions and become owned Float64 arrays in JavaScript.

## Permissions and platform setup

`readAccess(metrics)` checks status without prompting. `requestReadAccess(metrics)` explicitly opens the native flow. Health Connect returns `granted` or `not-granted`; the latter does not distinguish an unrequested permission from a denial. HealthKit returns `unknown` for read access, including after the authorization sheet completes. `promptCompleted` never means all requested reads were granted. An empty query is not evidence of denied access or absent history. The OS may limit readable history. [Apple authorization semantics](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data).

For iOS, enable HealthKit on the host target, supply its own `NSHealthShareUsageDescription`, and use the included Swift package or local pod. The plugin requests an empty write/share set. Background delivery is not enabled. The minimum target is iOS 15; the implementation needs Xcode validation before treating it as verified platform support.

For Android, declare only the read permissions for metrics your host uses (for example `android.permission.health.READ_HEART_RATE` and `READ_STEPS`). The library manifest adds provider discovery, without automatically declaring a broad runtime permission set. Add the host's permission-rationale Activity and Android 14+ permission-usage alias; the isolated example shows both. Use your own accurate privacy rationale for a production host. [Android setup](https://developer.android.com/health-and-fitness/health-connect/get-started).

The plugin uses the stable Health Connect client 1.1.0 and coroutines for bounded foreground operations. It does not request write, background-read or extended-history permissions. Actual availability/history depends on the device and grants. Permission revocation, a locked/inaccessible store and SDK errors propagate; no hidden retry or permission loop runs.

## History, changes and checkpoints

```js
const query = { metric: 'heartRate', fromTimeMs, toTimeMs, pageSize: 100 };
for await (const page of store.history(query)) {
  // Atomically persist ordered changes and the corresponding checkpoint.
  await persistBatchAndCheckpoint(page);
}
```

`historyPage` reads one page; `history` requests the next only when the consumer advances. Both provide ordered `changes` (`upsert` or `delete`), `hasMore`, and an optional `nextCursor`. Native interval filtering is retained; records are not clipped or resampled. A finite history cursor is tied to its exact window. On the terminal page, persist completion as well as records; absence of a next cursor does not itself encode a completed job.

For Health Connect, call `beginChanges(metric)` **before** backfilling history, persist that token with the import plan, then drain `changes({metric,cursor})` after the backfill. This avoids an untracked gap. Keep one token per metric. Preserve change order and upsert by native identity; an ID can appear repeatedly. On expiry, `HealthCursorResetRequired` demands explicit reconciliation rather than silently starting over. Stable client 1.1.0 manages its changes-page size; the JS API rejects a custom `pageSize` there. `maxRecordsPerResponse` remains an independent guard. [Change synchronization](https://developer.android.com/health-and-fitness/health-connect/sync-data).

For HealthKit, `changes({metric,fromTimeMs})` begins an anchored snapshot and later accepts its returned cursor. Keep that lower-bound predicate fixed. HealthKit history uses a finite-window anchored query rather than timestamp-only pagination, which can skip samples sharing a timestamp. The SDK provides separate additions/deletions; they are emitted as additions then deletions, without inventing an event chronology. An exact-size result may require one final empty query to establish completion.

Version 2 cursors bind provider, metric, participant, logical device, publisher selection and predicate. Native checkpoints also bind those predicate fields. Old unscoped checkpoints require explicit reconciliation. They survive a new connection ID, but cannot be relabeled to another profile/query. They are versioned, JSON-serializable opaque SDK checkpoints, not credentials or authorization. Protect them with the local dataset; do not put them in URLs/logs. `healthRecordKey(recordOrDeletion)` supplies a stable compound identity. The host should commit data/deletions and checkpoint in one transaction; advancing a token before durable data writes can lose changes. SDK anchors/tokens and their access windows are not interchangeable.

Raw steps/energy records can overlap across source applications/devices. Stable IDs prevent reimporting the same record; they do not deduplicate overlapping measurements. These APIs intentionally do not manufacture daily totals. Use a suitable native aggregate API in a subsequent aggregation layer instead of summing raw sources. [Android raw versus aggregate reads](https://developer.android.com/health-and-fitness/health-connect/read-data).

## Bounded work and cancellation

Defaults: two concurrent JS requests, 100 records per history page (up to 500), 1000 change entries per native response, and 50,000 series/stage points per response. Explicit guards allow at most 10,000 changes/1,000,000 points. Oversized records/pages fail whole rather than truncating data while advancing a cursor. No client history or unbounded native-response queue is retained.

Each request has an ID, a 30-second deadline and optional AbortSignal; permission flows have a separate 120-second deadline. Cancellation stops HealthKit queries or coroutine jobs and ignores late results. Capacity stays reserved until native cancellation is acknowledged or the call settles. `close()` cancels owned requests and is idempotent. It does not revoke OS permissions. The OS permission sheet itself may remain open after cancellation; the plugin prevents a second overlapping prompt. No automatic polling/background scheduler is installed.

## Emulator development host

Inside `example/`, install dependencies, run `npm run build`, then `npm run sync`. The generated Android host uses the installed API 37 SDK, Capacitor 8.5.3, AGP 9.3.3 and Gradle 9.5.0. The compatibility DSL option is limited to this host; the task manager's build is unchanged. Use the Android Studio JBR or another compatible JDK and set the host's SDK location locally.

Run Android tasks from `example/android`, selecting the intended emulator explicitly:

```powershell
.\gradlew.bat :app:connectedDebugAndroidTest :health-codec-native:connectedDebugAndroidTest '-Pandroid.injected.device.serial=emulator-5554'
```

The app smoke test exercises actual JS → Capacitor → native availability/permission-status calls without granting read access or reading health records. Record tests run on-device against AndroidX's official FakeHealthConnectClient with synthetic fixtures. They cover paging, IDs/origin, series, deletions, revoked permissions, response budgets, expired tokens, HRV units and sleep stages. A deterministic synthetic wire fixture can be exported by the test for JS normalization checks. Native framework availability is checked separately from fake-record tests. An emulator does not validate physical watch ingestion, background behavior or iOS HealthKit.

The expansion passes 12 native SDK/record tests on the installed Android 17/API 37 emulator and exports all 32 synthetic SDK record families to `../health-codec/tests/fixtures/android-health-mainstays.json`. Ten expansion tests, 19 earlier JavaScript store regressions and six common-source regressions pass; the earlier nine-family fixture remains as a regression artifact. The real Capacitor app smoke test is tracked separately. See `../../docs/device-api-progress.json` for current overall counts. HealthKit source is implemented but has not been compiled or run here.

To retrieve generated artifacts, add `'-Pandroid.injected.androidTest.leaveApksInstalledAfterRun=true'` to the test command. The synthetic fixture is `/sdcard/Android/data/org.healthcodec.nativebridge.test/files/health-store-wire-fixture.json`; the app screenshot is `/sdcard/Android/data/org.healthcodec.smoke/files/native-bridge-smoke.png`. Pull them from the explicitly selected emulator before removing the test apps or closing a read-only emulator session. No personal health records are used in either artifact.

## HealthKit device acceptance

Use a Mac with Xcode 26 or later and a compatible iPhone. Build the existing local packages from the repository root so the example can load their JavaScript. [Capacitor iOS setup](https://capacitorjs.com/docs/ios)

```sh
(cd packages/health-codec && npm ci && npm run build)
(cd packages/health-codec-native && npm ci && npm run build)
(cd packages/health-codec-capacitor-ble && npm ci && npm run build)
cd packages/health-codec-native/example
npm ci
npm install --save-exact @capacitor/ios@8.5.3
npm run build
npx cap add ios --packagemanager SPM
npx cap sync ios
npx cap open ios
```

Run `cap add ios` once when the example has no iOS project. For subsequent runs, rebuild the web bundle and use `cap sync ios`. In Xcode, select the example's App target, configure its signing team and bundle identifier, add the HealthKit capability, and add `NSHealthShareUsageDescription` to the target's Info settings. A suitable development description is “Read the Apple Health metrics you select to check the connection and, when you sync, copy them to your private Google workbook.” Run the App scheme on the selected iPhone. [Apple HealthKit setup](https://developer.apple.com/documentation/xcode/configuring-healthkit-access)

1. Open the example. It should report an available HealthKit bridge with step history and show read access as `unknown`. Initial launch runs availability and read-access checks.
2. Tap **Choose read access** and grant steps for this run. HealthKit keeps per-type read grants private, including after the permission sheet completes. [Apple authorization behavior](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data)
3. With recent step samples in the Health app, tap **Check step history and resume**. The example chooses a publisher from a sample in the last seven days and checks a one-record filtered history page, a resumed finite-history page and an anchored changes resume. It shows counts and check results. An empty first page is inconclusive.
4. In the Health app, revoke steps for the example and repeat the check. Compare the result with the granted run. An empty result under revocation remains inconclusive about permission in the app. Record the Xcode and iOS versions, whether the Swift target built, and the check outcomes. Counts and pass/fail states are sufficient for the acceptance record.
5. With test readings and a test Google account, follow [Apple Health publishing setup](../health-codec-zepp/GOOGLE.md#apple-health-on-iphone). Load the workbook in Task Manager and compare reading values, timestamps and source metadata. Add a sample with an earlier observation time and delete a sample in Apple Health, then sync again to check that Sheets reflects both changes.

The Windows preflight built the TypeScript bridge and example bundle. It passed 44 existing health-store, history and origin tests plus three synthetic Capacitor example checks covering a successful resume, an empty first page and a publisher mismatch. Xcode build, signing, on-device permission handling and real HealthKit queries remain pending.

## Feature-gated skin temperature

The current Health Connect catalog has 33 record families. SkinTemperatureRecord is a separate structured shape:optional baselineCelsius, native measurementLocation, and owned timestampsMs/deltasCelsius arrays. No absolute/core temperature is synthesized. Android feature availability is checked before permission/history/change operations; every delta counts toward whole-page limits. The earlier 32-family SDK fixture stays intact and a separate new SDK fixture covers skin records. Two new SDK-fake emulator tests and three actual app bridge smoke checks pass without personal records or health prompts. Rebuild/sync the native and JavaScript pieces together. See [RingConn](../health-codec/docs/wearables/RINGCONN.md) for the selected source workflow and documented app4.5.0 additions.

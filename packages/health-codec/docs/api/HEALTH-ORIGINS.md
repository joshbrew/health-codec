# Choose which phone app supplied a reading

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](API.md)

<details>
<summary>On this page</summary>

- [Small workflow](#small-workflow)
- [Capabilities and provenance](#capabilities-and-provenance)
- [Native predicates and checkpoints](#native-predicates-and-checkpoints)
- [Apple devices and consumer coverage](#apple-devices-and-consumer-coverage)
- [Validation](#validation)

</details>
<!-- end guide navigation -->

A phone can hold records from several apps. Use this guide when you want, for example, the steps written by a watch app instead of all step records on the phone.

1. Connect [Apple HealthKit](../../src/integrations/apple-health/README.md) or [Android Health Connect](../../src/integrations/health-connect/README.md).
2. Use `observeHealthOrigins` to see which apps supplied the records you can read.
3. Select the exact app ID when creating your client. The same selection applies to history, changes and deletions.

An app ID identifies the publisher. One app can write records from several devices. Only data the app sent to the phone store can appear here.

[Apple HealthKit documentation](https://developer.apple.com/documentation/healthkit) · [Android Health Connect documentation](https://developer.android.com/health-and-fitness/guides/health-connect)

**Testing** · The Android bridge ran on an emulator. The Swift bridge still needs compilation and testing on Apple hardware.

## Small workflow

```js
import {
  createHealthConnect,
  observeHealthOrigins,
} from 'health-codec/local/health';
import { nativeHealthDevice } from 'health-codec/api/sources/native-health';
import { createHealthApi } from 'health-codec/api';

// storeOptions supplies the native bridge and host-authorized user/store/connection IDs.
const store = createHealthConnect(storeOptions);
const page = await store.historyPage({
  metric: 'sleep',
  fromTimeMs,
  toTimeMs,
});
const choices = observeHealthOrigins(page).origins;
// Your user chooses an observed publisher. An app may represent multiple watches/rings.
const origin = await choosePublisher(choices);
store.close();
const selected = createHealthConnect({
  ...storeOptions,
  originAppIds: [origin.appId],
});
const device = await createHealthApi({
  ring: nativeHealthDevice(selected),
}).start('ring', { metrics: ['sleep', 'heartRate'] });

try {
  const sleep = await device.getSleep({ fromTimeMs, toTimeMs });
  await consume(sleep); // selected native-store page,origin fields and cursor survive
} finally {
  await device.disconnect();
}
```

Supply your own selection screen, storage function, time window and connection settings. Each entry in `observeHealthOrigins(page).origins` includes an app ID and a count. Return the chosen entry’s `.origin` from `choosePublisher`. For Apple, use `createHealthKit` with the Apple bridge.

Choose 1 to 32 publisher IDs. A record can come from any selected publisher. IDs are case sensitive and can contain up to 1,024 ASCII letters, digits, periods, underscores or hyphens. The client removes duplicates, sorts the IDs and freezes the list.

Omit `originAppIds` to read all permitted sources. An empty list produces an error. Native requests/page/cursor envelopes use `[]` to represent the deliberate all-origin scope.

`store.originAppIds` and each page's `originAppIds` show that exact scope. Getters remain familiar (`getSleep`, `getHeartRate`, `getHrv`, etc.); their payload remains the provider's actual typed page. `.api` retains native history/change methods.

The existing [history guide](../health-services/HEALTH-HISTORY.md) describes all 32 Health Connect and 66 cataloged HealthKit record families and platform differences.

## Capabilities and provenance

`await store.availability()` adds:

- `originAppIds`: this client's immutable selection.
- `originFilterAvailability`: `supported`, `unsupported` or `unconfirmed`.
- `originFiltering`, when the bridge explicitly confirms version 1 app-ID predicates for **both history and changes**.

Missing flags from an older bridge mean unconfirmed; an unavailable platform reports unsupported. A filtered standalone read first checks the native capability before any health-data operation and caches only that capability.

Explicit common setup already checks availability and reuses that result. An incapable common bridge returns an actionable update state before permission requests or records.

Every filtered page and initial Health Connect change token must also echo its canonical native selection; any out-of-scope upsert or missing/mismatched acknowledgement rejects the whole result without delivering a cursor.

A host that lies about predicates is outside the trusted native-bridge contract; the echo is not a cryptographic attestation.

Record attribution remains separate:

- `record.source` identifies the authorized participant, logical **phone health store**, connection and provider transport.
- `record.origin.appId` identifies the native publisher package/bundle. `sourceVersion`, `manufacturer`, `model` and `recordingMethod` remain optional, exact native metadata.
- Source apps may publish for several physical devices, and metadata may be absent. This API does not authenticate a physical serial or deduce a model from the package ID.

`observeHealthOrigins(page, {maxOrigins: 128})` inspects one already-read page without scanning history or retaining an ID index. It groups exact app/version/manufacturer/model/recording-method tuples, counts **upsert changes**, and reports the first record start/last record end.

Repeated upserts are counted repeatedly; these are not unique-device/record counts or physiological totals. Group overflow fails explicitly rather than truncating a source list. `scope: 'page-upserts-only'`, `hasMore` and `unattributedDeletionCount` make its limits explicit.

Empty pages do not establish denied access, absent devices, missing history or unsupported brands.

## Native predicates and checkpoints

Android uses the actual Health Connect 1.1.0 `ReadRecordsRequest.dataOriginFilter` **before native paging** and `ChangesTokenRequest.dataOriginFilters` when establishing the change log.

Deletion-only replies retain their native IDs and the scoped token; no record-ID-to-device index or inferred publisher is required. Permissions remain OS grants for record types, not per-app authentication.

Swift resolves public `HKSource` objects through a bounded `HKSourceQuery`, then combines the date predicate with `HKQuery.predicateForObjects(from: selectedSources)` in the anchored query. Source discovery covers that sample type without a time-window restriction.

Filtered checkpoints retain a secure archive of the selected source objects and merge them with newly discovered matching sources on resumption.

This preserves the source predicate when a publisher's last sample disappears, while allowing newly observed matching publishers into subsequent queries.

Restored source IDs must match the configured selection; the combined set is capped at 1024 and shares the checkpoint's encoded-size limit. If no selected source is known, the query uses a false predicate and never falls back to all sources.

Source resolution and anchored reads are tracked under the same cancellable native operation. Apple's anchored-query API documents predicate filtering for both additions and deleted objects.

Actual archive round trips, source-set changes and deletion behavior still require Apple-platform validation.

Public cursors are **version 2** and bind provider, metric, participant, logical store, time predicate and canonical publisher selection. Connection IDs may change across foreground sessions.

Native checkpoints also wrap the SDK token/anchor with exact kind, metric, publisher IDs and history window; they reject changed predicates before invoking the native data read. These envelopes provide scope validation, not authentication, encryption or tamper-proof authorization.

Protect checkpoints with the local dataset and commit data/deletions and cursor atomically.

Rebuild the client and native host together. Old unscoped checkpoints require explicit reconciliation; do not relabel or edit an old cursor to reuse it for a new publisher selection. Each native checkpoint is capped at 131072 encoded characters.

The stable record identity from `healthRecordKey` remains unchanged: selecting the same native record through two views does not create a second record identity.

## Apple devices and consumer coverage

HealthKit is Apple's on-device framework. The implemented bridge can read the supported stored record families that Apple Watch or other apps have written into Apple Health, subject to native availability and read authorization.

[Apple XML export import](../files/FILES.md) is a separate existing route. The Swift bridge still needs Xcode/device testing; direct live watchOS raw-sensor streaming is not implemented by this history API.

HealthKit deliberately does not reveal read-grant state, so read access remains `unknown` even after a completed prompt.

For RingConn, Xiaomi/OHealth, Samsung and similar ecosystems, this improvement identifies/selects records **actually shared into the phone store**. It does not add direct proprietary BLE/cloud adapters, raw PPG, missing HRV, proprietary scores or full manufacturer account history.

The [consumer inventory](../reference/CONSUMER-COVERAGE.md) retains those gaps and physical/account/approval gates.

## Validation

52 focused JavaScript/common/wire/store checks pass, including 15 new origin checks and 37 affected regressions. 16 Android native record tests (four new) and three actual app bridge smoke tests pass on the installed Android 17/API37 emulator. No permission prompts, real health records, physical wearable or cloud credentials were used by these automated checks.

Android tests validate actual SDK history filtering/paging across synthetic publishers, empty selections, canonical IDs, native checkpoint predicate binding and serialization. The official `FakeHealthConnectClient` alpha03 **does not implement origin-filtered change tokens**.

That test uses its documented override to inspect the actual `ChangesTokenRequest` and return a native-shaped deletion-only response; it establishes our request/response/scope handling, not actual framework filtered-deletion acceptance.

Existing unfiltered insertion/deletion/expiry tests still run. Strict public hints and invalid-input/type consumers pass.

Physical store ingestion, real granted SDK filtered-change behavior, Apple compilation/source queries/deletions and cross-device/model provenance remain separate acceptance work. No all-repository test run or automatic background collection is installed.

Primary references: [Android raw reads](https://developer.android.com/health-and-fitness/health-connect/read-data), [Android changes](https://developer.android.com/health-and-fitness/health-connect/sync-data), [Apple source predicates](https://developer.apple.com/documentation/healthkit/hkquery/predicateforobjects%28from%3A%29-89b4t), [Apple anchored-query predicate](https://developer.apple.com/documentation/healthkit/hkanchoredobjectquery/init%28type%3Apredicate%3Aanchor%3Alimit%3Aresultshandler%3A%29), [Apple authorization](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data).

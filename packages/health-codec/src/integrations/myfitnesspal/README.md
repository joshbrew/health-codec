# Myfitnesspal

<!-- generated overview -->

[Driver directory](../README.md#health-records-and-fitness-services) · [Guide](../../../docs/health-services/MYFITNESSPAL.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Existing-partner cloud plus user CSV/JSON exports**

Typed native reads, polling and imports checked. New partner access closed/gated and live account/export acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Cloud request · `myFitnessPalDevice`

#### Setup

**Account data** · Run the client on a trusted host. Keep credentials there and handle renewals in the app.

Use the authorized account and check the [provider guide](../../../docs/health-services/MYFITNESSPAL.md) for grants and query limits.

Pass `request`, `clientId`, `accessToken`, `providerUserId`, `scopes` in `clientOptions`. Supply the HTTP request function from your host. Use `MyFitnessPalCollectionOptions { date }` for `request`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { myFitnessPalDevice } from 'health-codec/api/sources/myfitnesspal';
import {
  createMyFitnessPalDataClient,
} from 'health-codec/cloud/myfitnesspal';

const client = createMyFitnessPalDataClient(clientOptions);
const sensor = myFitnessPalDevice(client);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor');

  const result = await device.getNutrition(request);

  if (result.status === 'ok') {
    console.log(result.data.nutrition);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `myFitnessPalDevice` |
| --- | --- |
| Read once | `getNutrition(request)`, `getWeight(request)`, `getHydration(request)`, `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| `device.api` | `user`, `measurements`, `measurement`, `diary`, `entry`, `water`, `exercise`, `subscriptions`, `subscription` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `nutrition`, `weight` | `raw`, `nextPageToken` |
| `hydration` | `date`, `cups`, `milliliters` |
| `profile` | `item` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.getNutrition(request);
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

Integration ID: `myfitnesspal`. [Full guide](../../../docs/health-services/MYFITNESSPAL.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [myfitnesspal-admin.ts](cloud/myfitnesspal-admin.ts), [myfitnesspal-models.ts](cloud/myfitnesspal-models.ts), [myfitnesspal.ts](cloud/myfitnesspal.ts), [device.ts](device.ts) | `health-codec/cloud/myfitnesspal` |
| file | implemented | [myfitnesspal-worker.ts](files/myfitnesspal-worker.ts), [myfitnesspal.ts](files/myfitnesspal.ts) | `health-codec/files/myfitnesspal` |

Common handles: [myFitnessPalDevice](device.ts) (`health-codec/api/sources/myfitnesspal`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## MyFitnessPal v2

Independent existing-partner client/provider in `health-codec/cloud/myfitnesspal`, explicit account/subscription helpers in `health-codec/cloud/myfitnesspal-admin`, and local export readers/workers in `health-codec/files/myfitnesspal`. Reviewed 2026-10-21. [Audit](../../../evidence/coverage/myfitnesspal-coverage.json): 77 indexed reference pages, 19 method/path operations, 20 logical operations, nine reads, five polling branches, 13 published models/80 fields, and three CSV categories.

## Access

The [official developer portal](https://myfitnesspalapi.com/) says new API-access requests are not being accepted. The [published v2 reference](https://myfitnesspalapi.com/docs/) remains available for existing approved clients. This implementation does not obtain approval or assume a self-service sandbox. Client ID, secret and configured redirect are host-only. No account login/password/session scraping, live account requests or credentials were used in validation.

```js
import { createMyFitnessPalProvider } from 'health-codec/cloud/myfitnesspal';

const provider = createMyFitnessPalProvider({
  clientId: process.env.MFP_CLIENT_ID,
  clientSecret: process.env.MFP_CLIENT_SECRET,
  redirectUri: 'https://your-host.example/connect/myfitnesspal/callback',
  calendarTimeZone: 'America/Los_Angeles',
  scopes: ['diary', 'measurements'],
  metrics: ['profile', 'diary', 'measurements', 'water'],
  // historyStartDate: '2020-01-01', // explicit source calendar date
});
// Register with createCloudEngine and your encrypted store/authorize policy.
// beginAuthorization/completeAuthorization own the one-use OAuth state.
// Explicitly enqueue or schedule each selected metric; see CLOUD.md.
```

All API/auth requests use `https://api.myfitnesspal.com/v2`. Older HTTP examples are not followed. OAuth is confidential, form-encoded and state-bound; no PKCE enforcement is claimed. The code is documented as single-use with ten-minute expiry. The token response's `user_id` binds identity; client/user headers accompany data requests, and a fresh profile checks that exact ID. A public profile is not independently treated as token ownership proof. Private credential HMAC seals bind subject, grant, configuration, access/refresh tokens and expiry.

Refresh requests include `user_id`, client ID/secret and refresh token. A new refresh token replaces the old one; an omitted refresh token retains the prior token because the documentation does not require single-use rotation. Access-only grants reconnect after expiry. Replacement credentials persist before verification, including when the returned token subject changes; verification then rejects that identity. HTTP401 permits one refresh, refresh400 requests reauthorization, and HTTP429/Retry-After defers work. Actual consent, scope reuse, refresh/rotation and production acceptance remain untested. See [user authorization](https://myfitnesspalapi.com/docs/user-authentication/), [code response](https://myfitnesspalapi.com/docs/auth-response/), [token response](https://myfitnesspalapi.com/docs/post-response/) and [refresh parameters](https://myfitnesspalapi.com/docs/refresh-request-body-form-parameters/).

## Typed expected outputs

The public client re-exports `MyFitnessPalUser`, `MyFitnessPalUserProfile`, `MyFitnessPalAccount`, privacy/goal/location/diary preference types, `MyFitnessPalMeasuredValue`, `MyFitnessPalNutritionalContents`, `MyFitnessPalExercise`, `MyFitnessPalMeasurement`, `MyFitnessPalDiary` and `MyFitnessPalSubscription`. All 13 documented structures and their 80 fields are represented, plus dedicated water, token/error, notification and `item`/`items` envelope types. Methods return these types directly; no generic user-supplied cast is needed to inspect documented fields.

```ts
const page = await api.diary({ date: '2026-10-21' });
const entry = page.raw.items[0];
entry.nutritional_contents?.protein; // number | exact integer string | null | undefined
entry.nutritional_contents?.energy?.unit;
const profile = await api.user();
profile.item.diary_preferences?.meal_names;
```

Known fields support sparse/nullable responses, unknown fields stay `unknown`, and the lossless integer parser represents unsafe integer tokens as exact decimal strings. JSDoc distinguishes grams, milligrams, percent USRDA, measured units and clocks. These expected wire types do not claim exhaustive runtime validation of every remote field. Runtime guards enforce structural envelopes, exact IDs, source/client bindings, scopes and limits. An audit is not itself a typed response model: earlier integration gaps are being tracked separately in `provider-type-coverage.json` and the ongoing unified typing pass.

## Complete read surface

`createMyFitnessPalDataClient({request, clientId, accessToken, providerUserId, scopes})` is an advanced host client. Supply a trusted bounded request function, normally `CloudContext.request`. It cannot choose arbitrary URLs or a different user per call.

| Method | Contract / scope | Source fields |
| --- | --- | --- |
| `user()` | Exact selected user; base OAuth access | Six complex profile/preference branches explicitly requested, plus native ID/username |
| `measurements({date, pageToken?, maxItems?})` | Per-calendar-day collection / `measurements` | Native ID, type, value, unit, date and modified clock |
| `measurement(id)` | Exact object / `measurements` | Same original resource envelope |
| `diary({date, pageToken?, maxItems?})` | Daily meals/exercises/steps/aggregates / `diary` | All seven complex branches explicitly requested |
| `entry(id)` | Exact diary resource / `diary` | Full native workout/step/meal metadata if available |
| `water(date)` | Dedicated bare water response / `diary` | Original date/cups/milliliters; selected user query fixed |
| `exercise(id, version?)` | Public/private definition / `private-exercises` | ID, version, type, description, METs and public flag |
| `subscriptions({pageToken?, maxItems?})` | Client/user subscription collection / `subscriptions` | ID, client/user IDs, content type and creation clock |
| `subscription(id)` | Exact subscription / `subscriptions` | Same typed resource and identity fields |

No scalar/null/error body becomes an empty history. Unknown native types/fields and duplicate unnamed meals are retained. `tran_fat` keeps the published spelling; vitamin A/C, calcium and iron are percentages of USRDA rather than nutrient masses. Source measured-unit objects, offsets, negative elevation change, versioned exercises, strength sets/reps/weight and step parent/device/primary flags remain intact. Nothing merges raw step segments with aggregates or assumes they can be summed without double counting. The measurement collection currently documents weight only; other measurement model examples do not prove additional type access. There is no published public food-search/recipe/individual-ingredient endpoint in this reference.

The reference contains inconsistencies: collection examples alternate `type/date` with `types/entry_date`; the implementation follows the concrete v2 full-request example. One list says `exercise_entry` while models/examples use `exercise`. Water's bare object differs from the general envelope rule. Main nav uses singular subscription while actual operation pages use plural subscriptions. These are explicitly recorded, not silently invented compatibility fallbacks. Authenticated wire acceptance is pending.

## Efficient polling and raw storage

Default interval is six hours, with seven recent overlapping calendar days and a full pass every 30 days. Initial history defaults to seven preceding calendar days plus the current day, persisted per cursor; set `historyStartDate` for older permitted history. `calendarTimeZone` is mandatory and separate from UTC receipt/modified timestamps. No artificial `observedTimeMs` is assigned to day-based data. Raw payloads are retained under completed day manifests; `assembleMyFitnessPalWindows(allLocalReadPages)` selects current parts without deduplicating source rows or exposing stale tails after shrinking results.

HTTP `Link` pagination is exposed by the shared engine as bounded response metadata. The provider validates origin, path, duplicate controls, filters and page size, then rebuilds requests using only the next opaque token on the fixed route. It never follows an arbitrary authenticated URL. Default/max page size is 100; each window caps at 64 parts and a cycle defaults to 10,000 pages. Repeated tokens fail. Plans persist before data fetching, so retry does not advance an unfinished calendar window. A native part above 512 KiB fails visibly rather than truncating fields; the generic network parser also applies its own byte/depth bounds. Day-only reads cannot be safely subdivided into guessed intraday parameters.

No numerical vendor quota was found in the reviewed public reference. The default 60 requests/minute with 250-ms spacing is a conservative local policy; configure `rate` for your actual approved contract and coordinate quotas across databases. No import-time polling, automatic export or background scheduler starts. Old changes beyond overlap wait for full reconciliation. No server snapshot isolation, modification watermark or complete deletion feed is promised; empty complete windows replace that result only. Arbitrary targeted callback/history jobs remain host-owned.

## Explicit controls and unverified callbacks

`createMyFitnessPalAdminClient({...clientOptions, clientSecret, refreshToken?, authorize})` offers `createSubscriptions()`, `deleteSubscription(id)` and `revokeToken('access_token' | 'refresh_token')`. Each requires explicit host approval. Subscription creation sends the documented empty body and creates all configured content types; it is not performed during linking/polling. Deletion first reads the exact subscription and checks user/client ownership. Revocation uses confidential Basic authentication and the configured token, expects an empty JSON object, and is separate from local disconnect/purge. Provider propagation may lag. No profile, diary or measurement writes are implemented.

`parseMyFitnessPalNotifications(bytes)` returns bounded typed **`verified: false`** hints. The public callback description does not publish a signature/replay contract, so no `verifyWebhook` adapter or direct health-record mutation is offered. Allowed exact origins/paths and day selectors are checked; a malformed published meal URL example is not accepted as a verified route. Your host must authenticate delivery per its approved contract, authorize the linked user and durably enqueue a re-query. Do not fetch an incoming arbitrary `item_url` with account tokens.

## Premium file exports

Current [official export instructions](https://support.myfitnesspal.com/hc/en-us/articles/360032273352-Export-your-nutrition-progress-and-exercise-data) describe Premium/Premium+ exports requested on the website or app and delivered by email as a ZIP with three CSVs: nutrition, progress and exercise. Nutrition is meal-level and can include notes/timestamps; progress includes logged measurements; exercise includes workouts/steps/tracker burns and exercise notes. The account selects a date range. This package does not send the export email or open email/download links.

Unzip intentionally selected files locally, then use `readMyFitnessPalCsv`, `readMyFitnessPalCsvStream`, or `readMyFitnessPalCsvInWorker` with `kind: 'nutrition' | 'progress' | 'exercise'`. Positional headers/cells preserve duplicate names, notes, raw units/timestamps, blank/zero/leading-zero values and unknown columns. Actual current export layouts remain unverified; no typed field names are invented for unversioned CSV. Shared bounded CSV parsing and branded worker types reuse the new package's common parser, not an old MyFitnessPal package or another provider's identity wrapper.

`createMyFitnessPalImportClient({source, authorize, onBatch, batchSize?})` carries host-selected export ID/owner/target/time with `providerId: 'myfitnesspal'` and `identityBinding: 'host-asserted-export'`. Stage batches and publish only after a successful complete summary. Malformed suffixes, abort, host revocation or consumer failure can arrive after earlier batches. No export row proves account identity or authorizes sharing/deletion. Limits, stream/worker backpressure and staging semantics match the [documented shared CSV behavior](../../../docs/health-services/CRONOMETER.md), including owned byte snapshots, UTF-8/quoted-newline handling, explicit ragged/headerless modes, one acknowledged worker batch and bounded deadlines. Local persistence, atomic publication, retention, encryption, backups and purge stay host-owned.

## Validation

27 focused MyFitnessPal tests plus 32 changed shared-CSV/Cronometer regressions pass, including actual encrypted SQLite and Node worker runs. Strict public consumer types verify method-level structured outputs and reject incorrect model values. All 13 model property sets are checked against the audit. No full suite rerun, current real export, actual browser/mobile/device, approved partner OAuth/API, production quota or genuine callback has been validated. Existing credentials and approved setup are needed only for optional live validation. Typed models and passing synthetic tests are not a production compatibility claim.

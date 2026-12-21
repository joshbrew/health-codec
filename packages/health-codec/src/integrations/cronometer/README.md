# Cronometer

<!-- generated overview -->

[All drivers](../README.md) / [Health records and fitness services](../README.md#health-records-and-fitness-services) · [Detailed guide](../../../docs/health-services/CRONOMETER.md) · [API reference and types](#api-reference-and-types)

**Import food servings, nutrients and saved recipes.** Start with an exported CSV or recipe JSON file. Direct partner access requires approval.

**External resources** · [Cronometer partner program](https://cronometer.com/blog/partner-with-us/) · [Cronometer Pro FAQ](https://cronometer.com/blog/cronometer-pro-faq/)

<details>
<summary>Supported formats and testing limits</summary>

User-authorized CSV/recipe JSON imports

Bounded staged import implemented. Partner cloud approval and actual export acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

**Read a food diary export**
1. Export the servings CSV. Read the file into a Uint8Array named `bytes`. In the example, replace `consume` with `console.log` to inspect a test row.
2. Open the [code example](../../../docs/health-services/CRONOMETER.md#csv-api-and-data-preservation) and supply those inputs.
3. Check the result. One row per entry, including the original column values.

## Setup

### Run the import or sync job

Use createCronometerImportClient with awaited onBatch/authorization and publish only after complete; cloud access is approval-gated.

[Requirements and supported operations](../../../docs/health-services/CRONOMETER.md)

Entry points · `health-codec/files/cronometer`

<!-- end overview -->

Integration ID: `cronometer`. [Full guide](../../../docs/health-services/CRONOMETER.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| file | implemented | [cronometer-worker.ts](files/cronometer-worker.ts), [cronometer.ts](files/cronometer.ts) | `health-codec/files/cronometer` |
| cloud | approval-required | [GATED-INTEGRATIONS.md](../../../docs/reference/GATED-INTEGRATIONS.md) | Approval required |

File reader implemented; cloud requires approved access.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Cronometer: exports now, partner API gated

Independent, dependency-free local readers are implemented in `health-codec/files/cronometer`, with optional browser/Node worker processing in `health-codec/files/cronometer-worker`. This increment does **not** claim an implemented Cronometer cloud provider. Reviewed 2026-10-21; see [coverage/access audit](../../../evidence/coverage/cronometer-coverage.json).

## Current access audit

Cronometer's current [partnership page](https://cronometer.com/blog/partner-with-us/) says API access is considered for selected organizations case by case. Its [Pro FAQ](https://cronometer.com/blog/cronometer-pro-faq/) identifies Everfit, Kalix and Practice Better as integrations with selected nutrition access. These facts establish a partner route; they do not publish an authentication flow, base URL, schema, user-selection contract, quotas or polling permission. Older community statements that no API exists are historical, not the current access policy. No partner login, token, URL or webhook has been guessed here.

The supported immediate route is a file the user intentionally exports. Cronometer staff describe website account exports of food/recipe diary entries, biometrics, exercises and notes, as well as chart data: [staff export instructions](https://forums.cronometer.com/discussion/1734/biometrics-and-notes), [food-log instructions](https://forums.cronometer.com/discussion/777/i-wish-to-export-food-logs), and [power-user guidance](https://support.cronometer.com/hc/en-us/articles/360020618211-Crono-Hacks-for-Power-Users). Current UI names can differ. On the website, look under More → Your Account → Account Data → Export Data, select a date range, then the desired export. The exact visible options, subscription entitlements and current output layout need validation with the actual account. No account login or export download is automated.

[Custom recipes](https://support.cronometer.com/hc/en-us/articles/360018510311-Create-Custom-Recipe) offer CSV/JSON export from their settings menu. [Custom foods](https://support.cronometer.com/hc/en-us/articles/360018240312-Create-a-Custom-Food) document spreadsheet export of their nutrients. [Pro clients](https://support.cronometer.com/hc/en-us/articles/360021494291-Pro-Client-Profile) have an export option after accepting the professional invitation; this does not provide our host with an API credential or account identity proof. PDF reports, photos/attachments, fasting histories and professional private notes are separately audited; this reader does not assert they are present in any CSV.

## CSV API and data preservation

```js
import {
  readCronometerCsv,
  cronometerCells,
} from 'health-codec/files/cronometer';

let header;
for (const event of readCronometerCsv(bytes, { kind: 'servings' })) {
  if (event.type === 'header') header = event;
  else {
    // Exact source strings, with all duplicate matching columns retained.
    const values = cronometerCells(header, event, 'Energy (kcal)');
    consume({ rowIndex: event.rowIndex, cells: event.cells, values });
  }
}
```

Input is a UTF-8 `Uint8Array`/Node Buffer slice or a string. Bytes are snapshotted at the API call, including the visible range of Buffer slices; shared-memory input is refused. `kind` is an explicit host label: `servings`, `daily-nutrition`, `biometrics`, `exercises`, `notes`, `food`, `recipe`, or `chart`. These are eight supported **structural CSV import categories**, not eight verified vendor schemas or remote APIs. No filename/content guess chooses the subject or data family. For daily summaries/charts, import only the actual file your account offers; that category is not a promise of a specific export option.

Every header and cell stays a string in its original order. Duplicate and empty column names remain separate positions, including unknown future nutrients, custom biometrics, source identifiers and unit labels. Zero, blanks, leading zeros, decimals, extremely large IDs, formula-like strings and timezone text are not converted, evaluated or deduplicated. Quoted delimiters, doubled quotes and embedded CR/LF/CRLF remain logical cell content. A leading UTF-8 BOM is recognized. Spreadsheet formulas are inert strings here; downstream spreadsheet output needs its own handling.

`header` events contain `columns`; `row` events contain zero-based `rowIndex`, one-based physical `lineStart`/`lineEnd`, and `cells`. No upstream stable ID, modified clock, offset, sampling rate, quality grade or physical sensor coverage is invented. A date-only diary entry stays date-only. UTC correlation requires a separately justified timezone/timestamp mapping. Blank does not mean measured zero; totals, individual entries and imported device values are not interchangeable. Exact quoting/byte formatting is not recreated from decoded CSV cells; retain the original file separately if required.

Defaults: first record is a header, comma delimiter, strict column count. Use `delimiter: ';'` or `'\t'` explicitly for other layouts; locale decimal commas remain strings. `columnPolicy: 'preserve-ragged'` retains unequal-length rows, and `header: false` treats every record as a row. These explicit options support unversioned food/recipe CSV sections without silently dropping their first record. In strict mode malformed quoting, ragged rows, NUL, invalid UTF-8 and incomplete records fail with a sanitized code/line. Header-only files succeed with zero rows; an empty file is not accepted as a complete export.

Limits default to 16 MiB input, 1,000,000 data rows, 512 columns, 65,536 UTF-16 code units per decoded cell and 524,288 source characters per row. Options allow at most 64 MiB, 2,000,000 rows, 4,096 columns, 1,048,576 cell characters and 4,194,304 row characters. Caps fail visibly, without truncating columns, notes or sensor values. Max row characters also bound pathological quoted syntax. The parser is linear in input size; synchronous iteration yields rows lazily, while retaining its owned file snapshot.

## Streams and workers

`readCronometerCsvStream(asyncByteChunks, options)` incrementally decodes UTF-8 across chunk/character/quote/newline boundaries, preserving line positions and enforcing a total input limit. Its memory is bounded by one owned producer chunk, decoder text and one row. It pulls more input only when the consumer advances and closes the source iterator when consumption ends. Producer I/O and cancellation while awaiting a producer remain host-owned; pass the same AbortSignal to your file/stream source. No file watcher or recurring upload is started.

```js
import { readCronometerCsvInWorker } from 'health-codec/files/cronometer-worker';

await readCronometerCsvInWorker(bytes, {
  kind: 'notes',
  batchSize: 128,
  timeoutMs: 30000,
  signal: controller.signal,
  onBatch: async (events) => {
    await stageLocally(events);
  },
});
```

The browser helper creates one dedicated module worker per explicit import, transfers its owned byte snapshot and waits for the async consumer before acknowledging each batch. Defaults are 128 events per batch and a 30-second startup/processing/consumer deadline (bounds 1–1,024 events and 1–120,000 ms). There is only one unacknowledged batch. Abort, parse failure, protocol failure or a stalled consumer terminates the worker; late completions cannot acknowledge more work. Host callbacks must cooperate with their own cancellation if they perform I/O. Worker parsing owns an additional bounded snapshot; streaming has lower memory use for already-streamed files.

Node can supply a `workerFactory` implementing the small browser-like interface, or call `startCronometerWorker({postMessage, onMessage})` in a host-owned `node:worker_threads` module. The same runtime powers `health-codec/workers/cronometer-browser`. Actual Node worker transfer, backpressure, errors, abort and deadlines are tested. The dedicated browser entry builds; a real browser/native mobile run remains unverified. No native SDK or worker thread is loaded by the local reader's import.

## JSON recipes

`readCronometerRecipeJson(bytesOrString, {maxBytes?})` returns `{kind: 'recipe', raw, sourceText}`. It accepts a structured object/array without inventing a stable Cronometer recipe schema. Nested ingredients, amounts, units, notes, cooking/serving metadata and future fields remain accessible if present. Unsafe integer JSON tokens become exact decimal strings in `raw`; original decimals, repeated JSON object keys, whitespace and escaped spellings remain in exact `sourceText`. As with normal JSON, `raw` resolves repeated keys to the final value, so use retained source text when lexical distinctions matter. Object keys cannot mutate prototypes.

JSON defaults to 4 MiB (up to 16 MiB), with bounded traversal at 32 levels/65,536 nodes. Invalid UTF-8, primitive roots, excessive size/depth and malformed JSON fail without source text in parser errors. Current actual recipe JSON structure and every nutrient/ingredient field are pending a consenting-user export; preserving arbitrary structured content does not establish semantic compatibility with a versioned schema. There is no automatic JSON or CSV write back to Cronometer.

## Ownership and staged imports

`createCronometerImportClient({source, authorize, onBatch, batchSize?})` provides `importCsv` and `importCsvStream`. `source` requires host-selected `exportId`, `ownerId`, `targetUserId`, and `importedTimeMs`. Each emitted batch carries immutable source metadata with `providerId: 'cronometer'`, `transport: 'file'`, and **`identityBinding: 'host-asserted-export'`**. None of these proves who created the file or grants access to its subject. The host checks its own authorized export association, including Pro/participant/support delegation, before importing.

The client checks `authorize` before parsing, before every batch and before returning a successful completion summary. It accepts one import at a time, awaits `onBatch`, and retains no health data/store/session after completion. Batch sequences and row indices identify local source positions only. Re-imports and overlapping date ranges are not deduplicated automatically; no absent row becomes a deletion. An export may have been edited or may omit data outside its selected range.

**Stage batches under the export ID. Publish them only after `{complete: true, rows, batches, source}` returns.** A malformed suffix, callback failure, revocation or abort can occur after earlier batches were delivered. Roll back/discard staged batches on failure; keep the previous complete import active until replacement succeeds. Atomic storage, retention, encryption, purge, backups and file-hash/audit history belong to the host. Nothing is written to Google Drive, shared with supporters or uploaded by these utilities. Sharing a task does not authorize importing another person's nutrition history.

## Validation and remaining work

`node examples/cronometer.mjs` demonstrates all eight CSV categories, duplicate nutrient columns/rows, recipe JSON preservation, streamed import and owner-bound staged completion, entirely offline. No login, cloud request, upload, email, file write or health-data persistence is performed. Focused tests cover parser/stream limits and boundaries, authorization/staging, exact strings/integers/notes, property-style quoting cases and real Node workers. Strict builds, public consumer types, icon and package checks also run. The earlier full suite is not rerun for this increment.

To implement partner polling next, we need the approved provider contract: official origins/routes, auth/consent/revocation/rotation, verified account/client targeting, complete food/diary/nutrient/biometric/exercise/log schemas and units, clocks, retention/backfill, changes/deletions, pagination, quotas, permitted polling/webhooks and sandbox fixtures. API keys alone do not establish those details. No external partnership enquiry was sent.

Cronometer also documents an [Apple Health connection](https://cronometer.com/blog/apple-health/) with selected exports. That is a local native-store route with separate user permissions and a subset of data, not evidence of remote Cronometer API access. The existing health-codec native bridge does not yet implement nutrition-record reads, so full Cronometer nutrition via HealthKit/Health Connect is explicitly pending. Screenshots/PDFs, private professional notes, attachments, raw sensor waveforms, account deletion and unapproved automatic scraping remain outside this increment.

## Cleanup

Finish pending writes before saving the sync position. Stop any scheduled jobs you started and close the store or file reader you opened.

<!-- generated API reference -->

## API reference and types

`health-codec/files/cronometer` · [Type declarations](../../../dist/files/cronometer.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `readCronometerCsv` | File bytes or text and export settings | Iterate over headers and rows. |
| `cronometerCells` | Header, row and column name | All cells matching that name, including duplicates. |
| `readCronometerCsvStream` | Async byte chunks and settings | Read rows as chunks arrive. |

`health-codec/files/cronometer-worker` · [Type declarations](../../../dist/files/cronometer-worker.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `readCronometerCsvInWorker` | Bytes and worker options | Receive groups of events in your callback. |

Paste this block into a TypeScript file. Hover over a name ending in `Args` to see the arguments in order. The next line names the result.

~~~ts
import type {
  readCronometerCsv,
  cronometerCells,
  readCronometerCsvStream,
} from 'health-codec/files/cronometer';
import type {
  readCronometerCsvInWorker,
} from 'health-codec/files/cronometer-worker';

type EventsArgs = Parameters<typeof readCronometerCsv>;
type Events = Awaited<ReturnType<typeof readCronometerCsv>>;

type CellsArgs = Parameters<typeof cronometerCells>;
type Cells = Awaited<ReturnType<typeof cronometerCells>>;

type StreamArgs = Parameters<typeof readCronometerCsvStream>;
type Stream = Awaited<ReturnType<typeof readCronometerCsvStream>>;

type WorkerResultArgs = Parameters<typeof readCronometerCsvInWorker>;
type WorkerResult = Awaited<ReturnType<typeof readCronometerCsvInWorker>>;
~~~

[Back to Health records and fitness services](../README.md#health-records-and-fitness-services) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

# Clinical FHIR Bulk Data / Epic Group Export

<!-- generated overview -->

[All drivers](../README.md) / [Clinical and laboratory](../README.md#clinical-and-laboratory) · [Detailed guide](../../../docs/clinical/BULK-DATA.md) · [API reference and types](#api-reference-and-types)

**Download records for an approved group.** Get the server address, group ID and permission to run a bulk export. Your app checks the job until the files are ready.

**External resources** · [HL7 Bulk Data](https://hl7.org/fhir/uv/bulkdata/STU2/export.html)

<details>
<summary>Supported formats and testing limits</summary>

STU2/Epic Group export jobs and streamed NDJSON

Bounded job/download parser implemented. Actual site/group/scopes and export acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

**Export a group of records**
1. Use an approved test group, the site’s FHIR and status addresses, and its token provider. Set the polling interval to the value the site allows. The example starts an export job.
2. Open the [code example](../../../docs/clinical/BULK-DATA.md#few-line-workflow) and supply those inputs.
3. Check the result. A list of files when the job finishes. Check each result category before saving.

## Setup

### Open the protocol session

A bulk export is an asynchronous job and typed NDJSON stream; preserve job/cancellation/paging APIs instead of pretending it is a live sensor.

[Requirements and supported operations](../../../docs/clinical/BULK-DATA.md)

Entry points · `health-codec/clinical/bulk`

<!-- end overview -->

[Guide](../../../docs/clinical/BULK-DATA.md) · [route manifest](integration.json) · public import `health-codec/clinical/bulk`.

`client.ts` owns explicit standards/Epic profile selection, scoped jobs, native manifests, polling and issued-file handles. `http.ts` owns native retry/management-JSON handling and delegates token/deadline/cancellation/concurrency ownership to the shared clinical transfer module. `ndjson.ts` owns the reusable demand-driven raw-record reader. Shared clinical URL/ID/query/type definitions remain canonical in the FHIR integration.

This implements protocol code and synthetic/loopback/worker validation, not live site/group/resource permissions or a deployed hospital import service. Native resources and raw record bytes survive; persistence, reconciliation, authentication state and approved endpoints remain host-owned.

<!-- generated driver guide -->

## Clinical Bulk Data exports

`health-codec/clinical/bulk` adds independent R4 Bulk Data job handling and streamed NDJSON resource access. Two explicit profiles share one implementation: a pinned **STU2 GET subset**, and **Epic Group Export** with its documented kickoff restrictions. Imports/factories do not start jobs, sign in, poll or download files. No SDK/runtime dependency is added.

## Few-line workflow

```js
import { createFhirBulkClient } from 'health-codec/clinical/bulk';

const bulk = createFhirBulkClient({
  baseUrl: approvedR4Base,
  getAccessToken: tokens.getAccessToken, // host-owned SMART provider or equivalent
  profile: 'epic-group',
  allowedStatusBases: [approvedBulkRequestBase],
});

const job = await bulk.start({
  target: { kind: 'group', id: approvedGroupFhirId },
  types: ['Patient', 'Observation'],
});
const ready = await job.wait({ signal, minPollMs: sitePollIntervalMs });
for (const category of ['output', 'deleted', 'error']) {
  for (const file of ready.files[category]) {
    for await (const row of job.read(file, { signal })) {
      await persistNativeResult({ category, row });
    }
  }
}
await job.delete(); // explicit remote export cleanup after host processing
bulk.close();
```

The URLs, group, scopes, token provider, polling interval and persistence hook are host configuration. Use a server/worker for backend credentials and sustained exports. The same tenant/client/user context must own the full job. A Group FHIR ID is not an MRN, an arbitrary list of patient identifiers, or permission to access a group. A successful export can include error/warning files and incomplete data: inspect all three categories before marking a host import successful. Deletion bundles are data for the host to reconcile; the library does not execute them against a database or EHR.

Use `try/finally` in an owning application to close local work even on failure. Remote cleanup is deliberately explicit: decide whether to retain an export for recovery before calling `job.delete()`. `job.close()` and `bulk.close()` abort local work; neither sends remote DELETE or erases downloaded host copies.

## Native API, types and output

| Handle | Operation | Expected I/O |
| --- | --- | --- |
| Client | `start(input, {signal}?)` | Explicit target/parameters → issued job; exactly one kickoff request, no automatic retry |
| Client | `resume({statusUrl,requestUrl})` | Trusted host-persisted job identity → local handle; no new export or immediate request |
| Client | `close()` | Abort pending HTTP/waits/readers and reject new work |
| Job | `status({signal}?)` | One request → `pending`, `rate-limited`, or `complete` |
| Job | `wait(options?)` | Bounded delay/backoff → complete manifest; no permanent scheduler |
| Job | `read(file, options?)` | Issued file handle → demand-driven typed async record iterator |
| Job | `delete({signal}?)` | Explicit status-URL DELETE → native acknowledgement; local job then closes |
| Job | `close()` | Local cancellation only |

Jobs expose `statusUrl`, `requestUrl`, and `kickoff`. Kickoff/cleanup acknowledgements retain HTTP status, typed OperationOutcome when supplied, original bounded body text/JSON, and `retryAfterMs`. A resumed job has `kickoff: null`. Pending results preserve native `X-Progress`, retry delay and optional outcome/body. Progress text is not converted into an authoritative percentage.

Complete results retain `data` and `raw` as the **same complete manifest**, plus exact `rawText` and native `Expires`. Manifest types cover `transactionTime`, original `request`, `requiresAccessToken`, `output`, optional `deleted`, `error`, file `type/url/count`, and unknown native extension fields. The original kickoff path must match; request query text may be canonicalized by the server and is retained without following it. Unknown extensions are preserved, not executed.

`ready.files` supplies frozen issued handles grouped as `output`, `deleted` and `error`. Each has `type`, `category`, URL, optional count and the original native file item. Download authorization uses an independent private record, so mutating native manifest fields cannot retarget a download or change token handling. Copied, fabricated and other-job file handles are rejected before network access.

File resource types are discriminated and generic. Narrowing the file gives concrete R4 hints without casting:

```ts
for (const file of ready.files.output) {
  if (file.type === 'Observation') {
    for await (const row of job.read(file)) {
      row.data.valueQuantity?.value; // Observation fields and schema JSDoc
      row.rawText; // exact original numeric lexemes
    }
  }
}
```

Error files yield `OperationOutcome`; deletion files yield transaction `Bundle` resources with DELETE request entries. Malformed deletion envelopes fail rather than becoming commands. The expected R4 types cover all 146 resource names from the existing pinned schema; a typed name does not establish that a site permits that resource. Runtime checks validate the envelope, expected resource type, deletion shape and resource budgets; they are not full profile, terminology or clinical validation. Native `count` is metadata, not proof that the host persisted every record.

## Profiles and native kickoff parameters

The default `fhir-stu2` profile requires an explicit `{kind:'group',id}`, `{kind:'patient'}` (all authorized Patient compartments), or `{kind:'system'}` target. System-wide access is never a default. GET parameters include resource `types` (`_type`), native instant `since` (`_since`), root `elements` (`_elements`), structured `typeFilters`, optional exact `includeAssociatedData`, and NDJSON `_outputFormat`.

Each filter is `{type, query}` using the existing bounded FHIR query object, including repeated values. Its resource must appear in `types`. Search-result controls such as `_sort`, `_count`, `_include`, `_revinclude` and paging controls are rejected. Native search predicates such as `_lastUpdated` remain available. Search encoding is applied to values and the enclosing filter separately; already-encoded URLs are not accepted as filter input. No optional filter is treated as an authorization or patient-isolation boundary, since server support/behavior must be accepted separately.

The concrete `epic-group` profile narrows TypeScript kickoff hints to a Group target and excludes `since/elements`; runtime checks enforce this for JavaScript too. It sends `_type`, optional `includeAssociatedData`, and structured `_typeFilter` only, leaving NDJSON as the server default. It rejects Patient filters, patient/subject/ID targeting and search-result controls. Native comma-valued filters get Epic's additional comma escaping. Which filters/resources/releases are enabled remains site-specific; the client cannot determine patient-compartment eligibility for every resource/search combination.

Epic's public tutorial documents Group-only operation and separate registration/group permissions. It describes release-dependent filter support and a slower polling cadence than typical interactive APIs. The profile defaults to a 10-minute minimum interval; configure a longer site-approved interval where needed. It does not fabricate incremental `_since` support, other export levels, an endpoint registry or patient discovery. The adapter is synthetically tested, with no actual Epic organization or sandbox acceptance claimed.

This increment pins the STU2 GET workflow rather than claiming complete current Bulk Data IG coverage. POST Parameters/patient-subset kickoff, `_until`, new-version manifest pagination, attachments, encryption extensions, alternate output formats and vendor-specific grants are not implemented. Plain FHIR reads remain available through [the clinical client](../../../docs/clinical/FHIR.md); [SMART](../../../docs/clinical/SMART.md) provides reusable host token handling.

## URL and token boundaries

All prefixes are full host-approved URL paths, normalized with a trailing slash. HTTPS is required; HTTP is permitted only for explicit numeric loopback development. Userinfo, fragments, path backslashes/encoded separators and redirects are rejected. Native queries and signed URL parameters remain intact. Cookies, referrers and HTTP caching are disabled. A custom fetch implementation must honor the same transport contract; browser CORS and response-header exposure remain server configuration.

| Configuration | Permission |
| --- | --- |
| `baseUrl` | Kickoff under this FHIR service; its own status and file paths may receive the configured token |
| `allowedStatusBases` | Additional authenticated status/DELETE prefixes, also valid for files within that approved route |
| `allowedFileBases` | Additional download prefixes; **does not** permit sending the EHR token |
| `allowedBearerFileBases` | Additional explicit token-recipient prefixes for authenticated files; download approval is also required |

Epic may issue a status URL under a sibling `.../FHIR/BulkRequest/` path instead of `.../FHIR/R4/`. Configure that exact approved prefix; the client does not infer or trust the entire origin. An external storage host needs its own download approval. `requiresAccessToken: false` always omits the bearer token, including same-origin files. `true` requires both download approval and explicit token-recipient scope. No redirect, reference, attachment URL or manifest extension is followed automatically.

Resume records contain sensitive job URLs. Restore them only from trusted host storage bound to the original tenant/account/scopes; accepting untrusted URLs would turn a backend into a credentialed gateway. Persist fresh manifest/file state as host data if needed, but obtain new issued handles with `status()` after resuming. Live objects and private authorization records are intentionally not serialized into a generic public request object.

## Polling, cancellation and compute bounds

`status()` makes one explicit request and returns the server delay for host scheduling. `wait()` owns at most one active polling loop per job, waits before its first request, doubles its delay to a configured cap, honors longer server `Retry-After` values, and handles status 429 without reissuing kickoff. Seconds and HTTP-date retry headers are supported; malformed delays fail rather than trigger immediate polling. A server delay beyond the remaining total deadline fails without an early extra request. Exhausting the request budget performs no extra request or final sleep. Other HTTP errors are returned for explicit host policy, with no generic retries or credential fallback.

| Limit | Default | Allowed range / behavior |
| --- | --- | --- |
| Active HTTP operations | 4 | 1–32; no hidden queue; a paused reader holds its slot |
| HTTP/token/header/management-body deadline | 15s | 100 ms–120s; includes stalled token providers |
| File read inactivity deadline | 15s | Same setting; runs during network I/O, **not consumer processing pauses** |
| Management JSON/body bytes | 1 MiB | 1 KiB–8 MiB, including infrastructure error bodies |
| Manifest file entries | 10000 | 1–100000 across all categories |
| Extra prefixes per list | 32 maximum | Fixed cap; no discovery |
| Wait minimum interval | 60s / Epic 10min | 100 ms–30min; use site-approved production intervals |
| Wait backoff cap | 30min | At least the minimum, at most 24h; server delay is never shortened |
| Wait requests | 100 | 1–1000 |
| Total local wait | 24h | 100 ms–7 days |
| File bytes received | 256 MiB | 16 bytes–1 TiB; streamed, not buffered as one file |
| NDJSON record bytes | 1 MiB | 16 bytes–16 MiB, excluding LF/CRLF |
| NDJSON input chunk | 1 MiB | 1 byte–16 MiB |
| Records per file | 1 million | 1–100 million |
| Parsed JSON structure | 100000 nodes / depth 64 | Per management object or record |

Only active waits/I/O create timers. No periodic renewal, idle worker, background polling queue or automatic restart is installed. Caller abort, job close and client close cancel owned readers and waits, including paused streams; breaking an iterator cancels its response. Late responses from a host fetcher ignoring cancellation are canceled instead of being retained. Errors expose stable data-free `code`/message and HTTP/outcome/retry metadata where available; native bodies, manifests, progress text and URLs can still contain clinical content and should not be automatically logged.

The NDJSON reader holds a bounded partial record and one source chunk, yielding one record at a time. More than 1024 consecutive empty chunks fail to prevent a no-data busy loop. Structural parsing can run in a worker and owned bytes can be transferred. Streaming limits apply to actual received/decompressed bytes, not just Content-Length. Previously yielded records remain yielded if a later line fails; host staging/commit and import checkpoints determine partial-failure recovery. There is no byte-range resume, automatic file replay, deduplication, attachment traversal or persistence layer.

## Standalone NDJSON

`readFhirNdjson(asyncByteSource, options?)` is reusable for host-provided files/streams. Options include expected `resourceType`, `maxLineBytes`, `maxBytes`, `maxRecords`, `maxChunkBytes`, and `requireFinalNewline` (default true). It rejects blank lines, BOMs, invalid UTF-8, embedded literal CR, unknown R4 resource names and malformed JSON. File HTTP accepts `application/fhir+ndjson`, `application/ndjson` and the common `application/x-ndjson` alias. Set `requireFinalNewline:false` only for a sender that explicitly permits an unterminated last record.

Rows contain `data`, `raw` (same unedited parsed object), exact `rawText`, owned `rawBytes` including the original LF/CRLF, `lineEnding`, and `lineNumber`. JavaScript numeric precision applies to parsed numbers; original decimal lexemes remain in text/bytes. Source iterators close on break/error. Inputs must remain owned/stable until the reader advances; SharedArrayBuffer input is rejected. No dates, units, patient identifiers, SampledData or Binary attachments are inferred or normalized.

## Validation and primary references

Focused synthetic checks exercise the real local HTTP sequence, authenticated/signed/external downloads, native outcomes and partial success, all UTF-8/CRLF split positions, limits, cancellation/deadlines, polling ownership/backoff, paused readers, exact byte ownership and an actual Node worker. Strict public consumers verify concrete Epic kickoff hints and Observation/Bundle/OperationOutcome outputs with `skipLibCheck:false`. No real patient, Epic tenant, clinical device, cloud key or live hospital feed was used. [Machine evidence](../../../evidence/coverage/fhir-bulk-coverage.json) records exact checks and source digests.

Reviewed 2026-10-23: [HL7 Bulk Data STU2 export](https://hl7.org/fhir/uv/bulkdata/STU2/export.html), [FHIR R4 asynchronous pattern](https://hl7.org/fhir/R4/async.html), [NDJSON specification](https://github.com/ndjson/ndjson-spec), and [Epic's Bulk Data tutorial](https://fhir.epic.com/Documentation?docId=fhir_bulk_data&section=Using_the_Bulk_Data_APIs). The STU2 publication is explicitly version-pinned; newer IG behavior requires its own audit. No vendor runtime or implementation source was copied. [Clinical inventory](../../../docs/clinical/CLINICAL.md) distinguishes protocol code from organization/model acceptance.

## Cleanup

Finish or cancel pending reads. Release any session, listener or transport your app opened. A standalone message parser has no connection to close.

<!-- generated API reference -->

## API reference and types

`health-codec/clinical/bulk` · [Type declarations](../../../dist/clinical/bulk.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `createFhirBulkClient` | Server URL, token callback and site profile | Call start for an export job. Use wait for the file list and read to iterate through a file. |

Paste this block into a TypeScript file. Hover over a name ending in `Args` to see the arguments in order. The next line names the result.

~~~ts
import type {
  createFhirBulkClient,
} from 'health-codec/clinical/bulk';

type ClientArgs = Parameters<typeof createFhirBulkClient>;
type Client = Awaited<ReturnType<typeof createFhirBulkClient>>;

type Job = Awaited<ReturnType<Client['start']>>;
type FileList = Awaited<ReturnType<Job['wait']>>;
~~~

[Back to Clinical and laboratory](../README.md#clinical-and-laboratory) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

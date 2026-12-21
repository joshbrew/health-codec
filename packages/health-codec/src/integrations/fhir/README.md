# FHIR R4 / SMART clinical standards

<!-- generated overview -->

[All drivers](../README.md) / [Clinical and laboratory](../README.md#clinical-and-laboratory) · [Detailed guide](../../../docs/clinical/FHIR.md) · [API reference and types](#api-reference-and-types) · [Example](../../../docs/start/RECIPES.md#clinic-or-hospital-fhir-records)

**Look up records or track a particular observation for one patient.** Use an authorized FHIR R4 server. Choose the patient and the codes that identify each measurement.

**External resources** · [FHIR R4 specification](https://hl7.org/fhir/R4/) · [HAPI FHIR server](https://hapifhir.io/hapi-fhir/docs/server_plain/introduction.html)

<details>
<summary>Supported formats and testing limits</summary>

FHIR R4 read/search/history and SMART authorization

Generated resource types and synthetic/local HAPI evidence. Site grants and actual patient/resource acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Save a response](#save-a-response)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Choose a reading · Clinical server query · `fhirDevice`

#### Setup

[Find the connection settings and examples](../../../docs/clinical/FHIR.md).

| Pass in | Where it comes from |
| --- | --- |
| `client` | The connected client for this device or account. |
| `options` | Settings for this driver. Include `patientId`, `metrics`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ client, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { fhirDevice } from 'health-codec/clinical/fhir';

export async function runSensor({ client, options, metric, request }) {
  const sensor = fhirDevice(client, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    if (metric === undefined) {
      console.log(device.capabilities());
      return;
    }

    // Start task
    if (!device.capabilities().read.includes(metric)) {
      throw new Error('Choose a metric registered for this device');
    }

    const result = await device.read(metric, request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the names your setup enabled. This first call closes after listing the names.

Pick a name from `read` for one reading. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ client, options, metric, request })`.

**No data?** Check the selected source and permissions. Print `device.capabilities()` inside the task to see which requests are available.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value.

Choose a patient and authorized observation codes. Inspect the original resource for coding, value, unit and effective time. Preserve search links for paging.

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `capabilities`, `read`, `vread`, `search`, `next`, `searchPages`, `history`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Inspect the active mapping

Use the returned names when choosing a metric. This prints the available operations and the fields in one successful response.

~~~js
console.log(device.capabilities());
const item = await device.read(metric, request);
if (item.status !== 'ok') throw item;
const value = Object.values(item.data)[0];
console.log(value && typeof value === 'object' ? Object.keys(value) : value);
~~~

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.read(metric, request);
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `fhirDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[integration.json](integration.json) lists the explicit clinical route, sources and public imports. [Detailed guide](../../../docs/clinical/FHIR.md), [clinical tooling scan](../../../docs/clinical/CLINICAL.md) and [type/source audit](../../../evidence/coverage/fhir-coverage.json) distinguish implemented standards code from site/vendor/device validation and future protocols.

No hospital, patient account or public sandbox was connected. Native resource data remains unedited; no proprietary Epic implementation or universal clinical/medical device compatibility is asserted.

<!-- generated driver guide -->

## Clinical FHIR R4 client and common getters

Public import: **`health-codec/clinical/fhir`**. Independent read/search/version/history JSON access with complete R4 resource type hints and preserved native responses. This is the first clinical standards foundation, not a claim of access to every EHR or all vendor-specific APIs. It has no SDK/runtime dependency, automatic patient matching, write operation, data upload, endpoint registry scan or background polling.

```js
import { createFhirClient, fhirDevice } from 'health-codec/clinical/fhir';
import { createHealthApi } from 'health-codec/api';

const client = createFhirClient({
  baseUrl: authorizedClinicFhirUrl,
  getAccessToken,
});
const patient = createHealthApi({
  clinic: fhirDevice(client, {
    patientId: selectedFhirPatientId,
    metrics: { heartRate: { code: 'http://loinc.org|8867-4' } },
  }),
}).device('clinic');
await patient.setup({ source });
const result = await patient.getHeartRate({
  date: ['ge2026-01-01', 'lt2026-02-01'],
});
if (result.status === 'ok') consume(result.data.heartRate, result.raw);
```

The code filter is an explicit example, not an automatically inferred measurement mapping. Define the codes/categories appropriate to the site's data and granted scopes. A familiar getter does not imply a live sensor, particular unit, aggregation method or clinically equivalent code. Patient IDs are actual IDs in this one FHIR service, not MRNs, arbitrary routing IDs or a global identity. Host authorization binds the selected person, site, scopes and native credentials. The `source` object remains application routing context. Construct the client from a host-approved base URL; do not accept an arbitrary untrusted tenant URL as authorization.

## Local HAPI FHIR preflight

Build Health Codec, extract the official HAPI FHIR 8.8.2 CLI archive, then run this example from the package directory with a Java 17 or newer JDK.

```sh
node examples/fhir-hapi-preflight.mjs "/path/to/java" "/path/to/hapi-fhir-cli.jar"
```

The example uses the Plain Server classes in the JAR to serve fixed synthetic resources in memory. It binds to a dynamically assigned loopback port and shuts down when the check finishes. It exercises the R4 capability statement, patient-scoped observation search across two HAPI-generated pages, read and versioned read, instance history, a native OperationOutcome, and the common heart-rate getter. Java and HAPI are optional tools for this example. [HAPI Plain Server](https://hapifhir.io/hapi-fhir/docs/server_plain/introduction.html) · [HAPI CLI release](https://github.com/hapifhir/hapi-fhir/releases/tag/v8.8.2)

## Native object tree and exact types

| Method | Expected native output / behavior |
| --- | --- |
| `capabilities(request?)` | Complete CapabilityStatement, with explicit R4 version check (4.0.0/4.0.1) |
| `read(type,id,request?)` | `FhirResponse<FhirResourceMap[type]>`; 146 exact resource names |
| `vread(type,id,versionId,request?)` | Specific historical resource version; no guessed latest revision |
| `search(type,query?,request?)` | Original searchset Bundle plus typed `matches[]`; included resources/outcomes stay in native Bundle |
| `next(page,request?)` | Next page or null; only pages issued by this client, same service path/origin |
| `searchPages(type,query?,{signal,maxPages}?)` | Demand-driven iterator, default 10 pages, maximum 1000; cycles and bounds fail before an extra request |
| `history(type,id?,query?,request?)` | Complete history Bundle, preserving deleted-resource response entries |
| `close()` | Abort pending work and prevent new HTTP requests |

`FhirResponse<T>` contains `data:T`, `raw:T` (the **same complete parsed object**), exact original UTF8 `rawText`, HTTP status, ETag and Last-Modified. Parsed JSON numbers follow JavaScript number precision; `rawText` preserves decimal lexemes and other exact JSON text. No field stripping, unit conversion, time normalization or interpretation is applied. Keep raw data and error objects out of automatic diagnostic logs: resources, queries and OperationOutcome diagnostics can contain clinical content.

All 146 R4 resources and 680 schema definitions are generated from the pinned official schema with full field JSDoc, primitive-extension fields, components and native nested shapes. This includes Observation/SampledData, Device/DeviceMetric/DeviceUseStatement, DiagnosticReport, Patient, Encounter, ServiceRequest, Specimen, DocumentReference/Binary, ImagingStudy, Medication resources, Consent, Provenance and AuditEvent. **146 typed resource names is not146 APIs offered by Epic or any given site.** Actual resource interactions/searches depend on its CapabilityStatement, OAuth grants and site configuration. [Generated type provenance and limitations](../../../docs/clinical/FHIR-R4-NOTICE.md).

Examples preserve clinical distinctions: Observation values can be Quantity, string/code, boolean, range, ratio, timing or SampledData; components can carry blood-pressure panels; DiagnosticReport can link observations and reports. A SampledData field is not automatically live PPG/EEG or evidence of an acquisition clock. Resource `effective[x]`, `issued`, `meta.lastUpdated`, UCUM/coding strings, data-absent reasons, quality/interpretation, device/provenance links and extensions remain native. The client never follows references, renders XHTML, downloads attachments, decodes Binary payloads or dereferences external images automatically.

## Common patient-bound handles

`fhirDevice(client,{patientId,metrics})` adds only the mapped observation getters and `getProfile()` for the selected Patient. The concrete native client remains on `.api`, including generic resource methods and all their type hints. No `.specific` alias is added. Setup checks server R4 capabilities; readiness does not establish every resource/scope permission or constitute clinical conformance. The host owns the client and tokens; disconnecting one patient handle does not close a shared client's credentials. Explicitly call `client.close()` when the host is done.

Observation requests support native repeated `date`/`status` search values and a bounded count (1–1000). The patient filter is pinned; the query mapping cannot substitute `patient`, `subject`, `_id`, `_include` or `_revinclude`. Returned observation subjects must resolve to that exact Patient in this service, including supported versioned references. Identifier-only, contained, missing, foreign or other-patient subjects fail rather than being guessed. Unexpected included non-Observation resources also fail at the common boundary. Use the native client explicitly when you need broader resource/compartment relationships and their own host authorization.

Common getters make one page request; they do not secretly fetch an entire chart, run a polling job or concatenate pages. `result.raw` retains the response/Bundle/next-link, and native pagination is explicit. Returned observations are unedited resources, not numeric values in an invented universal schema. Hosts can schedule bounded targeted reads through their own existing server/polling workflow. No claim of data freshness or exact incremental-change cursor is made by this first read-oriented adapter.

## HTTP, limits and execution

HTTPS is required, with explicit HTTP loopback support for local development. Base URLs reject credentials, fragments and query strings. Resource IDs cannot escape the service path. Next-links may carry opaque search tokens at the exact service root, with or without a trailing slash, or under its path on the same origin. Redirects, cookies, referrers and caching are disabled; no 401 retry, cross-tenant fallback or anonymous retry follows a rejected token provider. The host's `getAccessToken(signal)` handles its account/refresh policy; [SMART](../../../docs/clinical/SMART.md) supplies compatible auth and demand-only token caching.

The default HTTP deadline is 15s (100 ms–120s), covering a stalled token provider/fetch/body. Default JSON response budget is 1 MiB, configurable 1 KiB–8 MiB. `maxConcurrentRequests` defaults to 4 (maximum 32), failing before another token callback/request when full; there is no hidden queue. JSON parsing also caps100000 nodes/depth 64. Responses are expected JSON/FHIR JSON; XML, NDJSON/bulk and raw Binary bodies are separate routes. Early type/size/protocol failures cancel response bodies, including late responses from a host fetcher that ignored cancellation. Error messages contain only a stable code/status; typed native OperationOutcome is available on `FhirError.outcome` without copying its diagnostics into the message. These transport/envelope checks are not full FHIR/profile/terminology validation.

Factories/imports are inert, and all requests are demand-driven with no idle timer. Async HTTP can run in an existing host/server worker; no worker is silently started. Pure JSON parsing runs in the invoking execution context, so place large chart reads in your host worker where needed. Generated types do not become runtime validator payloads. Browser CORS and site permissions remain the service's configuration; a backend gateway can keep OAuth/private keys on the server.

See [SMART.md](../../../docs/clinical/SMART.md), [Epic's standards boundary](../../../docs/clinical/EPIC.md), [clinical tooling inventory](../../../docs/clinical/CLINICAL.md), [coverage/source inventory](../../../evidence/coverage/fhir-coverage.json), [synthetic HTTP/common tests](../../../tests/fhir.test.mjs) and [strict consumer checks](../../../tests/consumer-clinical.ts). No hospital account, public sandbox patient, real patient record or live EHR was accessed for these tests. [Bulk Data jobs and NDJSON](../../../docs/clinical/BULK-DATA.md) now have a separate bounded module. Writes/transactions, subscriptions, terminology validation, OIDC identity verification and vendor proprietary workflows remain explicit subsequent work.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Clinical server query · Core · fhirDevice

`health-codec/clinical/fhir` · [Type declarations](../../../dist/clinical/fhir.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `fhirDevice(client, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.api` | Driver members · `capabilities`, `read`, `vread`, `search`, `next`, `searchPages`, `history`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  client: Parameters<typeof fhirDevice>[0];
  options: Parameters<typeof fhirDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ client, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof fhirDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
~~~

[Back to Clinical and laboratory](../README.md#clinical-and-laboratory) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

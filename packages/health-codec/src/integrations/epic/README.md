# Epic standards-facing FHIR R4 route

<!-- generated overview -->

[All drivers](../README.md) / [Clinical and laboratory](../README.md#clinical-and-laboratory) · [Detailed guide](../../../docs/clinical/EPIC.md) · [API reference and types](#api-reference-and-types)

**Retrieve a report from an Epic site or request an approved group export.** Use the site’s FHIR address, an authorized app and a test record or group ID.

**External resources** · [Epic Bulk Data](https://fhir.epic.com/Documentation?docId=fhir_bulk_data&section=Using_the_Bulk_Data_APIs) · [FHIR R4](https://hl7.org/fhir/R4/)

<details>
<summary>Supported formats and testing limits</summary>

Site-authorized FHIR/SMART and explicit Group Bulk Data

Standards clients and synthetic site workflow. Epic tenant, scopes, resource and live-site acceptance required.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

**Read one report**
1. Get the site’s FHIR address, a function that returns the signed-in user’s authorized token and a test report ID. Pass them as `approvedSiteFhirUrl`, `getAccessToken` and `selectedReportId`.
2. Open the [code example](../../../docs/clinical/EPIC.md) and supply those inputs.
3. Check the result. The variable `report` holds the response to the DiagnosticReport request.

## Setup

### Open the protocol session

Use the canonical FHIR client/fhirDevice with explicit patient/code mapping; Epic registration and site scopes remain host-owned.

[Requirements and supported operations](../../../docs/clinical/EPIC.md)

Entry points · `health-codec/clinical/epic`

<!-- end overview -->

[integration.json](integration.json) lists the explicit clinical route, sources and public imports. [Detailed guide](../../../docs/clinical/EPIC.md), [clinical tooling scan](../../../docs/clinical/CLINICAL.md) and [type/source audit](../../../evidence/coverage/fhir-coverage.json) distinguish implemented standards code from site/vendor/device validation and future protocols.

No hospital, patient account or public sandbox was connected. Native resource data remains unedited; no proprietary Epic implementation or universal clinical/medical device compatibility is asserted.

<!-- generated driver guide -->

## Epic standards-facing integration

![Representative clinical record glyph](../../../assets/icons/epic.svg)

`health-codec/clinical/epic` exposes `createEpicFhirClient(options)` and the common `fhirDevice` workflow. The factory deliberately delegates to the canonical independent [FHIR R4 client](../../../docs/clinical/FHIR.md), rather than creating a second HTTP/type implementation. Supply the actual authorized organization's service base and host token provider. The optional [SMART client](../../../docs/clinical/SMART.md) handles standards-based app launch/refresh/backend assertions where that site's registration/configuration permits them.

```js
import { createEpicFhirClient, fhirDevice } from 'health-codec/clinical/epic';

const client = createEpicFhirClient({
  baseUrl: approvedSiteFhirUrl,
  getAccessToken,
});
const report = await client.read('DiagnosticReport', selectedReportId);
// Or register fhirDevice(client,{patientId,metrics}) in the common coordinator.
```

This is implemented **standards-client reuse with an Epic-facing entry point**, not a claim that every Epic organization/resource/search is supported, an Epic proprietary API, a live sandbox acceptance result or a purchased/registered application. Site configuration, granted scopes, application registration and API/resource support remain external. No endpoint guess, patient discovery, account sign-in, hospital connection or chart write was performed during development. Schema types cover all 146 R4 resources; that count must not be presented as146 available Epic APIs.

Read/search/version/history retain native resource fields, full Bundles, included resources/outcomes, extensions, report links, device/capture context and exact JSON text. A tenant's CapabilityStatement and actual permitted request determine availability. The common patient-bound observation getters require explicit codes and validate patient references; they do not transform clinical records into presumed live sensor streams or resolve MRNs automatically. [.api and limits](../../../docs/clinical/FHIR.md).

The [official Epic Bulk Data tutorial](https://fhir.epic.com/Documentation?docId=fhir_bulk_data&section=Using_the_Bulk_Data_APIs) describes an additional Group Export workflow with organization/client/group permissions and version-specific limitations. The separate [Bulk Data client](../../../docs/clinical/BULK-DATA.md) now implements the explicit Group kickoff/status/download/cleanup workflow without assuming `_since` or system-wide export. The tutorial currently distinguishes its Group-only route from the generic Bulk standard, which is enforced and synthetically tested by that profile; actual organization acceptance remains pending. CDS Hooks, FHIRcast, HL7 v2 interfaces, proprietary workflows, writes and site-specific identity/access setup also remain separate work.

Public references: [open.epic interoperability technology](https://open.epic.com/Interface/FHIR), [Care Everywhere supported standards](https://open.epic.com/Home/CareEverywhereSupportedStandards), and the Bulk tutorial above. Some detailed OAuth pages were inaccessible or returned “document not found” during this audit; no undocumented vendor behavior or proprietary specifications were copied into the implementation. Native auth uses the separately linked SMART standards pending actual approved Epic configuration. See the [clinical tooling inventory](../../../docs/clinical/CLINICAL.md), [coverage audit](../../../evidence/coverage/fhir-coverage.json), and [synthetic tests](../../../tests/fhir.test.mjs).

## Cleanup

Finish or cancel pending reads. Release any session, listener or transport your app opened. A standalone message parser has no connection to close.

<!-- generated API reference -->

## API reference and types

`health-codec/clinical/epic` · [Type declarations](../../../dist/clinical/epic.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `createEpicFhirClient` | Site URL and token callback | Use read with a resource type and ID. Access depends on the site. |
| `fhirDevice` | Client, patient ID and measurement settings | Register the driver to use the shared device API. |

Paste this block into a TypeScript file. Hover over a name ending in `Args` to see the arguments in order. The next line names the result.

~~~ts
import type {
  createEpicFhirClient,
  fhirDevice,
} from 'health-codec/clinical/epic';

type ClientArgs = Parameters<typeof createEpicFhirClient>;
type Client = Awaited<ReturnType<typeof createEpicFhirClient>>;

type DriverArgs = Parameters<typeof fhirDevice>;
type Driver = Awaited<ReturnType<typeof fhirDevice>>;

type ResourceReply = Awaited<ReturnType<Client['read']>>;
~~~

[Back to Clinical and laboratory](../README.md#clinical-and-laboratory) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

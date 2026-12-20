# Epic standards-facing FHIR R4 route

<!-- generated overview -->

[Driver directory](../README.md#clinical-and-laboratory) · [Guide](../../../EPIC.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Site-authorized FHIR/SMART and explicit Group Bulk Data**

Standards clients and synthetic site workflow. Epic tenant, scopes, resource and live-site acceptance required.

Entry points · `health-codec/clinical/epic`

<!-- end overview -->

[integration.json](integration.json) lists the explicit clinical route, sources and public imports. [Detailed guide](../../../EPIC.md), [clinical tooling scan](../../../CLINICAL.md) and [type/source audit](../../../fhir-coverage.json) distinguish implemented standards code from site/vendor/device validation and future protocols.

No hospital, patient account or public sandbox was connected. Native resource data remains unedited; no proprietary Epic implementation or universal clinical/medical device compatibility is asserted.

<!-- generated driver guide -->

## Epic standards-facing integration

![Representative clinical record glyph](../../../assets/icons/epic.svg)

`health-codec/clinical/epic` exposes `createEpicFhirClient(options)` and the common `fhirDevice` workflow. The factory deliberately delegates to the canonical independent [FHIR R4 client](../../../FHIR.md), rather than creating a second HTTP/type implementation. Supply the actual authorized organization's service base and host token provider. The optional [SMART client](../../../SMART.md) handles standards-based app launch/refresh/backend assertions where that site's registration/configuration permits them.

```js
import {
  createEpicFhirClient,
  fhirDevice,
} from 'health-codec/clinical/epic';

const client = createEpicFhirClient({
  baseUrl: approvedSiteFhirUrl,
  getAccessToken,
});
const report = await client.read('DiagnosticReport', selectedReportId);
// Or register fhirDevice(client,{patientId,metrics}) in the common coordinator.
```

This is implemented **standards-client reuse with an Epic-facing entry point**, not a claim that every Epic organization/resource/search is supported, an Epic proprietary API, a live sandbox acceptance result or a purchased/registered application. Site configuration, granted scopes, application registration and API/resource support remain external. No endpoint guess, patient discovery, account sign-in, hospital connection or chart write was performed during development. Schema types cover all146 R4 resources; that count must not be presented as146 available Epic APIs.

Read/search/version/history retain native resource fields, full Bundles, included resources/outcomes, extensions, report links, device/capture context and exact JSON text. A tenant's CapabilityStatement and actual permitted request determine availability. The common patient-bound observation getters require explicit codes and validate patient references; they do not transform clinical records into presumed live sensor streams or resolve MRNs automatically. [.api and limits](../../../FHIR.md).

The [official Epic Bulk Data tutorial](https://fhir.epic.com/Documentation?docId=fhir_bulk_data&section=Using_the_Bulk_Data_APIs) describes an additional Group Export workflow with organization/client/group permissions and version-specific limitations. The separate [Bulk Data client](../../../BULK-DATA.md) now implements the explicit Group kickoff/status/download/cleanup workflow without assuming `_since` or system-wide export. The tutorial currently distinguishes its Group-only route from the generic Bulk standard, which is enforced and synthetically tested by that profile; actual organization acceptance remains pending. CDS Hooks, FHIRcast, HL7 v2 interfaces, proprietary workflows, writes and site-specific identity/access setup also remain separate work.

Public references: [open.epic interoperability technology](https://open.epic.com/Interface/FHIR), [Care Everywhere supported standards](https://open.epic.com/Home/CareEverywhereSupportedStandards), and the Bulk tutorial above. Some detailed OAuth pages were inaccessible or returned “document not found” during this audit; no undocumented vendor behavior or proprietary specifications were copied into the implementation. Native auth uses the separately linked SMART standards pending actual approved Epic configuration. See the [clinical tooling inventory](../../../CLINICAL.md), [coverage audit](../../../fhir-coverage.json), and [synthetic tests](../../../tests/fhir.test.mjs).

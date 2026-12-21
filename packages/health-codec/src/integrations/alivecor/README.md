# AliveCor / Kardia access inventory

<!-- generated overview -->

[All drivers](../README.md) / [Home health and sleep](../README.md#home-health-and-sleep) · [Detailed guide](../../../docs/home-health/ALIVECOR.md)

**Check access options for Kardia ECG recordings.** The direct account and SDK readers need approved access and a documented recording format.

**External resources** · [AliveCor integration](https://alivecor.com/data-integration)

<details>
<summary>Supported formats and testing limits</summary>

Kardia cloud, SDK and recording access inventory

Approval and exact data/auth/SDK contracts required. Adapter deferred.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

This page covers access requirements. There is no device connection to run yet.

## Access requirements

Obtain the selected cloud/SDK/recording contract before implementing a device handle.

[Requirements and supported operations](../../../docs/home-health/ALIVECOR.md)

<!-- end overview -->

Integration ID: `alivecor`. [Access audit](../../../docs/home-health/ALIVECOR.md). [Route inventory](integration.json). [Coverage](../../../evidence/coverage/alivecor-coverage.json).

Cloud/SDK/EHR routes require their actual authorized contracts. Consumer PDF export is a document workflow,not a raw ECG decoder. No acquisition factory,guessed API,radio codec,SDK dependency or vendor binary is shipped. Existing generic EDF/clinical readers do not imply AliveCor-specific support. This folder deliberately owns documentation of the gate instead of an executable placeholder.

<!-- generated driver guide -->

## AliveCor / Kardia access audit

Status: **access-gated; no proprietary acquisition adapter implemented**. [Coverage](../../../evidence/coverage/alivecor-coverage.json). [Owned route inventory](integration.json). Reviewed2026-10-28.

AliveCor documents three distinct integration paths: a mobile recording SDK, the KardiaPro cloud API and EHR integration. Its public pages describe capabilities rather than the callable contracts needed for a reliable adapter. The raw-data support article directs developers to API/SDK access through the vendor. No endpoint, radio framing, credential flow, sample layout or webhook signature is inferred from marketing text.

| Route | Established capability | Required before implementation |
| --- | --- | --- |
| Kardia mobile SDK | Android/iOS integration with selected ECG recording hardware; native files/results | SDK headers/types, version, model/platform matrix, events/data schema, permission/start/stop/lifecycle contract and permitted distribution |
| KardiaPro cloud API | Patient records and administration, PDF/raw time series, notification callbacks, API-key access | Actual base URLs, auth/tenant/patient ownership rules, request/response schemas, pagination/rate limits and webhook verification/retry contract |
| EHR integration | Vendor integration with clinical record systems | Site-authorized interface specification and patient matching/consent contract; existing generic clinical transports do not establish AliveCor conformance |
| Consumer PDF sharing | User can export a report from Kardia | Store/share the original report through the host's document workflow; PDF curves are not raw voltage samples |
| Proprietary ATC/native files | A raw format may be offered through authorized workflows | Exact format revision and native calibration, lead/filter/clock metadata; no parser or conversion URL guessing |

No API key or subscription alone supplies these missing contracts. Keep credentials out of the package/chat; when documentation becomes available, the host should select the route and user explicitly. Acquisition should use the familiar `setup/start`, `getEcg`, `.api`, bounded read/stop and raw/native output conventions already used elsewhere. These names describe the intended adapter contract, not exported AliveCor methods today.

The eventual ECG output must distinguish acquired and derived leads, raw and vendor-enhanced signals, per-lead sample rates and units, missing samples, device/recording identity, local versus UTC clocks and the original unedited response. Vendor classifications remain source-coded results; do not manufacture them or treat them as independent measurements. Never assume that every Kardia model uses the same radio or supports the same lead set.

If an authorized external tool supplies a standards-compliant EDF recording, the existing `health-codec/files/edf` and `health-codec/files/edf-device` readers can preserve its native header, counts, calibration and annotations. That is generic file support, not a claim that Kardia exports that format directly or that all lead/filter metadata survives conversion. Retain the source report and conversion provenance. No report rendering/OCR, clinical inference, undocumented account automation, SDK/native dependency or vendor binary is added by this audit.

## Sources

- [AliveCor data integration](https://alivecor.com/data-integration):vendor SDK/API/EHR offerings and contact workflow.
- [Kardia API brief](https://clinicians.alivecor.com/partnerships/AliveCor%20API%20Brief.pdf):high-level capabilities, not a protocol specification.
- [Raw ECG access support](https://alivecor.zendesk.com/hc/en-us/articles/231584088-Can-I-obtain-the-raw-ECG-data):vendor directs raw-data access to its API/SDK offerings.
- [PDF export support](https://alivecor.zendesk.com/hc/en-us/articles/115015772507-How-do-I-view-print-or-share-my-EKG-as-a-PDF):user-initiated report sharing.

Audit complete; implementation remains gated. Priority 2 is **partial-gated** (three selected vendor baselines implemented, two partial, AliveCor gated). Continue priority 3 local PAP readers; physical/account acceptance remains priority 1, last. No vendor was contacted and no account/report was accessed.

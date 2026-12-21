# Mindray bedside interface audit

<!-- generated overview -->

[All drivers](../README.md) / [Clinical and laboratory](../README.md#clinical-and-laboratory) · [Detailed guide](../../../docs/clinical/MINDRAY.md)

**Check the connection options for a Mindray bedside system.** The general bedside reader needs approved model and site documentation. A-Series machines have a separate page.

**External resources** · [Mindray documentation](https://www.mindray.com/content/dam/xpace/en_gb/resources/downloads/education/education-nseries/operators-manual/BeneVision-N-Series-Operators-Manual.pdf)

<details>
<summary>Supported formats and testing limits</summary>

General bedside/CMS/eGateway/BeneLink access inventory

Approved model/release/transport/semantic/export contract required. General Mindray adapter deferred.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

This page covers access requirements. There is no device connection to run yet.

## Access requirements

Source audit plus shared exact HL7 ISO-8859-1 support. Matching deployed vendor/site schemas and native contracts remain required; no Mindray-specific device factory or waveform compatibility is implied.

[Requirements and supported operations](../../../docs/clinical/MINDRAY.md)

<!-- end overview -->

Integration ID: `mindray`. [Source boundaries,charset support and setup requirements](../../../docs/clinical/MINDRAY.md).
[Machine-readable routes](integration.json) track direct/gateway HL7,native
monitor protocols,CMS file exports and BeneLink ingress separately.

Source audit1/3 complete;vendor-specific implementation remains access-gated.
The shared HL7/PCD codecs and optional Node link support explicit ISO-8859-1,
but there is no bedside Mindray profile import or common device factory.

Match the deployed model/software/profile and complete schema before decoding
sensor outputs. [Anesthesia serial framing](../../../docs/clinical/MINDRAY-A-SERIES.md) is a
separate selected foundation,not bedside-profile implementation. No SDK,binary,
manufacturer manual,patient recording or optional backend is bundled here.

<!-- generated driver guide -->

## Mindray bedside interfaces and explicit single-byte HL7

Priority 9 → bedside monitors → Mindray: **source/interface audit 1/3 complete**.
The shared HL7 transport now supports exact, explicit ISO-8859-1. A complete
Mindray-specific device profile is not implemented: deployed message schemas,
waveform formats and native protocols remain access-gated. The bedside group is
reviewed with those gaps retained; the actionable queue proceeds to ventilator
and anesthesia observation interfaces.

## Model/interface boundaries

| Route | Available evidence | Required before a vendor-specific implementation |
| --- | --- | --- |
| Direct bedside HL7 | The public BeneVision N-series operator manual describes separate data/waveform and alarm output configuration | Matching deployed monitor/software interface specification, message/version/charset, code/unit/status, waveform, ACK and identity contracts |
| eGateway/DMS/CMS HL7 | Monitor and central-system integration is a distinct deployment route | Exact gateway release/options and configured site profile, data availability, transport/security and association/ACK rules |
| Native monitor/CMS protocols | Native discovery/monitoring settings do not specify their wire payloads | Approved version-specific native protocol, authentication/encryption, session/lifecycle and numeric/wave/alarm/clock layouts |
| CMS waveform/XML exports | Public CMS manuals describe XML export; their view-dependent sample representations differ | Full schema/packing/encoding/timestamp contract and authorized export fixtures for the exact software/view |
| BeneLink device integration | External devices feed data into the Mindray monitoring/gateway workflow | Actual supported upstream device/protocol and approved host-facing export; an ingress module is not a generic PC serial/Bluetooth API |

The [BeneVision N-series manual, revision 12.0, June 2019](https://www.mindray.com/content/dam/xpace/en_gb/resources/downloads/education/education-nseries/operators-manual/BeneVision-N-Series-Operators-Manual.pdf)
covers N22/N19/N17/N15/N12/N12C. Its sections 39.17.9–10 show separately enabled
data/waveform and alarm destinations. ADT configuration is another interface;
its port must not be mistaken for the observation receiver. The retrieved manual
supports this interface inventory, not a full observation-schema implementation
or compatibility with every later release.

The [US CMS guide](https://www.mindray.com/content/dam/xpace/en_us/service-and-support/training-and-education/resource--library/technical--documents/operators-manuals-1/H-046-007960-00-BeneVision-CMS-Ops-ManualFDA-4.0.pdf)
and [UK CMS guide](https://www.mindray.com/content/dam/xpace/en_gb/resources/downloads/education/education-cms/BeneVision%20CMS%20Operators%20Manual.pdf)
describe different ECG export characteristics. The former lists 80/256 Hz and
8-bit data; the latter distinguishes minimum rates and 8/16-bit representations
by export view. These are edition-specific facts, not universal decoder defaults.
An XML container alone does not establish sample packing, scale, clock or schema.

[BeneLink's manufacturer overview](https://www.mindray.com/content/xpace/en_us/products/patient-monitoring/interoperability-and-cybersecurity/benelink.html)
describes integration of external devices into bedside monitoring and onward
gateway/DMS workflows. That direction must remain separate from an application
reading monitor observations. No network discovery, device configuration or
clinical data transfer was performed during this audit.

## Source disposition

Four manufacturer PDFs were retrieved to the local development reference cache
and hashed: the N-series guide, both CMS guides, and the A-Series communication
guide. Only the relevant indexed/operator-interface sections were reviewed here;
the complete PDFs are not described as fully read or redistributed.

A third-party copy of the earlier Patient Data Share guide identifies revision
10.0, July 2013. It is retained as a historical protocol candidate, not an approved
contract for a current bedside model. PDS numerical/query messages, waveform
extensions, current direct HL7 output, CMS XML and anesthesia export must not be
treated as interchangeable formats.

Exact URLs, hashes, review scope and remaining requirements are recorded in
[mindray-source-audit.json](../../../evidence/audits/mindray-source-audit.json). No manufacturer manual,
SDK, binary, recording, patient data or credential is packaged. The integration
folder is an audit inventory with no Mindray-specific public device factory.

## Shared HL7 improvement implemented now

`Hl7Encoding` has one canonical additional host option: **`'iso-8859-1'`**.
Native MSH-18 declarations remain unchanged. With that explicit option the parser
accepts an empty declaration, `8859/1`, or `ISO8859_1`; conflicting declarations
fail. Default ASCII and explicit UTF-8 keep their existing strict behavior. There
is no automatic detection, retry or fallback to another character set.

```js
import { parseHl7V2, hl7Field } from 'health-codec/clinical/hl7-v2';

const native = parseHl7V2(authorizedMessageBytes, {
  encoding: 'iso-8859-1',
});
const exactValue = hl7Field(native, {
  segment: 'OBX',
  occurrence: 0,
  field: 5,
});
```

The decoder follows the Unicode Consortium's
[ISO-8859-1 mapping](https://www.unicode.org/Public/MAPPINGS/ISO8859/8859-1.TXT).
Bytes 0x80–0x9F remain their corresponding C1 code points; they are not replaced
with Windows-1252 punctuation. Message-size limits apply before text allocation,
and decoding uses bounded chunks rather than one large spread operation. Raw
bytes, source charset spelling, lexical values, escapes and timestamps remain.
Existing ER7 structure/control-character validation is unchanged.

The existing IHE PCD configuration and separate Node HL7 link accept the same
option. An already authorized compatible TLS/MLLP socket can be adopted:

```js
import { adoptHl7V2Socket } from 'health-codec-node/hl7-v2';

const feed = adoptHl7V2Socket(authorizedConnectedSocket, {
  security: 'tls',
  parse: { encoding: 'iso-8859-1' },
});
for await (const { message } of feed.messages) await consumeNative(message);
```

The host establishes connection direction, endpoint, authentication, TLS trust,
consent and message profile. No Mindray hostname, port or identity is guessed.
Generic field access does not identify a heart-rate/EEG/PPG channel or validate
a particular vendor waveform encoding. Existing native `.api` and common IHE
PCD mappings remain available for an actually matching profile.

Supported general ACK generation retains the initiating encoding, including
single-byte routing identifiers and ERR text. Characters outside the selected
encoding reject rather than being truncated or replaced. ACK version support
remains **2.5.1/2.6**; this change does not add a earlier PDS 2.3.1 ACK implementation.
Replies still require the host's explicit acceptance decision and explicit send.
Parsing and local socket writes do not establish application/durable acceptance.

## Implementation and threading plan

Once a matching route contract is available, put its independent typed native
reader/profile in this owned folder. Preserve native responses, quality/missing
values, unit/code systems and clocks alongside selected common getters. Pin
application owner, authorized source and clinical patient identity separately.

Reuse the existing worker-compatible bounded HL7/MLLP/PCD pieces where the actual
profile matches. Keep native/serial/file backends separate and lazy. One owned
cursor, awaited callbacks, bounded chunks and explicit cleanup prevent another
unbounded queue or background drain. Host server hooks can authorize/persist
readings, while physical resource keys enforce ownership across users/workers.

The remaining vendor implementation must document all available sensor/log
families, specific startup, decoding, ACK/stop behavior and loss/replay semantics
before completing its final resource audit. Physical/site acceptance remains
priority 1, last.

## Separate A-Series anesthesia profile

The manufacturer-hosted
[A-Series communication guide for SW V03.01.00 and later](https://www.mindray.com/content/dam/xpace/en_us/service-and-support/training-and-education/resource--library/technical--documents/operators-manuals-2/A-Series-Com-Protocol-Interface-Guide-%28SW-V03.01.00-and-above%29.pdf)
was retrievable directly despite a web-reader error. The
[pinned A-Series software baseline](../../../docs/clinical/MINDRAY-A-SERIES.md) is now 3/3 complete under
separate imports. The guide body is pinned to 03.03.00; the broader download
filename does not establish other firmware compatibility. Typed Ethernet R01/R40,
source-owned opaque serial events and common/native device access remain separate
from the access-gated bedside-monitor profiles above. Physical/site acceptance
is deferred to priority 1, last.

Validation: 12 new core checks plus one real TCP/MLLP check; 137 focused checks
pass including shared HL7/PCD regressions and mutual TLS. Public core/Node type
hints, browser module-worker and isolated offline package proofs cover the new
encoding without adding an optional backend. All examples and signals are
synthetic; no physical Mindray device/site has been validated.

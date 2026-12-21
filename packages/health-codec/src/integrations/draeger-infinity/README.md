# Dräger Infinity bedside interface audit

<!-- generated overview -->

[All drivers](../README.md) / [Clinical and laboratory](../README.md#clinical-and-laboratory) · [Detailed guide](../../../docs/clinical/DRAEGER.md)

**Check which Infinity interface your site would need.** Obtain the exact interface and release documentation from the site and vendor. Direct access is still pending.

**External resources** · [Dräger product information](https://www.draeger.com/en-us_us/Products/Infinity-Gateway-Suite)

<details>
<summary>Supported formats and testing limits</summary>

Infinity serial/network/Gateway/WinAccess/FileAccess/SDC inventory

Exact approved interface, release and site contracts required. Dräger adapter deferred.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

This page covers access requirements. There is no device connection to run yet.

## Access requirements

Source/interface audit only. Matching approved vendor/site specifications and any licensed SDK/runtime are required; no Dräger device factory or native protocol implementation is implied.

[Requirements and supported operations](../../../docs/clinical/DRAEGER.md)

<!-- end overview -->

Integration ID: `draeger-infinity`. [Source audit and setup requirements](../../../docs/clinical/DRAEGER.md).
[Machine-readable protocol routes](integration.json) distinguish serial export,
native Infinity LAN, Gateway HL7/WinAccess/FileAccess and SDC-connected data.

This is an access-gated inventory. There is no Dräger-specific public import or
working common device factory. Existing generic HL7/SDC tools do not imply vendor
profile compatibility. Full matching contracts, licensed runtime where applicable,
and host endpoint/identity configuration are required before implementation.

MEDIBUS/MEDIBUS.X therapy-device work is separate from patient-monitor export.
No backend, binary, recording, network connection or device write is added here.

<!-- generated driver guide -->

## Dräger bedside interfaces: source audit and access requirements

Priority 9 → bedside monitors → Dräger: **source/interface audit 1/3 complete**.
Vendor-specific implementation and final validation are access-gated. This folder
records the exact routes and prerequisites; it does not add a working Dräger
device handle. Mindray is also reviewed with explicit gaps; the current actionable
queue is ventilator/anesthesia observation sources, with these bedside requirements
retained as follow-ups.

## Distinct interfaces and model boundaries

| Route | Source/model boundary | What is needed before implementation |
| --- | --- | --- |
| Infinity RS-232 Export Protocol | Delta/Delta XL/Kappa, Vista and IACS export interfaces depend on their own monitor/dock/software configuration | Complete matching Export Protocol Reference Booklet, exact model/software, export connector/cable, port settings, available messages and read/stop behavior |
| Native Infinity network | Patient-monitor network data is a separate protocol from serial export and MEDIBUS | Approved native network specification, topology/authorization, version, discovery/association, security and full numeric/wave/alarm/clock layouts |
| Infinity Gateway HL7 | Gateway/site export profile; product material identifies HL7 2.3 and IHE 2.6 options | Full matching HL7 reference guide and actual configured site profile, interface license, transport/encoding/ACK contract, code/unit/status and patient/device association rules |
| Gateway WinAccess | Vendor Windows API and an advertised socket interface have separate binding requirements | Licensed matching SDK/header and runtime or full socket specification; architecture, packing, lifecycle, data/status/clock structures and capacity limits |
| Gateway FileAccess | Advertised ASCII export is a separate data-access option | Full file-format/configuration contract, character encoding, snapshot/update/rotation rules, identity and timestamp semantics; authorized sample export |
| SDC-connected data through a gateway | Presence of SDC data in a gateway does not establish direct access to every Dräger product | Exact device/gateway/software, approved SDC profile and security provisioning, topology, applicable MDIB/wave/alarm capabilities and acceptance data |

The manufacturer describes these gateway offerings on the
[Infinity Gateway product page](https://www.draeger.com/en-us_us/Products/Infinity-Gateway-Suite).
That overview establishes available interface categories, not complete native
layouts. The indexed IACS monitoring IFUs identify an export connector; the
complete referenced PDFs could not be retrieved during this audit. Connector
labels and related-device lists are not proof that every model exposes the same
wire protocol or data.

**MEDIBUS/MEDIBUS.X is tracked separately.** Its command/profile material concerns
therapy-device communication; a monitor accepting data from an attached therapy
device does not make that its patient-data export protocol. Ventilator/anesthesia
observation work belongs to the corresponding clinical targets. No therapy
control, patient-demographic write or monitor-network discovery is implemented
by this audit.

## Source availability

[Dräger's protocol documentation page](https://www.draeger.com/en-us_us/Hospital/Data-Communication-Protocols)
directs developers to licensee technical documentation and its contact route for
new interface developers. No approved technical package, SDK or site contract is
available in this workspace. Previously indexed public PDF links returned 404;
two Gateway guide URLs were also checked directly. A cached search excerpt is
recorded as such, rather than treated as a retrieved specification.

| Document | Review status |
| --- | --- |
| Infinity Gateway HL7 Reference Guide VF9.1, `3728215` | Indexed manufacturer excerpts only; original PDF returned 404 |
| Gateway Protocol Handbook VF9.0, `3703522`, and VF9.1, `3728218` | Indexed manufacturer excerpts only; full native/API/socket structures not obtained |
| Gateway Installation/Setup VF9.0, `3703521` | Indexed overview only; no local SDK or gateway installation |
| IACS Monitoring Applications VG8.0, `3722117`, and VG9.0, `3736518` | Indexed interface/model excerpts; full PDFs unavailable |
| RS-232 MEDIBUS `9028258`; MEDIBUS.X rules `9052607` and profile `9052608` | Separate therapy-device references; not an Infinity export implementation source |

URLs, retrieval outcomes and the implementation disposition are preserved in
[draeger-source-audit.json](../../../evidence/audits/draeger-source-audit.json). No manual, licensed SDK,
recording, credential or patient data is redistributed. No runtime dependency,
public import or simulated vendor adapter is added.

## What can be reused today

The independent [HL7 v2/MLLP/ACK tools](../../../docs/clinical/HL7-V2.md) can parse a complete,
host-authorized ER7 message without a vendor-specific interpretation:

```js
import { parseHl7V2, hl7Field } from 'health-codec/clinical/hl7-v2';

const native = parseHl7V2(messageBytes, { encoding: 'ascii' });
const value = hl7Field(native, { segment: 'OBX', occurrence: 0, field: 5 });
// Native lexeme/presence, raw message, segments, identifiers and clocks remain.
```

The example requires an actual compatible message body and an explicitly agreed
encoding. It does not identify a heart-rate field from an arbitrary OBX, resolve
patient identity, assert validity, convert units or promise waveform export.
For a TCP/MLLP interface use the existing optional
`health-codec-node/hl7-v2` link. Do not assume MLLP, a TCP port, ACK timing, TLS,
charset or retransmission policy from the brand name. The parser is browser/worker
compatible; the Node link is separate and opens only an explicitly selected host
endpoint. Generic SDC and clinical gateways likewise remain separate imports.

## Implementation plan when a route's contract is available

1. Pin the exact interface/device/software contract and the authorized endpoint
   at the host. Capture synthetic/authorized fixtures with source, version and
   expected byte/field layouts. Approval for one interface does not fill another
   interface's missing structures.
2. Add the independent typed decoder or an explicitly injected SDK boundary in
   this owned folder. Document every offered data family, units, quality/special
   values, missing data, source clocks, raw logs and unsupported extensions.
   Preserve original responses alongside selected generic readings.
3. Expose the usual setup/start, mapped getters, streams/callbacks, disconnect
   and exact native `.api`. Select actual available channels/codes; do not infer
   EEG/PPG from waveform names or require unused backends. Keep unavailable
   getters unsupported and source identity host-owned.
4. Audit ownership, cancellation, lost connections, clocks/counters, bounded
   buffers, stop acknowledgments, worker supervision and isolated installation
   before completing the selected baseline. Physical/site acceptance remains
   priority 1, last.

For WinAccess specifically, the indexed manufacturer handbook describes
initialization/termination, 1-byte structure alignment, one thread per connection,
finite gateway client capacity and invalidated connections without asynchronous
loss notification. Those constraints need the matching full header and runtime.
They inform an eventual worker-owned, batched read path with explicit selected
waveforms and bounded polling; no FFI signatures, structure sizes or socket
frames are guessed from function names. Browser apps would use the existing
authenticated host-worker gateway, with the licensed backend loaded only when
that route starts.

Host business logic should bind application owner, permitted bed/device and
clinical patient identity explicitly. Existing request/response server hooks can
authorize reads and persist observations with consent, while physical resource
keys prevent simultaneous ownership across users/workers. Patient identifiers
received from a gateway do not themselves grant application sharing or access.

## Checklist

- [x] Separate bedside export, gateway, SDC and MEDIBUS routes.
- [x] Record available primary sources, failed retrievals and required contracts.
- [x] Document existing generic tools and a modular implementation/threading plan.
- [ ] Independent vendor-specific typed/common implementation: access-gated.
- [ ] Final source/resource/lifecycle validation: waits for that implementation.

The Dräger family remains **partial/access-gated**, not fully implemented.
See the numbered priority queue for the active ventilator/anesthesia source
review and the retained Dräger/Mindray follow-ups.

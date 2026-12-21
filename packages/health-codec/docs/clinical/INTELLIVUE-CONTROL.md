# IntelliVue: association and read-only command wire formats

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

**Selected step 2 is complete; the [final audit](INTELLIVUE-AUDIT.md) completes the selected baseline 3/3.** Association/MDS/poll/
control encoders and native decoders now support [active sessions](INTELLIVUE-ACTIVE.md)
with selected-peer duplex UDP. These pure functions perform no I/O.
Existing [common device handles](INTELLIVUE-COMMON.md) still consume explicitly
authorized, already-associated packet sources.

## Explicit offer,actual accepted options

```ts
import {
  encodeIntellivueAssociationRequest,
  decodeIntellivueAssociation,
  negotiateIntellivueAssociation,
} from 'health-codec/clinical/intellivue';

const offer = {
  profile: 'philips-data-export-2015-08',
  minPollPeriodTicks125us: 8000,
  receiveMtu: 1364,
  transmitMtu: 1364,
  extension: {
    numericPeriod: 'realtime',
    waveforms: true,
    enumerations: true,
  },
} as const;
const requestBytes = encodeIntellivueAssociationRequest(offer);
const response = decodeIntellivueAssociation(authorizedResponseBytes, {
  profile: offer.profile,
});
const accepted = negotiateIntellivueAssociation(offer, response);
```

`authorizedResponseBytes` belongs to the host's selected monitor transport;
`requestBytes` is only prepared, not sent. Peer identity and the association dialog
are not established by a parser. The request uses the documented fixed ACSE
building blocks with presentation context2. It offers protocol/nomenclature
version 1, client system type, cold startup, poll revision0, dynamic object support,
explicit minimum poll period and LAN MTUs300–1364command bytes. No priority-list
Set capability is requested. Omit `extension` for the base poll profile, or choose
exactly one numeric source: `realtime`, `12s`, `60s` or `300s`, with optional
waveform, enumeration and dynamic-modality flags.

The association decoder distinguishes accepted/refused/release-request/
release-response/abort/unknown messages. It checks the complete session LI,
either documented response user-data marker, the ASN length, native user-info
fields, nested AVA counts/lengths and the 16zero-byte trailer. Both length encodings
have finite bounds; indefinite/nonminimal user lengths reject. Unknown presentation
bytes remain raw; this is not a general-purpose ACSE implementation or a check of
every presentation-layer field. The transport/session implementation must ensure
that a response belongs to its outstanding offer and selected peer.

Accepted user info preserves versions, functional units, system/startup flags,
option/profile AVAs, poll revision/native 125us period, receive/transmit MTUs,
bandwidth/options and extension AVAs. Unknown AVAs, duplicates and order remain
available. The packet is copied once; all native child byte views share it. Do not
mutate or transfer raw buffers while using their decoded structures.

Negotiation checks supported versions/server role, one poll profile, compatible
period/MTUs and at most one requested extension. Unsupported negotiated versions,
unexpected known grants, duplicate profiles/extensions and reserved extension
attributes reject rather than activating unimplemented behavior. Unknown native
AVAs remain visible without being interpreted as granted capabilities.
The result reports the accepted options:missing extensions are `null`, and a
requested waveform flag can be false. Native startup flags remain in `response`.
Association timeout evidence is derived from the documented poll-period table;
no scheduler, keepalive or clock mapping starts automatically.

## Create confirmation and observation requests

```ts
import {
  decodeIntellivueDataExport,
  decodeIntellivueMdsCreate,
  encodeIntellivueMdsCreateResult,
  encodeIntellivuePollRequest,
} from 'health-codec/clinical/intellivue';

const frame = decodeIntellivueDataExport(createPacket, {
  profile: offer.profile,
  contextId: accepted.contextId,
});
const mds = decodeIntellivueMdsCreate(frame);
const acknowledgment = encodeIntellivueMdsCreateResult(
  mds,
  hostResultTicks125us,
);
const poll = encodeIntellivuePollRequest({
  profile: offer.profile,
  mds,
  kind: 'extended',
  negotiated: accepted,
  invokeId: nextInvokeId,
  pollNumber: nextPollNumber,
  objectType: 'numerics',
  attributeGroup: documentedAttributeGroup,
  activePeriodTicks125us: 80000,
});
```

Packet, clock, counters and attribute-group selection are host values. The encoded
acknowledgment mirrors the Create's invoke/object/event fields and appends no
result data. Its result timestamp is an explicit native 125us tick value; host UTC
milliseconds are not silently substituted or the event time echoed as current
time. The Create decoder requires a canonical confirmed3334 event, matching outer/
inner MDS object33/0/0, and a bounded complete AVA list. Its attributes reuse the
existing68-ID native decoder and original packet allocation. Repeated or split
Create messages remain individual events; future session logic must acknowledge
each confirmed event without claiming an assembled complete configuration.

Single requests support numerics, alerts, patient demographics and MDS. Waves
require the accepted waveform option. Extended requests require a canonical
negotiation result and support numerics, waves or alerts. They retain explicit
object/group/counters, optional native active-period ticks and optional
`maximumObjects` count via0xf228. That count limits response objects; it does not
modify a monitor priority list. Without an active period, an extended request asks
for one extended result. No Set or arbitrary action encoder is supplied.

The negotiation/Create objects must come from this module runtime. After wire
transfer, re-decode original association/Create bytes and negotiate again; do not
fabricate an object or introduce another transport format. The caller owns request
correlation, MTU enforcement for received frames, per-object rate limits, periodic
renewal, linked-result tracking, retransmission policy and dialog state. A successful
byte encode is not confirmation that a monitor received or accepted the command.

`encodeIntellivueAssociationControl('release-request'|'release-response'|'abort')`
prepares the documented fixed control bytes. A release response must be received
before claiming confirmed association release. Encoding an abort or closing a
socket does not prove native acquisition stopped.

## Bounds,checks and next

Default association packet cap1380 bytes, explicit range2–65507; backing allocation
at most 1 MiB, no SharedArrayBuffer. Global nested AVA budget defaults 1024, max 16384.
Parsing has fixed structural depth and one bounded marker scan, with no packet
history. Ambiguous end-fitting user-data markers reject. Options are data-only
snapshots; accessors/unknown controls reject. Errors carry sanitized codec codes,
not patient data or packet contents.

14 new focused checks plus 45existing core/1HTTP regressions cover native formats,
negotiated grants, limits, invalid inputs, owned/shared views and read-only commands.
An independent Python `struct` encoder checks256association requests,
256MDS acknowledgments and 256poll commands:78,992 encoded bytes. The 131-byte fixed
request presentation prefix matches the manufacturer appendix SHA256
`a121d18ded47c53c7dff6745af1287349d39c5877042bda6d4c564f617ec6455`.
Strict input/output consumers, browser module-worker and isolated core-only package
proofs are recorded in [the control audit](../../evidence/audits/intellivue-step2-control-audit.json).
All data are synthetic; no SDK or physical monitor is used.

Primary source:Philips [Data Export Programming Guide453564588011, August 2015](https://www.documents.philips.com/doclib/enc/fetch/2000/4504/577242/577243/577247/582636/582882/X2%2C_MP%2C_MX_%26_FM_Series_Rel._L.0_Data_Export_Interface_Program._Guide_4535_645_88011_%28ENG%29.pdf),
book pages47–60, 67–73,332–337. The manual is not redistributed. This implementation
uses the field definitions and computed lengths; the inconsistent min-period/MTU
labels versus hex in the later worked user-data example are not treated as
authoritative numeric vectors. The existing source audit pins the document hash.

The active route now uses one selected peer/source port, handshake/MDS dialog and
bounded polling/correlation/close. The [final model/resource audit](INTELLIVUE-AUDIT.md) is complete. Existing
common getters and `.api` remain canonical. GE/Dräger/Mindray audits stay queued;
physical/account acceptance remains priority 1, last.

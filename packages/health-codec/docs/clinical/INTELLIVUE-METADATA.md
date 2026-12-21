# IntelliVue step2: native data and linked replies

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

**Native-attribute/linked tracking and [common device handles](INTELLIVUE-COMMON.md)
are implemented. [Active sessions](INTELLIVUE-ACTIVE.md) complete selected step 2;
the [final audit](INTELLIVUE-AUDIT.md) completes the selected baseline 3/3.**
The canonical `health-codec/clinical/intellivue` entry now decodes68documented
attribute IDs. No new import, backend, dependency or compatibility alias is added.
[Evidence](../../evidence/audits/intellivue-step2-data-audit.json).

## Native attributes

```js
import { decodeIntellivueDataExport } from 'health-codec/clinical/intellivue';

const frame = decodeIntellivueDataExport(packet, hostDecodeOptions);
if (frame.kind === 'result' && frame.command.kind === 'get-result') {
  for (const attribute of frame.command.attributes) {
    if (attribute.kind === 'alarm-list')
      await consume(attribute.alarms, frame);
    if (attribute.kind === 'text')
      await consumeText(attribute.value.text, frame);
  }
}
```

Packet, options and consumers are host functions. Poll-result attributes use the
same discriminated types. These calls remain passive:no device opening,
association, acknowledgment, polling, priority-list changes or clinical rules.
Observing a Set result does not grant a Set command.

The original13sensor/time attributes plus birth time/system type and 53additional
metadata IDs now have layouts. `intellivueMetadataDefinitions` is the frozen
name/layout tree for those53IDs, with literal name hints. Unknown enum/flag values
remain numeric; unknown attributes, components and alarm/enum choices retain bytes.

| Family | Native decoded fields |
| --- | --- |
| Patient/technical alarm lists | Ordered entries, source/code, type/state, managed object, info choice/payload; general/string instance/text ID/priority/flags and exact text |
| Global device alert | State, change counter, maximum patient/technical/audible alarm types |
| Patient metadata | Documented ID/name/notes strings, demographic state/type/sex/paced mode, age/height/weight/BSA decimal+unit, birth BCD and formula code |
| Metric/wave metadata | Update/category/access/structure/components/relevance, display resolution, raw mode/state/modality, range, grid, fixed masks and calibration |
| Enumerations | Physio ID/quality; object-ID or decimal-object-value/unit branch; unknown choice bytes |
| Device/system | Manufacturer/model bytes, system ID, localization, catalog version, production/component revisions, supported object classes and pulse references |
| Protocol/network/priorities | Protocol/transport IDs, port/options, MAC/IP/subnet bytes and original priority TextId lists |

Scalar enums/flags use native `unsigned-16`/`unsigned-32`; altitude uses
`signed-16`. No severity/unit labels are invented. Alarm priority is not compared
across groups; change counters are not loss counters. Reported patient/device
metadata does not attest identity or ownership.

Unicode strings expose `{text,bytes,terminalNul}` and retain every UTF16BE code
unit:NULs, BOMs, private-use characters and lone surrogates. No trimming,
normalization, replacement or rendering. `bytes` shares the owned packet. Odd
string lengths, trailing bytes and inconsistent nested lengths reject. Variable
labels preserve bytes and expose `ascii:string|null`; binary system IDs remain
bytes. Errors never contain patient content. Lists use the existing global
element budget and strings are bounded by the enclosing packet.

Calibration/range/fixed-mask metadata is decoded without applying transforms
to waveform samples. Attributes are not cached across context changes. Decimal
words and quality bits remain native; clocks are not aligned or interpolated.
The 2015guide names Middle Name and Encounter ID without numeric IDs in its
reviewed attribute tables; neither ID is guessed. Private/unknown fields stay
opaque. This is not all-firmware or all-attribute support.

## Bounded linked replies

```js
import { createIntellivueTransactionTracker } from 'health-codec/clinical/intellivue';

const tracker = createIntellivueTransactionTracker();

try {
  for await (const bytes of authorizedPacketSource) {
    const result = tracker.push(
      decodeIntellivueDataExport(bytes, hostDecodeOptions),
    );
    if (result.kind === 'complete')
      await consume(result.transaction.frames);
  }
  tracker.finish(); // finite input only:rejects incomplete linked replies
} finally {
  tracker.close();
}
```

The tracker retains full individual packets and returns a completed list. It
does not merge/deduplicate attributes, alarm entries, objects or clocks. Pending
results include the current frame and retained frame/byte counts. There is no
decoder-internal transaction cache, hidden reader or background timer.

Groups are scoped by presentation context and invoke ID. Command/object/action
identity, linked state and increasing native count are checked. A single linked
packet may be LAST/count 1; the terminal normal result must still follow.
FIRST/middle/LAST groups likewise require their normal result. Periodic poll
sequence numbers are retained without added loss/wrap claims.

Orphans, gaps, duplicates, drift and errors during incomplete groups fail closed
and release all retained state; no stale group is silently evicted. Standalones
complete immediately without retention. Completion proves observed group
consistency, not request association, authenticated source or a clinically complete
observation.

| Option | Default | Allowed range |
| --- | --- | --- |
| `maxTransactions` | 4 | 1–64 |
| `maxFramesPerTransaction` | 64 | 2–256, including terminal normal result |
| `maxBufferedBytes` | 1 MiB | 16 bytes–16 MiB across retained frames |
| `maxLifetimeMs` | 15s | 1 ms–300s from the first fragment |

`push(frame,nowMs?)`/`check(nowMs?)` use monotonic `performance.now()` by default.
Explicit times must share one nondecreasing clock. A host can call `check()`
while idle; expiry throws `deadline` and clears state. Without host calls there
is no timer; hard retention caps still apply. `finish()` checks finite capture
completion and closes. `close()` is idempotent and makes no acquisition-stop claim.

Use frames from the canonical decoder in this runtime. After serialized wire
transfer, re-decode raw bytes before tracking. Do not mutate/transfer pending raw
buffers:RO-header mutation, detachment and foreign snapshots reject. Completed
frames belong to the consumer and are outside retention caps. No parallel wire
format is introduced.

## Validation and remaining work

16 new checks plus 16existing focused regressions pass, with strict core/Node hints.
Independent Python stdlib vectors compare128 synthetic packets/384alarm entries,
19,712raw bytes, all scalar fields, code units and opaque branches. The earlier
3,072decimal vectors pass too. Actual Edge module-worker and isolated offline
core-package proofs exercise metadata and linked tracking. No SDK, Java, backend
download, patient capture or physical monitor is used.

Code remains owned by `src/integrations/philips-intellivue/`, split into binary
cursors, native values, attributes/metadata, packet structures and bounded linked
coordination. It runs inside browser/Node workers without an automatic transport.

Common device/getter handles and authenticated worker HTTP composition are now
implemented for host-authorized packet feeds; see [the common guide](INTELLIVUE-COMMON.md).
The active session now composes explicit association, negotiation, MDS Create
confirmation, polling and shutdown. Its exact scope is in the active guide; the
passive decoder itself still performs no I/O. GE, Dräger
and Mindray audits remain queued inside priority 9/bedside monitors.
Physical/account acceptance remains priority 1, last.

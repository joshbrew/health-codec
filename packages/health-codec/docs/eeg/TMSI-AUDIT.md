# TMSi selected SDK baseline audit

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Pick the source you actually have](#pick-the-source-you-actually-have)
- [Declarations and source boundary](#declarations-and-source-boundary)
- [Bounded recordings and resource ownership](#bounded-recordings-and-resource-ownership)
- [Reproducible evidence](#reproducible-evidence)
- [Explicit extensions and acceptance gates](#explicit-extensions-and-acceptance-gates)

</details>
<!-- end guide navigation -->

The selected public Python Interface **5.3.0.0** baseline is complete: **3/3
implementation steps**, covering the source contracts, SAGA/APEX acquisition,
explicit management and card access, and this final audit. This is source and
synthetic pipeline evidence; physical amplifier acceptance remains priority 1,
last. The [coverage ledger](../../evidence/coverage/tmsi-coverage.json) and
[audit report](../../evidence/audits/tmsi-final-audit.json) record the exact scope and remaining gates.

## Pick the source you actually have

| Route | Entry | Data and native access |
| --- | --- | --- |
| Published LSL | `health-codec/local/tmsi`, optional `health-codec-node/tmsi` | Exact observed publisher UID and metadata, complete float32 rows, LSL clocks and isolated inlet tools. See [LSL](TMSI.md). |
| Already converted SampleData | `health-codec/local/tmsi/sdk` | Explicit host provider, owned float64 values and original row/rate metadata. Conversion losses upstream cannot be recovered. See [SampleData](TMSI-SDK.md). |
| Raw SAGA | `health-codec/local/tmsi/saga`, optional `health-codec-node/tmsi/saga` | Original float32 words, scalar impedance, full native metadata and typed common electrical getters. See [acquisition](TMSI-SAGA.md) and [management](TMSI-SAGA-MANAGEMENT.md). |
| Raw APEX | `health-codec/local/tmsi/apex`, optional `health-codec-node/tmsi/apex` | Original float32 words, tagged signed complex impedance, full native metadata and typed common electrical getters. See [acquisition](TMSI-APEX.md) and [management](TMSI-APEX-MANAGEMENT.md). |

Common handles expose only the selected `getEeg`, `getEmg`, `getEcg`, and
`getEog` mappings, with complete raw readings alongside them. The exact native
connection is available at `.api.connection()`. All getters consume one owned
cursor; use the complete raw frame when multiple signals need the same interval.
No physiology, calibration, unit conversion, timezone, or loss estimate is
inferred from a channel name or sample counter.

Live acquisition and idle management have separate explicit workflows:

```ts
import { openTmsiApex } from 'health-codec-node/tmsi/apex';

const device = openTmsiApex(host.apexOptions);

try {
  await device.ready;
  const configuration = await device.getConfiguration();
  const directory = await device.getRecordings(2000);
  consume(configuration, directory);
} finally {
  await device.close();
}
```

The host pins its Python executable, library path and SHA256, exact observed
device identities, transport, and ownership. SAGA uses `openTmsiSaga`. APEX
pairing is a separate `pairTmsiApex` operation, with exact observed recorder and
dongle identities; it does not silently open, rediscover, or retry afterward.
Settings, schedules, clocks, resets, and driver-global events remain concrete
native methods rather than lossy generic substitutions. Writes return the
native acknowledgement; persistence and readback are separate observations.

## Declarations and source boundary

The pinned public source is commit
`a681b36e4ba7eb8c64a78453f740fad654dc1627`. The independent AST/ctypes audits
reconcile seven hashed source files without importing or executing vendor code:

| Model | Packing | Reviewed structures | Effective public bindings | Lazy runtime groups |
| --- | --- | --- | --- | --- |
| SAGA | 2 | 17 | 17 | 11 acquisition/diagnostics; 17 management |
| APEX | 1 | 27 | 38 | 20 acquisition/diagnostics; 21 explicit pairing; 38 management |

These are model-specific counts; shared C names count in each model's own
declaration table. Every structure's size and field offsets are independently
compared with recorded ctypes facts. Runtime handshakes require the exact
selected symbol set and exact structure names/sizes, rejecting same-count
substitutions, duplicates, and unknown entries. This checks declaration
consistency, **not the ABI of an installed vendor binary**. Hash-pinning a
library establishes selected-file integrity, not firmware compatibility.

The APEX audit also reconciles inert `.argtype` declarations into effective
argument types, the power-status allocation/pointer mismatch, one-handle close
arity, and the conflicting documented empty-event statuses. Original unsigned
native errors and global-within-driver-process event IDs remain visible.

## Bounded recordings and resource ownership

Card directories default to 128 records and accept at most **2,000**. The
private child response carries the original packed 66-byte rows in the existing
canonical health wire v1: 132,000 native bytes at the maximum. The Node boundary
validates counts, exact bytes and backing bounds, then returns the same public
typed `{ recordings, capacity, atCapacity }` object array. Fixed name arrays,
unsigned IDs and all signed civil-clock fields remain unchanged. There is one
declaration source per model and one wire format. No alternate public directory
format or pagination is introduced. `atCapacity: true` leaves completeness
unknown; larger directories need a separately specified implementation.

Stored reads retain the fixed 4 MiB native buffer, explicit finite sample budget,
one cursor and at most 16 queued operations. SAGA requires a trusted saved row
layout with `host-declared-recording-layout` provenance: its file API does not
attest historical signal order. APEX derives that order from its native stored
metadata, with `native-file-metadata` provenance. Neither substitutes the current
live configuration. Empty reads and exhausted host budgets are not EOF.

All C calls run on the owning child main thread; one bounded reader mailbox
accepts parent requests. Optional native runtimes load only on explicit use.
There is no added sample ring, background settings poller, or per-metric worker.
The existing worker server isolates HTTP handling and uses an explicit command
allowlist, with runtime paths and device selection held by the trusted host.

Close attempts the matching active transfer/stream stop once, then closes the
owned interface. Failed explicit stops are not retried during cleanup. Stop,
interface close, forced termination and OS process exit have separate receipts.
A child cleanup acknowledgement cannot prove exit. After the bounded grace,
close can return `processExited: false` while forced termination settles; the
module-local model lease releases only on actual OS exit. This is not a
cross-application lock or proof that standalone card acquisition stopped.

## Reproducible evidence

The final pass runs 41 focused core checks, 67 Node/process/worker HTTP checks,
42 Python foreign-call checks, two source ABI audits, and one actual offline
core-plus-Node installation proof. The latter exercises both complete 2,000-row
directories through authenticated worker HTTP without workspace links, optional
dependencies, install scripts, a vendor library, or physical hardware. Strict
core and Node consumers and package/catalog checks accompany those 153 checks.
Earlier browser, real liblsl, acquisition and management package proofs remain
linked in the model reports; they are separate evidence, not reruns of hardware.

Run the final Node checks with `node --test tests/tmsi-final-audit.test.mjs
tests/tmsi-final-audit-http.test.mjs tests/wire-process.test.mjs` from the Node
package. Run its Python checks with `python -B -m unittest discover -s tests -p
'tmsi_*_test.py'`. For the offline proof, set
`HEALTH_CODEC_TMSI_AUDIT_PYTHON` to an existing absolute Python 3.11+ executable,
then run `node scripts/check-tmsi-final-audit.mjs <report-path>`. No runtime is
downloaded. Source audit scripts and narrower regression instructions are in the
linked acquisition and management guides.

## Explicit extensions and acceptance gates

Comment-only repair, calibration, diagnostic logging, firmware, product, and
network prototypes are outside the selected effective public bindings. They
need their exact native header/runtime contracts and separate implementations.
Poly5/export-file readers are separate from raw card transfers; existing XDF
support keeps its declared scope. SAGA's historical layout requirement and
directory completeness limits above remain visible rather than guessed.

The direct C host supports explicitly configured Windows or Linux, little-endian
64-bit, Python 3.11+. This pass used Windows with synthetic ctypes callbacks.
Installed binary ABI, drivers, firmware/models, USB/Bluetooth, pairing and event
persistence, actual storage, calibration, timing, and sustained acquisition are
unaccepted until real-device tests. Those checks remain priority 1, last.

Sources: [pinned public SDK](https://gitlab.com/tmsi/tmsi-python-interface/-/tree/a681b36e4ba7eb8c64a78453f740fad654dc1627),
[SAGA declarations](../../evidence/audits/tmsi-saga-native-audit.json),
[APEX declarations](../../evidence/audits/tmsi-apex-native-audit.json),
[SAGA management](../../evidence/audits/tmsi-saga-management-audit.json), and
[APEX management](../../evidence/audits/tmsi-apex-management-audit.json).

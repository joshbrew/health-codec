# Datex: explicit active observation sessions

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal host setup](#minimal-host-setup)
- [Reviewed startup and shutdown plans](#reviewed-startup-and-shutdown-plans)
- [Port, identity and readiness contracts](#port-identity-and-readiness-contracts)
- [Data, callbacks and native access](#data-callbacks-and-native-access)
- [Deadlines, cancellation and cleanup](#deadlines-cancellation-and-cleanup)
- [Demo server and application backends](#demo-server-and-application-backends)
- [Evidence and remaining work](#evidence-and-remaining-work)

</details>
<!-- end guide navigation -->

Priority 9 → bedside monitors → GE/Datex: the selected earlier software baseline
is **3/3 complete**, including the [final model/resource audit](DATEX-AUDIT.md).
This route uses the independent DRI codecs, the existing common device
factory and one canonical byte-port owner. It adds no runtime dependency.

## Minimal host setup

```js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { datexDevice, openDatexSession } from 'health-codec/clinical/datex';
import { openSerialBytePort } from 'health-codec/local/serial-port';

// Host-reviewed configuration for the exact monitor/interface/software in use.
// Obtain authorizedPort through the host's permission workflow before this call.
const { startup, shutdown, expectedDriLevels, expectedPlugIds } =
  reviewedPlan;
const api = createHealthApi({
  monitor: datexDevice(
    {
      profile: true,
      heartRate: {
        kind: 'numeric',
        class: 'basic',
        group: 'ecg',
        fields: ['hr'],
      },
      ppg: { kind: 'waveform', names: ['PLETH'] },
    },
    {
      connect: (_input, signal) =>
        openDatexSession({
          profile: 'datex-dri-40byte',
          mode: 'active-host-reviewed-requests',
          source,
          startup,
          shutdown,
          expectedDriLevels,
          expectedPlugIds,
          signal,
          openPort: (c) =>
            openSerialBytePort(authorizedPort, {
              ...c.settings,
              signal: c.signal,
              timeoutMs: c.timeoutMs,
              closeTimeoutMs: c.closeTimeoutMs,
            }),
        }),
    },
  ),
});

const monitor = await api.start('monitor', {});
const heartRate = await monitor.getHeartRate();
// Or await consumeHealthStream(monitor.stream('ppg'), reading => use(reading));
await monitor.disconnect();
console.log(monitor.api.lastCloseResult);
```

Use the same `datexDevice` mapping with [openDatexFeed](DATEX-COMMON.md) for an
already transmitting passive feed. A trusted Node host can inject its own duplex
port with the same contract. Neither path installs a serial backend or opens a
chooser. Serial I/O and decoding may run in a worker; no DOM is needed by this
coordinator. The browser proof uses an actual module worker and simulated Web
Serial streams, not physical hardware.

## Reviewed startup and shutdown plans

`DatexStartupCommand` and `DatexShutdownCommand` describe the native request
fields from [DATEX-CONTROL.md](DATEX-CONTROL.md). Both arrays contain 1–8 inert
objects. The library snapshots them before opening a port. Fields retain native
units and widths; unknown options, accessors, sparse arrays and duplicate IDs are
rejected without calling getters.

| Command | Startup | Shutdown |
| --- | --- | --- |
| `kind: 'physiology'` | `driLevel`, `recordType: 1\|2\|3\|4`, positive integer `intervalSeconds: 1..32767`, unsigned `classMask` | Same native fields, `intervalSeconds: 0` |
| `kind: 'waveform'` | `driLevel`, `requestType: 0`, 1–8 unique `waveformIds: 1..254`, one `sampleRatesHz: 1..600` per ID | `driLevel`, `requestType: 1`, 0–8 unique `waveformIds: 0..254` |

Startup writes run in array order. Trend types 2/3 require an **earlier** displayed
type 1 request at the same DRI level. No prerequisite request is inserted. Only
one waveform startup is allowed, and its declared sum must be at most 600
samples/s. This follows the manufacturer
[S/5 Collect guide's aggregate budget](https://documents.cdn.ifixit.com/hjJOlVXkL1qSMdTU.pdf).
The host supplies rates for its actual selected channels/firmware: this check
does not measure rates, establish channel availability or confirm acceptance.

Each startup kind/DRI level must have a shutdown entry of the same kind/level.
This is a structural completeness check, not proof that a particular native
stop body stops only that record type/channel. The host must review the full
stop sequence and scope. Native interval 0 can affect other periodic output on
the endpoint; waveform stop ID conventions also vary by contract. Therefore the
port must be exclusively owned. Extra explicit stops are permitted within the
eight-command bound. There are no retries, timed-waveform policy, hidden
version probes, implicit class masks, discovery writes or arbitrary remote
write commands. Low-level native encoders remain available separately.

## Port, identity and readiness contracts

`openDatexSession(options)` calls `openPort(context)` once. The context contains
an owned `signal`, per-operation `timeoutMs`, native `closeTimeoutMs` and frozen
`settings`: 19200 baud, 8 data bits, even parity, one stop bit, hardware RTS/CTS.
Apply all of these to the already authorized physical endpoint. See the
[model/cabling boundaries](DATEX-CONTROL.md#physical-interface-and-model-boundaries).
The returned `DatexWritePort` requires:

| Member | Contract |
| --- | --- |
| `ready: Promise<void>` | Actual port opening/configuration completed |
| `closed: boolean` | Native ownership state |
| `read()` | Promise of `{bytes: Uint8Array, receivedTimeMs: number}`; nonempty bounded chunk, finite host receipt time |
| `write(bytes)` | Promise fulfilled only when that host write finishes; retain/copy ownership correctly |
| `close()` | Promise of `{forced: boolean}`; settle pending native I/O and report uncertain cleanup honestly |

The shared owner acquires its same-object lease and awaits `ready` before any
startup write. Readiness is **`host-writes-completed`**, not a monitor ACK. There
is no startup read, background prefetch or discarded first observation.

Required `expectedDriLevels` contains 1–256 unique native header levels 0..255.
Optional `expectedPlugIds` contains 1–256 unique unsigned 16-bit header IDs.
The host chooses these from the exact model/software contract; they are not
inferred from the outgoing request level. An unexpected level (`capability`) or
plug ID (`ownership`) fails before exposing that observation and closes the
session. These filters do not authenticate a device, patient or application
account. Source attribution comes from the trusted host's `source` object.

## Data, callbacks and native access

Common getters and `getData` use the same selected mappings as the passive
route. Unselected/native fields remain reachable through each result's `raw`
reading. Physiology groups, signed waveform samples, native quality/status bits,
reserved regions, transmission time and subrecord time are unchanged. There is
no automatic scaling, filtering, UTC conversion or rate synthesis.

`read()` consumes one native record per demand. A host chunk containing several
frames retains only its unread remainder in the canonical owner. The decoder
holds one bounded partial frame; no second frame queue is added. Concurrent
native reads return `busy` without canceling the admitted read. Generic getters,
async iteration and the common stream callback API share that cursor and its
backpressure. Do not race direct `.api.connection().read()` with generic reads.

`.api.connection()` retains the exact `DatexActiveSession` type, including:

| Member | Additional active-session information |
| --- | --- |
| `metadata()` | Discriminated active mode, readiness, accepted IDs, startup/shutdown counts and host-declared waveform aggregate |
| `plan()` | Frozen native command descriptions; no internal encoded byte arrays |
| `stats()` | Canonical frame/byte counters, delivered record count, attempted/completed writes, active writer and late completions |
| `close()` | Typed `DatexActiveCloseReport`, also retained by generic `.api.lastCloseResult` |

An application can use normal stream callbacks for persistence/processing.
The wrapper does not restrict the raw native surface or introduce another
configuration alias. Framing/protocol errors retain the native error code;
host I/O exceptions use `transport`. Messages contain no sensor payload.
If setup fails after acquiring the endpoint, `DatexStartupError.closeResult`
retains the bounded cleanup receipt. The common handle keeps it on
`.api.lastCloseResult` even though no connection was returned. The server also
checks this failed-setup receipt before releasing a physical resource.

## Deadlines, cancellation and cleanup

The default total open/startup budget is 15 s (1..300000 ms). Each later native
read/write has the same per-operation bound. The default total cleanup budget
is 2 s (30..30000 ms). Stop writes share `min(500 ms, floor(total/3))`; the rest
is reserved for native cleanup and passed to the port callback. Timer scheduling
can add normal event-loop latency. Use cooperative transports for reliable bounds.

Closing is idempotent and its receipt is frozen. It fences new demand, tries the reviewed stop plan in
order, then closes the canonical owner and owned port signal. Pending reads
cannot deliver data after closure. Caller cancellation uses the same stop path.
A startup write in flight is never overlapped by stop writes. A stop deadline
prevents later stops even if the old write eventually settles. An underlying
read timeout or transport fault may already have closed the owner; in that case
stops are skipped and reported. There is no retry on a possibly active endpoint.

`DatexActiveCloseReport` retains `forced`, `portClosed`, `partialBytes`, and
`nativeAcquisitionStopped: false`, plus startup/stop attempted/completed/skipped
counts, `stopFailure` (`none`, `in-flight`, `closed`, `deadline`, `transport`) and
**`nativeRequestAcknowledged: false`**. Completed host stops do not prove the
monitor stopped streaming or acquiring. A failed/skipped required stop marks
the active receipt forced even when the port closed cleanly.

The canonical byte owner keeps unresolved raw I/O tracked after caller timeout;
late-acquired ports must settle readiness and close within a cleanup bound before
their same-object lease can be released. An uncertain same-object lease is not
recycled after a late completion. The
owner is shared across integrations in the runtime. This does not identify
separately wrapped objects or physical endpoints across workers/processes.

## Demo server and application backends

Export `createDevices(context)` from a trusted host module and register the
same `datexDevice` definition under `{monitor: {setup: {}, device}}`. Derive
`source` using `context.source('monitor', 'datex-reviewed-serial')`. Pin the port,
startup/shutdown plans and accepted IDs in that host module. Default server
setup never forwards network-supplied plans, source claims or native paths.
Use `onReading` for consent-aware storage/business logic and explicitly validated
`mapRead`/`mapControl` only when the application needs them.

The existing HTTP/socket request handlers and acquisition worker are reused.
Set server `resourceKeys` to the **physical endpoint** across subjects/workers;
set its `cleanupTimeoutMs` above the adapter's entire stop+close budget, and its
operation timeout above setup/read budgets. The server preserves a forced or
unclosed native receipt, terminates that session and retains its resource
quarantine. No extra backend is installed by importing this device or the server.
See [SERVER.md](../api/SERVER.md) and the executable
`health-codec-node/tests/datex-active-server-fixture.mjs` for the integration shape.

## Evidence and remaining work

30 new Datex core tests, a shared failed-open receipt regression and three
worker/HTTP tests cover plan/source snapshots, write
ordering, rates/trend prerequisites, inert validation, unexpected IDs, idle
startup, exact native data, concurrent demand, aborts, late opens, startup/stop
faults, deadlines and canonical leases. The focused regression set totals 153
checks. Strict public/core/Node types, actual browser module workers (including
worker HTTP), and isolated offline core-only/core+Node installs pass without
optional backends. The browser serial endpoint and all monitor data are synthetic.
Evidence is recorded in [datex-step3-active-audit.json](../../evidence/audits/datex-step3-active-audit.json).

Final step 3 part 3 is complete; [the final audit](DATEX-AUDIT.md) records the
longer native counter/clock windows and cross-subject ownership checks.
Current monitor firmware, cabling,
patient attribution, accepted request/stop behavior and clinical/physical
acceptance remain priority 1, last. Full original manufacturer specification
access has not been obtained. No all-model compatibility is asserted.

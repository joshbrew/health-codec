# Datex: native physiology, common handles and authorized feeds

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Native physiological shapes](#native-physiological-shapes)
- [Getters, native tools and callbacks](#getters-native-tools-and-callbacks)
- [Lifecycle and resource bounds](#lifecycle-and-resource-bounds)
- [Evidence and remaining work](#evidence-and-remaining-work)

</details>
<!-- end guide navigation -->

The selected GE/Datex earlier software baseline is 3/3 complete. It includes four
typed earlier physiological classes and familiar selected getters over an
authorized transmitting byte source. [Explicit reviewed startup/request/stop](DATEX-ACTIVE.md)
is available, alongside the [completed final audit](DATEX-AUDIT.md). Alarm/network/auxiliary layouts and
newer assigned regions stay opaque where the selected source is incomplete.

```js
import { createHealthApi } from 'health-codec/api';
import { datexDevice, openDatexFeed } from 'health-codec/clinical/datex';

const api = createHealthApi({
  monitor: datexDevice(
    {
      heartRate: {
        kind: 'numeric',
        class: 'basic',
        group: 'ecg',
        fields: ['hr'],
      },
      ppg: { kind: 'waveform', names: ['PLETH'] },
      eeg: { kind: 'physiology', classes: ['ext2'] },
      profile: true,
    },
    {
      connect: (_setup, signal) =>
        openDatexFeed({
          profile: 'datex-dri-40byte',
          mode: 'passive-authorized-serial',
          source: {
            targetUserId: 'owner',
            connectionId: 'session',
            deviceId: 'monitor',
            transport: 'serial',
          },
          openPort: openAuthorizedTransmittingPort,
          signal,
        }),
    },
  ),
});

const monitor = await api.start('monitor', {});
const hr = await monitor.getHeartRate();
if (hr.status === 'ok')
  console.log(hr.data.heartRate.records[0].value.values.hr);
await monitor.disconnect();
```

`openAuthorizedTransmittingPort(signal)` is a host function returning a
`ReadOnlyBytePort`: `ready`, `closed`, async `read()` returning
`{bytes:Uint8Array,receivedTimeMs:number}`, and async `close()` returning
`{forced:boolean}`. It selects/configures only the source authorized by the host.
This factory does not open a chooser, send requests or make a configured port
start transmitting. Selecting `heartRate` means a host-declared mapping; a name
does not establish channel availability, calibrated units or clinical validity.

`monitor.stream('ppg')` uses the same cursor. `getData` can request several
configured metrics, but consumes successive native records; it does not promise
a simultaneous physiological/wave snapshot. Unselected getters report
unsupported. A numeric getter skips unrelated records up to an explicit bound
(default 64, max 4096), without caching prior values. Plug IDs and DRI levels may
be selected with `plugIds` / `driLevels`; these native IDs are not authenticated
patient/user identities.

## Native physiological shapes

The already-deframed decoder now recognizes main type0, subtypes1/2/3 as
displayed/10-second/60-second physiological records. Each native subrecord is
278 bytes: its own4-byte time, 270-byte class payload, marker, reserved byte and
class word. Bits 8–11 of the footer identify the class. The public indexed
[manufacturer record specification8005313, sections3.2–3.3](https://www.scribd.com/document/862231797/8005313-7th-S5-DRI-Specification)
establishes that envelope/class distinction. Only the public indexed sections
were reviewed; the complete original manufacturer guide was not obtained.

We do not emulate the reference tools'1088-byte in-memory aggregation or assign
classes by descriptor position. Each actual record keeps its own time, marker,
reserved byte, class ID/full word, descriptor, body view and native data. Unknown
class IDs remain `class:'unknown',data:undefined` with their original body.
Records with conflicting lengths fail; zeros are not padded in to make a
truncated structure appear complete.

All named group/field layouts are the pinned earlier
[PyCollect declarations](https://github.com/UN-GCPDS/python-pycollect/blob/c6cfdc1d204d412a07dc9dfce30e2a84324b71c2/pycollect/headers.py),
cross-checked against the previously pinned VSCapture structures. The original
reserved regions remain reserved in this profile. Newer guides assign parts of
them to additional channels/entropy/SPI data; those bytes are retained, not
silently reinterpreted as newer structures.

| `class` | Named groups in `data` |
| --- | --- |
| `basic` | `ecg`, `p1`–`p6`, `nibp`, `t1`–`t4`, `spo2`, `co2`, `o2`, `n2o`, `aa`, `flowVolume`, `cardiacWedge`, `nmt`, `ecgExtra`, `svo2`, `reserved` |
| `ext1` | `ecgArrhythmia`, `ecg12`, `reserved` |
| `ext2` | `nmt2`, `eeg` with 4native channel records, `bis`, `entropy`, `eeg2` with raw montage bytes, `reserved1`, `reserved` |
| `ext3` | `gasExchange`, `flowVolume2`, `balanceGas`, `tonometry`, `aa2`, `reserved` |

Each group keeps `raw`, `header:{status,label}` (undefined for ECG Extra),
`values` and `reserved`. Scalar measurements are signed native 16-bit words.
Group status is unsigned 32-bit, labels unsigned 16-bit; the earlier arrhythmia word
remains unsigned 32-bit. Montage fields retain unsigned bytes. Original field
spellings remain in `values`; group names use the documented JS names above.
For example, airway resistance is `flowVolume2.values.raw`, while
`flowVolume2.raw` is the exact group's byte view.

Types narrow on `kind:'physiology'` and `class`. Editor hints expose the selected
fields, including four EEG channels, EEG amplitude/frequency/band words, BIS/SQI/EMG/
suppression, entropy, NMT, spirometry, gas exchange, tonometry and all unassigned bytes.
Special/control words and status are not filtered. No units, range/quality flags,
active-sensor inference, clock alignment or smoothing are invented. In particular,
the earlier NMT2 first word stays `reservedWord`; it is not silently relabeled
as a newer-version count.

The indexed manufacturer specification distinguishes serial physiological/wave
access from network-only alarms and patient/monitor information. This selected
serial feed therefore does not claim native alarm or patient-data support.
Auxiliary, request, alarm, network and unknown messages remain raw opaque records.
Exact source/format contracts for those routes are separate follow-ups.

## Getters, native tools and callbacks

Selectors use one consistent structure:

- `{kind:'numeric',class,group,fields}` selects scalar words. Types constrain the
  valid class/group/field combinations and expose only configured fields.
- `{kind:'waveform',names}` returns matching native waveform subrecords.
- `{kind:'physiology',classes}` returns complete selected native class records.
- `{kind:'opaque',mainTypes,subtypes?}` returns raw unparsed subrecords/logs.
- `profile:true` returns immutable feed metadata without pulling any bytes.
- `activity:true` returns the complete native reading without discarding unknowns.

All selected getters include `data.<metric>.records` and the original typed
`raw:DatexReading`. Each selection keeps the actual `subrecord` reference.
Numeric results contain `value:{group,values}`; the group references the native
class record. Both enclosing transmission time and physiological-record time
remain in `raw`, alongside the separately labeled host receipt and source identity.
Header record numbers and local packet indices are distinct; neither is used
to invent loss-free delivery or a missing-sample count.

`monitor.api.connection()` exposes `read`, `metadata`, `stats`, `source`, `closed`
and `close`. A host-injected concrete `C extends DatexSession` retains its extra
typed tools/callback methods through `.api.connection()`. Native cursor reads
consume that same source and must not be mixed casually with common reads;
the common handle rejects unexpected packet order/source rather than reusing
stale values. There is one canonical `.api` namespace and no source alias.

The standard server registry is equally compact:

```js
export function createDevices(context) {
  return {
    monitor: {
      setup: {},
      device: datexDevice(mapping, {
        connect: (_setup, signal) =>
          openDatexFeed({
            ...hostOptions,
            signal,
            source: context.source('monitor', 'datex-authorized-serial'),
          }),
      }),
      onReading: async (reading) => saveToYourAuthorizedBackend(reading),
    },
  };
}
```

Run this trusted module through `startHealthDemoWorker`; the browser uses
`connectHealthServer(url,{token})` and the same start/getter/stream handles.
Peer, source and port callbacks remain host configuration. No remote writes or
control commands are granted by this factory. Typed arrays and native reference
graphs survive the existing wire format. The host can use `exposeHealthDevice`
to preserve concrete setup/callback hints while constructing its registry.

## Lifecycle and resource bounds

The framer and feed share one decoder. A native read stops as soon as one frame
is complete; unconsumed bytes stay in the canonical byte-session's one bounded
host chunk. There is no extra packet queue, background loop or periodic reader.
Frame and chunk limits retain their previous bounds. Profiling/idle setup does
not consume data. Normal getter completion or stream return keeps acquisition
ready; explicit disconnect closes the owned port.

The shared byte owner enforces port leases across integrations, one admitted
native read, whole-frame deadlines across fragments, abort and acknowledged
cleanup. Late/forced cleanup retains uncertain ownership. Read faults/abort
clear the partial decoder; `lastCloseResult` includes `forced`, `portClosed`,
`partialBytes` and `nativeAcquisitionStopped:false`. The buffered-byte count
combines retained unescaped decoder bytes with unconsumed encoded chunk bytes;
it is not a native sample-loss estimate. Closing this host feed does not stop
the monitor's acquisition.

The common layer also admits one selected reader. A concurrent native-reader
failure retains the existing common result convention
`status:'source-error',code:'busy'`; the first reader remains active. The common
API's own concurrency limit can instead return `status:'busy'`. There is no
hidden request queue. Malformed or out-of-order/source-mismatched native readings
close the common owner. Setup errors contain no raw data or credentials.

Port leases compare the same JavaScript port object within the shared runtime;
they do not infer physical identity or create a cross-process lock. When several
server workers could open one physical endpoint, set the host's
`resourceKeys:{monitor:'your-physical-port-key'}` alongside its authorization.
Keep that key tied to the actual host endpoint rather than a client-supplied
user/device name.

Default setup/per-read deadline is 15s (max 300s), native cleanup2s (max 30s), and
one host chunk64 KiB (max 1 MiB). For server-supervised custom close budgets, choose
`cleanupTimeoutMs` above the adapter's bound with scheduling margin, as documented
in the server types. Optional backends stay absent until explicitly chosen by
the host; this public core route uses only JavaScript and shared byte ownership.

## Evidence and remaining work

25 new core checks (9physiology, 16feed/common), 1 new worker-HTTP check and 39related
checks pass:65focused checks total. Strict core/Node/public-factory hints,
actual module-worker and module-worker→acquisition-worker HTTP proofs, and an
isolated core+Node installation verify public composition. Independent AST-only
reading of the pinned source declarations verifies64 packets/256native class
records, 15,296scalar fields and 3,136raw views without importing the reference
runtime. Original exhaustive waveform/checksum vectors remain checked.

Step 3 is active:the [request-wire portion](DATEX-CONTROL.md) is complete;
[opt-in active startup/stop coordination](DATEX-ACTIVE.md) is also implemented;
the [final resource audit](DATEX-AUDIT.md) is complete.
The earlier profile's additional/newer assigned regions and
network-only records remain explicit scope gaps. Solar/Dash is a separate native
protocol, not established by this work. Physical/current firmware/clinical
acceptance remains priority 1, last. [Machine-readable evidence](../../evidence/audits/datex-step2-audit.json).

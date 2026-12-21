# Force Dimension: common device workflow

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Common data and specific types](#common-data-and-specific-types)
- [Native escape hatch](#native-escape-hatch)
- [Callbacks,streams and compute](#callbacksstreams-and-compute)
- [Setup,cancellation and ownership](#setupcancellation-and-ownership)
- [Validation and remaining work](#validation-and-remaining-work)

</details>
<!-- end guide navigation -->

Stage 3 adds an inert, typed common device definition over the [optional native monitoring host](FORCE-DIMENSION-MONITORING.md). Register only this device and choose the native readers your app needs. The [pure core toolbox](FORCE-DIMENSION.md) remains independent; [server hosting](FORCE-DIMENSION-SERVER.md) completes the selected baseline 4/4.

```js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { forceDimensionDevice } from 'health-codec-node/force-dimension/device';

const health = createHealthApi({
  board: forceDimensionDevice({
    pythonExecutable: '/absolute/path/to/python3',
    libraryPath: '/absolute/path/to/libdhd.so',
    selection: { index: 0, serialNumber: 12345 },
    mode: 'brake-monitor',
    operations: ['dhdGetPosition', 'dhdGetForceAndTorque', 'dhdGetStatus'],
  }),
});

try {
  const board = await health.start('board');
  const profile = await board.getProfile();
  const reading = await board.getForce();
  if (reading.status === 'ok') {
    const native = reading.data.force.dhdGetForceAndTorque;
    if (native.kind === 'success') console.log(native.outputs, native.cached);
  }
  // Familiar metric aggregation;each metric retains native call names/outputs.
  const grouped = await board.getData({
    force: undefined,
    torque: undefined,
  });
  await consumeHealthStream(board.stream('activity'), async (sample) => {
    await saveToYourApp(sample); // Your callback controls demand.
    return false; // Ends this consumer after one sample;does not disconnect.
  });
} finally {
  await health.close();
}
```

`saveToYourApp` is your application callback. Supply your installed SDK/interpreter paths and real device serial/index. `health.start` owns the existing source-specific native workflow:SDK3.17.7/identity/BRAKE checks, then readiness. Neither definition construction nor registration spawns a process. No extra SDK/native packages are downloaded or included by selecting this definition.

## Common data and specific types

| Method | Data and availability |
| --- | --- |
| `getProfile()` | Owned startup SDK/device metadata, identity, capability booleans, status and selected readers. Cached startup facts; no new native read or callback. |
| `getActivity()` / `stream('activity')` | One sequential batch across all selected native readers. `data.activity` is keyed by their original native operation names. |
| `getForce()` / `stream('force')` | Exists when selecting `dhdGetForce`, `dhdGetForceAndTorque`, or `dhdGetForceAndTorqueAndGripperForce`. Only the selected force-related operations are read. This is SDK **applied force feedback**, not an independent measured contact-force sensor. |
| `getTorque()` / `stream('torque')` | Exists when selecting either combined force/torque getter. Complete native combined fields are retained, including force/gripper fields when present. |
| `command('status')` | Local lifecycle, counters, original cleanup report and native process statistics. Reserved admission crosses a held callback/consumer; no SDK poll. |

Default readers are position and status, so the default definition exposes activity/profile rather than inventing force or torque access. `capabilities()` reports registered getters/streams; actual hardware support and availability remain native SDK facts. No EEG/heart-rate/sleep or other unsupported measurement is synthesized.

The generic envelope groups data as `{activity:{...}}`, `{force:{...}}` or `{torque:{...}}`. Within each group, the native call name selects its exact `ForceDimensionReadReceipt<O>`:narrow `kind==='success'` to access that call's concrete output fields. Native `kind:'error'`/`unrecognized` receipts remain visible data. Common `status:'ok'` means the source delivered a valid receipt, not that every SDK call yielded a successful measurement. Errors are delivered once, not silently discarded/retried as empty samples.

`raw` contains the same observation's native receipt map, metric and local delivery sequence. Every native receipt retains its original host `raw` fields and return values. The sequence orders delivered batches; it is not an acquisition clock. The coordinator's `receivedTimeMs` is a host receipt timestamp. No sample rate, device acquisition time, world axes, force measurement quality or unit conversions are invented. Multiple native calls and `getData` metrics are sequential, not a simultaneous acquisition snapshot.

`ForceDimensionDeviceDefinition<Ops>`, `ForceDimensionReadings<Op>` and the callback's discriminated `ForceDimensionObserved<Ops>` preserve the selected reader names. Activity callbacks can see every selected read; force/torque callbacks see only the corresponding selected subset. Editor hints retain native I/O types and the per-method JSDoc from the native connection.

## Native escape hatch

```js
const native = board.api.connection();
const position = await native.api.dhdGetPosition();
const batch = await native.readBatch(['dhdGetPosition', 'dhdGetStatus']);
```

This is the original typed native connection, including only the configured native methods. It retains `ready`, `metadata`, `stats`, `closedPromise`, close receipts and ordered native batches. Native calls through this escape hatch bypass the common observation callback/counters. Do not interleave them with an active common consumer:the native process owns one IPC credit. The common layer does not hide more device features or substitute a separate native API implementation. Wider expert/diagnostic/DRD/actuator operations remain outside this selected monitoring backend.

## Callbacks,streams and compute

Add `onObservation:async (observation,{signal})=>{...}` at construction to inspect/log each native batch before common delivery. It runs once per requested batch, including native SDK error receipts, and is awaited before another batch can be pulled. It is not called by setup, profile reads or status inspection. There is no background acquisition, primed sample, sample cache, prefetch, heartbeat or parallel callback queue in the common wrapper.

Alternatively, use `consumeHealthStream(stream,callback)` or ordinary `for await`. Application callbacks are awaited; returning false from `consumeHealthStream` or returning the iterator ends that consumer and releases its reader without disconnecting the native session. All activity/force/torque routes share one common reader credit. A concurrent common read receives the existing sanitized `source-error` with code `busy`; it does not close the healthy session. Profile/status do not consume that reader credit. Inspect capability and failure envelopes just as with other health-codec devices.

The observation shell and native-call map are readonly/frozen, while contained native values are owned but mutable. There is no redundant full-sample clone in the common layer. Copy values before modifying them if callbacks/downstream consumers need independent data. The wrapper retains counters and metadata, not sample history. The native SDK process stays separate; only canonical-wire demand/response traffic crosses it. These streams are monitoring reads, not a native real-time servo controller.

## Setup,cancellation and ownership

Setup accepts only an optional local startup `signal`. Executable/library path, identity/mode, selected readers, limits and callback are pinned at construction. Remote setup cannot retarget the host or introduce a callback/program. A setup signal's listener is removed at readiness; use the construction-time signal for the whole native lifetime, or a read/stream request signal for consumer cancellation.

Aborting/deadlining a common read or stream retires its native session rather than leaving native work behind. An uncooperative observation callback is released through an abort race; the library cannot terminate arbitrary user code that ignores cancellation. Thrown callback messages are not exposed in public failure envelopes; the sanitized callback failure and original cleanup report remain available on `.api.lastFailure` and `.api.lastCloseResult`.

The native idle lease continues while a consumer/callback holds a delivered batch. No hidden heartbeat extends it. Configure `leaseMs` for your workflow; an expired lease closes the native source and requires fresh setup. The native `closedPromise` makes unsolicited idle/host failure visible without polling and releases a held observation hook. No fabricated sample is yielded after that cancellation.

`disconnect` waits for native stop/close and actual process exit. Forced or unacknowledged cleanup rejects at the common boundary instead of reporting successful native cleanup; the original receipt remains inspectable. Failed/aborted startup also retains its native cleanup evidence. The local serial reservation is not released before actual process exit. Process death is not proof of physical stop; the authenticated server retains its serial quarantine when native cleanup is unconfirmed.

## Validation and remaining work

25 focused common-device checks cover selected capabilities, activity/applied-force/torque/raw shapes, SDK errors, cached/unrecognized returns, no prefetch, shared reader credit, profile/status during held consumers, independent profile ownership, awaited callbacks, private-error sanitization, abort/deadline/idle cancellation, early/late setup signals, immutable option snapshots, startup cleanup, native crashes and forced disconnect. A real module worker runs generic batching, callbacks, stream stop and native cleanup.

The 31 native-host and 31 pure core checks are rerun because the native connection now exposes actual-exit notifications and sanitized failure statistics. Strict declarations check selected getters/native methods, metric-specific callback narrowing, ordered native outputs and generic metric grouping. A standalone offline core+Node install verifies the common workflow and packaged Python paths against an original synthetic ABI shim with an explicitly supplied existing interpreter. No vendor SDK or physical device is exercised by these software checks.

Authenticated server/ownership/installed-package review now completes the selected baseline 4/4. Native vendor loading/ABI/OS, firmware/initialization, physical device state and sustained throughput remain priority 1, last. Wider SDK controls, DRD regulation and managed output require their own source/model/control audit.

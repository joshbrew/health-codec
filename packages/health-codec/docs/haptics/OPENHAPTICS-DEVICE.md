# OpenHaptics common device handle

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Routes and concrete results](#routes-and-concrete-results)
- [Credit,callbacks and native access](#creditcallbacks-and-native-access)
- [Setup and teardown](#setup-and-teardown)
- [Evidence and remaining work](#evidence-and-remaining-work)

</details>
<!-- end guide navigation -->

This common workflow is part of the selected [4/4 monitoring baseline](OPENHAPTICS-SERVER.md):`health-codec-node/openhaptics/device` is the optional common handle over the [native monitor](../../../health-codec-node/OPENHAPTICS.md). Register only the devices you need. Registration is inert; `start()` opens the selected process/device. The SDK, driver, compiler, Python and native monitor remain explicit external setup requirements. No backend is auto-installed.

```js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { openHapticsDevice } from 'health-codec-node/openhaptics/device';

const api = createHealthApi({
  arm: openHapticsDevice({
    pythonExecutable: '/absolute/path/to/python3',
    bridgeLibraryPath: '/absolute/path/to/health-codec-monitor.so',
    libraryPath: '/absolute/path/to/libHD.so',
    profile: 'linux-3.4-0-amd64',
    selection: {
      configName: 'my-configured-device',
      serialNumber: new Uint8Array([/* exact serial bytes */]),
    },
    mode: 'stopped-scheduler-monitor',
    reads: [
      {
        parameter: 'HD_CURRENT_POSITION',
        accessor: 'hdGetDoublev',
        count: 3,
      },
      {
        parameter: 'HD_CURRENT_ENCODER_VALUES',
        accessor: 'hdGetLongv',
        count: 6,
      },
      { parameter: 'HD_CURRENT_FORCE', accessor: 'hdGetDoublev', count: 3 },
    ],
    onObservation: async (observation, { signal }) => {
      // Optional awaited application hook;never a native servo callback.
      // observation.metric narrows its selected parameter map in type hints.
    },
  }),
});

try {
  const arm = await api.start('arm');
  const metadata = await arm.getProfile();
  const reading = await arm.getActivity();
  if (reading.status === 'ok') {
    const encoders = reading.data.activity.HD_CURRENT_ENCODER_VALUES;
    if (encoders.kind === 'success') console.log(encoders.values); // six bigint counts
    console.log(reading.raw); // same native receipt map plus delivery sequence/metric
  }
  await consumeHealthStream(arm.stream('activity'), async (value) => {
    // Await your storage/display/processing callback here.
    return false; // Stop this consumer;keep the native session for subsequent reads.
  });
  const native = await arm.api
    .connection()
    .api.hdGetDoublev('HD_CURRENT_POSITION');
} finally {
  await api.close();
}
```

Use Windows absolute paths and `windows-3.5.0-x64` for the separately configured Windows SDK. Required serial bytes must come from an independently identified device; there is no empty/first-device fallback. [Native build and compatibility handshake](../../../health-codec-node/OPENHAPTICS.md#explicit-native-build) cover pinned headers, source/FFI/read-plan identity and platform widths. This selected route keeps the HD scheduler stopped and verifies force output disabled. No force setter, calibration command, HL renderer or servo-rate JavaScript callback is exposed.

## Routes and concrete results

| Common method | Selected data | Meaning |
| --- | --- | --- |
| `getActivity()` / `stream('activity')` | Every configured parameter | One demand-driven coherent native begin/end frame per result. Native parameter names, accessors, tuples, bytes, errors and raw buffers stay intact. |
| `getForce()` / `stream('force')` | `HD_CURRENT_FORCE`, if selected | Native commanded force vector in N; not independently measured contact load. |
| `getTorque()` / `stream('torque')` | Selected `HD_CURRENT_TORQUE`, `HD_CURRENT_JOINT_TORQUE`, `HD_CURRENT_GIMBAL_TORQUE` | Original command vectors and reported read units. No conversion between conflicting read/write unit descriptions. |
| `getProfile()` | Owned startup metadata | Serial/version bytes, compile profile, long width, handle, calibration status, selected buffers and force/scheduler policy. No new native frame or observation callback. |
| `command('status')` | Lifecycle/counters/cleanup snapshot | No native polling; available across held common-reader/callback credit and after unsolicited native exit. |

Only selected force/torque routes are advertised. Other generic getters return `unsupported`. Predicted normalized `HD_MOTOR_TEMPERATURE` remains available in activity/native reads; it does not create a calibrated temperature getter. Buttons/encoders/positions/descriptors retain their native meaning rather than being recast as clinical measurements or synthetic events. The [49-format core guide](OPENHAPTICS.md) records every shape, unit/layout discrepancy and error rule.

`OpenHapticsDeviceDefinition<R>`, `OpenHapticsObserved<R>` and `OpenHapticsReadings<P>` preserve exact selected parameter names and success/error/incomplete discriminants. Six encoder slots become six lossless `bigint` values. String bytes remain `Uint8Array`, including non-UTF8 bytes. Only a complete empty native error drain promotes `values`. SDK errors/incomplete drains are delivered once as native receipt data inside a successfully delivered common result; outer `status:'ok'` is not proof that every native getter succeeded. Missing callback/frame proof, invalid native data or process failure produces a common source failure instead.

`getData({force:undefined,torque:undefined})` uses the normal sequential common workflow:each metric owns its own frame. Use `getActivity()` with all desired parameters when one frame matters. The local observation `sequence` is a delivery counter, not a sample clock. `receivedTimeMs` is the coordinator's receipt time; the adapter invents no acquisition timestamp, rate, coordinate transform, unit conversion or physiological interpretation.

## Credit,callbacks and native access

One common reader credit covers activity/force/torque. A yielded stream retains it until the consumer requests another result or returns the iterator. There is no acquisition while a result is held, no priming read, cache, prefetch, heartbeat or parallel callback queue. The native idle lease still applies during a paused stream or callback; the wrapper does not keep it alive behind the consumer's back. Normal getter completion, iterator return or `consumeHealthStream` returning `false` releases reader credit and leaves the session open.

`onObservation` is awaited once per requested common batch, including native error/incomplete receipts. Its `metric` discriminates the available selected parameter map. Throwing or rejecting the hook is sanitized to a callback failure and retires the session. On cancellation, observe `context.signal` cooperatively; the wrapper races that signal so an unresolved callback cannot hold native cleanup forever. It cannot stop arbitrary application code that ignores cancellation. Observation/map objects are readonly; owned receipt arrays/bytes can be mutable, so copy them before editing. No extra per-reading clone is added to the data path.

Native servo work remains in C++; application hooks run in the caller's JavaScript context. You can own the whole common API in a Node module worker to keep heavy application processing off the UI/main event loop. The software proof runs this actual module-worker route.

`arm.api.connection()` retains the full selected native connection:its exact typed `.api.hdGetDoublev(parameter)`, `.api.hdGetLongv(parameter)`, other configured native accessors, `readBatch`, metadata, close and stats. Direct native reads bypass common delivery counters/observation hooks and share one IPC credit. Use them between common consumers, not concurrently with a common stream/callback. Native HD setters/wider HL tools remain a separate unimplemented route rather than an arbitrary pointer escape.

## Setup and teardown

Executable/library/profile/configuration/serial/mode/accessor/count selection is pinned at factory construction. Common `setup()` accepts only an optional startup cancellation signal. A setup signal is detached at readiness; the factory's optional lifetime signal remains active. Later edits to the caller's configuration, returned native metadata, profile or status snapshots cannot retarget the pinned device or change its buffers. Every new successful session resets delivery/pull counters.

Read cancellation, coordinator deadlines, callback failures, blocked native calls and native process loss retire the source. `close()`/`disconnect()` await actual native process exit and preserve `forceOffAcknowledged`, `handleClosed`, `noHandleOpened`, `errors`, `errorsComplete`, `frameFailure` and `forced`. A force/disable acknowledgement is distinct from process termination. Common disconnect rejects when cleanup remains uncertain; the original receipt is retained at `definition.api.lastCloseResult`, including startup failures. Its returned copies cannot erase the owner's retained uncertainty. Native idle exit is observed through `closedPromise`, not lifecycle polling. See the native guide for per-call timeouts, close grace, idle lease and parent-loss watchdog bounds.

`command('status')` returns copied selection/buffer/cleanup snapshots plus observation/callback/native-process counters. It has no backend selection or actuator effect. It is the only common command. Profile/status requests accept no payload fields. Local serial reservation is not a machine-wide lock; the [selected server registry](OPENHAPTICS-SERVER.md) adds authenticated worker/HTTP/socket hosting and service-local resource quarantine.

## Evidence and remaining work

Focused checks exercise the real compiled Windows 64 monitor with our original synthetic HDAPI DLL. They cover all 49 native formats through the common handle, exact route selection, coherent frames, raw errors/bytes/counts, consumer/callback backpressure, cancellation/idle/deadline/startup/crash/cleanup behavior, pinned configuration, immutable status snapshots and actual module-worker use. Strict concrete and offline-installed type tests cover per-device selected native/common hints. Optional backends and vendor SDK binaries are absent from the installed packages.

This is software behavior proof. No vendor SDK binary or physical device has run. Linux runtime, driver/SDK/model/firmware/physical force state and throughput acceptance remain priority 1, last. Authenticated server/resource ownership is covered by the selected4/4 software baseline. HDU/QuickHaptics/full HL rendering, wider header-only formats and managed output remain separate routes.

# Force Dimension: optional native monitoring

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Startup and selection](#startup-and-selection)
- [Selected data and native API hints](#selected-data-and-native-api-hints)
- [Compute,threads and callbacks](#computethreads-and-callbacks)
- [Deadlines,leases and cleanup](#deadlinesleases-and-cleanup)
- [Verification and remaining work](#verification-and-remaining-work)

</details>
<!-- end guide navigation -->

Stage 2 implements a separately imported Node host for the 21 selected DHD/Haptic SDK3.17.7 reads. The [common device workflow](FORCE-DIMENSION-DEVICE.md) adds selected getters/streams/callbacks, and [authenticated server hosting](FORCE-DIMENSION-SERVER.md) completes the selected baseline 4/4. The [pure native-contract toolbox](FORCE-DIMENSION.md) stays independent.

```js
import { createForceDimension } from 'health-codec-node/force-dimension';

const device = createForceDimension({
  pythonExecutable: '/absolute/path/to/python3',
  libraryPath: '/absolute/path/to/libdhd.so',
  selection: { index: 0, serialNumber: 12345 },
  mode: 'brake-monitor',
  operations: ['dhdGetPosition', 'dhdGetOrientationFrame', 'dhdGetStatus'],
});

try {
  await device.ready;
  const position = await device.api.dhdGetPosition();
  if (position.kind === 'success')
    console.log(position.outputs, position.cached);
  const [frame, status] = await device.readBatch([
    'dhdGetOrientationFrame',
    'dhdGetStatus',
  ]);
} finally {
  const receipt = await device.close();
  console.log(
    receipt.stopAcknowledged,
    receipt.handleClosed,
    receipt.forced,
  );
}
```

Supply your real serial number and enumeration index. Windows uses an absolute installed SDK DLL path and Python executable; macOS uses its installed dylib. The SDK/runtime/driver is obtained separately from [Force Dimension](https://www.forcedimension.com/software/sdk). No SDK, binding package, driver or Python interpreter is downloaded, installed or required by the core package.

## Startup and selection

`createForceDimension` explicitly spawns one isolated stdlib Python process. Importing the module does nothing native. The child loads only the absolute configured library; Windows uses `WinDLL`/stdcall and a scoped DLL directory, Linux/macOS use `CDLL`. The selected ABI requires64-bit pointers, 32-bit int, 16-bit ushort, 64-bit double and one-byte bool. Exact SDK major/minor/release3.17.7 is verified before opening anything; the revision and original version bytes remain visible.

The SDK enumeration index is not the opened SDK handle. Startup checks device/available counts and refuses an already-open default handle in its fresh process. It opens the explicit index, then verifies the mandatory16-bit serial pin and optional `systemType` pin against that opened handle. Enumeration can change when devices are added/removed; identity mismatch terminates startup instead of delivering another device's samples.

`mode:'brake-monitor'` is an intentional behavior choice:startup calls `dhdStop`, then checks status FORCE=0 and BRAKE=1. It does not initialize/calibrate/reset the device, enable forces, start DRD regulation or dispatch actuator commands. A wrong-identity opened handle still receives best-effort owned cleanup. A borrowed pre-existing handle is never stopped or closed. An opened ID outside the portable0..127 subset is not narrowed into a potentially wrong native char; cleanup remains explicitly unconfirmed.

Metadata includes the exact version tuple/string bytes, opened ID, serial/system type, system-name bytes, native capability booleans and all 17 status slots. Names/errors remain raw `Uint8Array` bytes, including non-UTF8 bytes. Capability booleans are native SDK observations, not independent hardware acceptance. Calibration/initialization, firmware compatibility and actual model capabilities remain the caller's physical setup responsibility; the SDK's native read errors remain visible.

## Selected data and native API hints

The default selected readers are position and status. `operations` selects1..21 unique DHD read names from the core table. Only those optional read functions are bound, and `.api` exposes only those named methods, with per-method JSDoc and inferred output shapes. Required lifecycle/identity/status helpers are always bound. No runtime prototype scan or native-call name forwarding is exposed.

The selected21 reads cover Cartesian position, native wrist angle triples, orientation matrices, applied force/torque/gripper force, gripper angles/gap, estimated linear/angular/gripper velocities, status and serial identity. See the [full output/units table](FORCE-DIMENSION.md). These are native outputs:force feedback is not relabeled as an independent force sensor; angles are not automatically Euler angles; velocity estimates keep SDK estimator prerequisites. No units, source clocks or acquisition times are invented.

`read(name)` and `.api[name]()` return the specific `ForceDimensionReadReceipt<name>`. Native errors are data receipts, including the return value and last-error enum/message captured immediately on the same native thread. Error pointer memory is not transmitted. Native TIMEGUARD reuse is marked cached only for the specific getter whose manual documents it. Other unexpected returns remain unrecognized/raw instead of successful measurements.

`readBatch(names)` makes one IPC request for up to 21 unique selected reads. Results retain tuple order and types. The native calls are sequential, so this is not a simultaneous acquisition snapshot. DRD's two synchronized-loop reads remain in the core contract inventory but are not dispatched by this DHD host. Expert encoder/motor/kinematic calls, button-mask diagnostics, SDK settings and managed output are not implemented by this monitoring route; their ABI descriptors are reference material only.

## Compute,threads and callbacks

All SDK calls, error capture and cleanup run on the child's main native thread. A bounded reader thread only handles IPC; it never calls the SDK. Native library calls release Python's GIL through ctypes. No JavaScript timer drives a servo loop; this host has no servo loop at all. It never loads the DRD library or starts native regulation.

There is one pending parent request and one queued child command; an overlapping request rejects locally with `busy` without retiring the healthy session. No background acquisition, prefetch, heartbeat or polling occurs while the consumer is idle. Canonical health-wire preserves negative zero, typed byte arrays and native data across the pipe. Its framing is the existing four-byte little-endian length, not another application data format. The receive frame is capped at 256 KiB; requests at 64 KiB. Native stdout diagnostics are redirected to stderr before loading the SDK so they cannot corrupt the data channel; stderr bytes are counted rather than retained in memory.

Invoke your own awaited callback after each read, or await `readBatch` from your application's worker. A real module-worker lifecycle is tested. Browser clients use the explicitly selected authenticated server/gateway; this Node entry does not load in a browser. Existing general gateway/LSL/BrainFlow backends remain independent.

## Deadlines,leases and cleanup

- `timeoutMs`:default 10000 ms, 100..300000. Covers each parent request, including initialization. Expiry/connection abort terminates the session; there is no unbounded request queue.
- `closeTimeoutMs`:default 2000 ms, 1..30000. Allows native cleanup before process termination. Actual child exit is awaited before releasing the local serial reservation; this is not a total wall-clock guarantee if the OS cannot confirm exit.
- `leaseMs`:default 60000 ms, 1000..300000. An idle native host attempts stop/close and exits without periodic heartbeats. A host whose lease has expired must be recreated.
- Parent EOF/close is watched even while startup is blocked. A separate event-wait watchdog terminates a stuck native call after the cleanup grace. It never invokes SDK methods from another thread. The same watchdog bounds native idle cleanup. Process death produces no invented stop acknowledgement.

The parent snapshots all options before spawning, including the selected operations and identity. Accessors, unknown properties, relative executable/library paths, unlisted calls, duplicate reads and invalid bounds fail before acquiring native resources. `bridgePath` is an optional **trusted host-only** custom/test program, never remote setup input. Python uses isolated mode and the packaged canonical-wire codec; no environment-based module injection is used by this route.

`close()` independently attempts `dhdStop` and `dhdClose`, even when stop fails. Its report includes `stopResult`, `closeResult`, raw last-error details when present, `stopAcknowledged`, `handleClosed`, `noHandleOpened`, `forced`, and observed `processExited:true`. Missing/failed acknowledgements remain unconfirmed. A clean pre-open failure reports `noHandleOpened:true` without pretending that a native stop ran. Repeated close returns the same factual result. Cleanup registration includes initialization, so a worker can retire a still-starting process.

The local reservation is per serial and JavaScript realm and is held until actual process exit. Other independent processes rely on native SDK locking. The authenticated server adds a mandatory serial lease across its own workers. Process exit releases the local software reservation, not a claim that hardware physically stopped; the server retains uncertainty after forced cleanup before permitting automated reassignment.

## Verification and remaining work

31 focused native-host tests exercise actual child processes and the packaged ctypes Session against an original synthetic ABI shim:all 21 read functions, identity/version/borrowed-handle refusal, raw bytes, selected bindings, one-thread native access, deadlines/abort, busy reads, malformed outputs, stop/close failures, a native-process crash, actual-exit reservations, parent EOF during blocked startup, idle cleanup/watchdog and an actual module worker. These tests do not load the vendor SDK or simulate physical motion.

Strict declarations verify selected `.api` hints and concrete ordered batch results. A real offline two-package install verifies packaged Python/source paths and SDK-free operation with the synthetic shim; the existing explicitly supplied local interpreter is used. The 31 pure core contract checks remain separate.

The connection exposes `closedPromise`, which resolves after actual process exit and retains native cleanup acknowledgements. `stats().lastFailure` exposes a sanitized lifecycle code; no diagnostic string or secret is injected into it. The common wrapper uses this notification instead of a lifecycle poll.

Known interpreter spawn failure and pre-open SDK loader failure report no opened handle without inventing a stop acknowledgement. This allows confirmed setup recovery without falsely quarantining a native handle that never existed.

The selected software baseline 4/4 is complete. Actual SDK loading, OS/native ABI, drivers, firmware, physical initialization/device state and sustained throughput remain priority 1 acceptance, last. Managed output and the wider native API require their own source/model/control audit.

# OpenHaptics optional native monitor

The optional native HDAPI monitor supports the [common device handle](../health-codec/docs/haptics/OPENHAPTICS-DEVICE.md) and [authenticated server/resource handling](../health-codec/docs/haptics/OPENHAPTICS-SERVER.md) in the selected4/4 software baseline. The [pure HD/HL contracts](../health-codec/docs/haptics/OPENHAPTICS.md) remain browser compatible and independent. No physical device or vendor DLL/SO has been executed by these software checks.

```js
import { createOpenHaptics } from 'health-codec-node/openhaptics';

const board = createOpenHaptics({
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
  ],
});

try {
  const identity = await board.ready;
  const position = await board.api.hdGetDoublev('HD_CURRENT_POSITION');
  const [encoders, otherPosition] = await board.readBatch([
    'HD_CURRENT_ENCODER_VALUES',
    'HD_CURRENT_POSITION',
  ]);
  // Narrow kind before using typed values. Native command force is not a load sensor.
  if (encoders.kind === 'success') console.log(encoders.values); // six bigint counts
} finally {
  const receipt = await board.close();
  // forced means native cleanup is uncertain even though processExited is true.
}
```

Use Windows absolute paths and `profile:'windows-3.5.0-x64'` with separately obtained Windows SDK3.5.0 headers/library. Linux uses the reviewed3.4-0 amd64 headers. Both archives define header macros3.30.0;`HD_VERSION` bytes are recorded separately and are **not** compared to an invented3.4/3.5 string. Metadata records compile profile,C-long width,exact returned serial/version bytes,native handle and unmodified calibration status. No calibration is performed. Obtain the serial from your independently identified device/configuration;an empty/first-device fallback is deliberately absent.

## Explicit native build

Install an appropriate64-bit C++17 compiler,stdlib Python3,and the vendor's driver/SDK separately. No npm/import/setup path downloads,builds or installs them. From an initialized64-bit compiler environment:

```sh
node node_modules/health-codec-node/scripts/build-openhaptics.mjs \
  --compiler /absolute/path/to/g++ \
  --sdk-include /absolute/path/to/sdk/include \
  --output /absolute/path/to/health-codec-monitor.so \
  --profile linux-3.4-0-amd64
```

For Windows use `cl.exe`,the SDK `include` directory,a `.dll` output and the Windows profile. The builder checks all six selected HD header hashes against [source.json](../health-codec/src/integrations/openhaptics/source.json),rejects a different profile,then builds our original source. It does not link vendor libraries,load the SDK or touch hardware. The compiler must already have its standard headers/linker configured. Output goes to your explicit destination. Runtime DLL/SO paths are also explicit;Windows dependency loading uses the DLL directory plus OS directories. Linux uses an absolute `dlopen` path with local immediate resolution;configure vendor dependencies through your system's normal loader configuration.

Only our source/generated facts ship. No vendor headers,binaries,SDK implementations or license-controlled assets ship. Vendor SDK/deployment/hardware eligibility terms remain applicable to a separately configured deployment. The package needs no Koffi,ROS,LSL,BrainFlow,OpenGL,native npm module or pip dependency for this route. Python and compiled monitor remain optional until `createOpenHaptics` is called.

The compiled monitor embeds a contract hash over its original C++ source,FFI header and selected read plan. Python verifies this handshake plus all FFI struct sizes and the platform profile **before** opening any SDK device. The builder also checks the hash before compiling. A stale binary cannot silently interpret a reordered parameter plan as different sensor data;rebuild it after changing these sources. This is a software compatibility check,not vendor binary authentication or physical acceptance.

## Native frames and bounded work

`hdScheduleSynchronous` accepts only our compiled C++ callback. The reviewed API reference documents immediate execution when the scheduler is stopped. This monitor **never calls `hdStartScheduler`**,which the reference says enables forces. Startup and each requested frame disable `HD_FORCE_OUTPUT` and read it back. No force setter,enable,reset,calibration,asynchronous scheduler operation or full HL renderer is bound. This is selected monitoring,not a continuous servo controller. Vendor/model/driver acceptance of this stopped-scheduler workflow remains unverified.

One request owns one native begin/end frame with1..49 selected unique parameters. Each caller chooses a reviewed accessor and count;strings use count0. Ambiguous motor-temperature/DAC layouts require the explicit3-or6 choice appropriate to the device. Full maximum documented16-slot scratch buffers avoid underallocation for selected numeric formats. Counts are not inferred from marketing DOF. Unknown/header-only formats cannot be executed through this host. Per-call error capture and final frame/schedule errors retain their original numeric error,internal error and handle. A foreign error handle is not discarded.

The native IPC reply cap is262144 bytes and4096 object nodes. Capacity overflow retires the session rather than silently truncating or promoting a partial reply. In particular,large batches with many repeated frame-wide errors may reach that bound;select fewer parameters when inspecting such a device failure. The64-entry native error budget is independent of that encoded-response bound.

Each getter receipt uses the existing core `OpenHapticsReadReceipt<P>`,including `raw` and `nativeFrame`. Native error fields add `readIndex`(-1 for global) and stage0preflight,1force guard,2begin,3getter,4end,5schedule,6close force guard,7device disable. A getter error invalidates that getter;begin/end/schedule errors invalidate every receipt in the frame. A single64-entry budget covers the entire frame. Incomplete draining or an overlong/null native string prevents **all** receipts in that frame from promoting values. The host does not fabricate successful frames if the callback never runs,runs twice,or omits begin/end. Every attempted begin is paired with an end,including a reported begin error.

The callback uses fixed stack/native buffers and no allocation,logging,IPC or JS/Python application callback. There is no background acquisition,heartbeat,timer polling or retained sample queue. Native work runs outside the Node event loop in an isolated process. An application can additionally own the connection in a Node module worker. A stopped scheduler does not promise fresh velocity estimates,continuous1kHzsampling,force rendering or HL-context state;SDK errors/unavailable estimates remain explicit. Native clocks/units/layout discrepancies remain as documented in the core guide;no acquisition timestamp,unit conversion or last/current matrix equivalence is synthesized.

## Ownership,deadlines and cleanup

All calls are serialized on the process's main native owner,except the native callback if the SDK dispatches it on a native thread. Python has no `CFUNCTYPE` callback. A private process refuses an already current device handle,opens the explicitly named configuration,and verifies exact serial bytes before accepting it. Serial ownership is reserved in the local JS owner during startup and retained until actual child exit. Cross-worker/process/service ownership requires stage4's server integration or your own external resource coordinator;the local reservation is not a machine-global lock.

One pending request is allowed;competing calls reject `busy` without queuing/prefetching. Defaults:request timeout10000ms(100..300000),close grace2000ms(1..30000),idle native lease60000ms(1000..300000). Abort and deadline retire the session. The bounded reader handles canonical health-wire IPC only. A separate watchdog is armed on parent EOF/close before native initialization,so blocked initialization cannot orphan the host. It may terminate the process;it never calls HDAPI from a watchdog thread or invents a native close acknowledgement. Stdout is reserved for canonical wire;native diagnostics go to drained stderr and are counted rather than retained.

`close()` independently attempts force-disable/readback and `hdDisableDevice`,draining native errors after each void call. `closedPromise` resolves after actual child exit,including idle lease/backend failure. Reports retain `forceOffAcknowledged`,`handleClosed`,`noHandleOpened`,`errors`,`errorsComplete` and `forced`. A rejected callback/frame proof is retained separately as `frameFailure`,including its native errors,callback count and begin/end observations. A killed/crashed process is not an acknowledged device release. The native library remains loaded until process exit;an uncertain callback is never unloaded underneath the SDK. Do not interpret process termination as a verified physical stop or independent hardware acceptance.

## Evidence and limits

Focused checks compile our real Windows64 C++ monitor against the pinned official headers,then dynamically load an original synthetic HDAPI DLL. They cover all49 formats,alternate float accessors,native-thread callbacks,error isolation/LIFO/foreign handles,frame failures,64-entry bounds,opaque strings,negative zero,long widths,serial mismatch,selection/ownership,backpressure,abort/deadlines,blocked initialization/read/close,parent loss,idle leases and actual Node module-worker use. Offline tarball installation verifies concrete type hints without optional backend installation. The synthetic implementation is test-only and not a vendor/device emulator.

Windows compile/FFI/software behavior is exercised;Linux source/profile/LP64 policy is provided but Linux compilation/runtime is not exercised on this laptop. Actual SDK ABI/version compatibility,driver dependencies,stopped-scheduler device behavior,model/firmware/serial support,physical force state and throughput remain **priority1,last**. Wider HDU/QuickHaptics/HL rendering and managed output require separate native execution policies rather than JS callbacks in a servo loop.

Repository proof command,from an initialized MSVC x64 environment:

```sh
node packages/health-codec-node/scripts/check-openhaptics-native.mjs \
  --compiler /absolute/path/to/cl.exe \
  --sdk-include /absolute/path/to/sdk/include \
  --python /absolute/path/to/python.exe \
  --output-dir /absolute/path/to/test-build
```

The proof builds the monitor plus our test-only SDK and runs only the focused OpenHaptics host checks. It requires explicit existing tools and never downloads or executes a vendor binary. Output contains test binaries and must stay outside published package folders.

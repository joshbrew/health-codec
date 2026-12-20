# Teslasuit: optional experimental native bindings

Import `health-codec-node/teslasuit/sdk` for one raw native API. Importing it loads neither Koffi nor a vendor binary. The browser/core package has no dependency on this entry. Install `koffi@3.3.3` explicitly only in a Node deployment that needs it.

This implementation uses an **estimated Windows x64 ABI**, as requested while the approved SDK is unavailable. All 138 public C functions are bound with concrete native method hints from `health-codec/local/teslasuit`. Fourteen record layouts and 49 field offsets assume ordinary MSVC x64 alignment, one-byte C++ bool, four-byte enum/int and eight-byte pointers. The profile is frozen and always reports `vendorValidated:false`. It does not certify vendor packing, compiler flags, binary exports or model compatibility.

## Application or server: start one selected suit

The independently selected `health-codec-node/teslasuit/process` entry supplies a fixed read-only SDK child. It works from an ordinary application main thread **or a server worker**; no custom child module or callback plumbing is required. Only `open`/common `start` forks and loads the SDK.

```js
import { createHealthApi } from 'health-codec/api';
import { teslasuitDevice } from 'health-codec/local/teslasuit';
import { createTeslasuitProcessHost } from 'health-codec-node/teslasuit/process';

// Application-owned values from the actual installed SDK/device,not web-document defaults.
const host = createTeslasuitProcessHost({
  sdk: pinnedSdk,
  host: actualSdkPolicies,
});
const api = createHealthApi({
  suit: teslasuitDevice({
    host,
    sourceId: 'chosen-suit',
    selection: exactDevice,
    expectedSdkVersion: installedVersion,
    streams: { rawPpg: 'owned' },
  }),
});

try {
  const suit = await api.start('suit');
  const ppg = await suit.getPpg(); // Owned native fields,exact BigUint64Array values.
  const status = await suit.command('status'); // Cached core status;no sensor query.
  const native = await host.api.inspect(); // Reserved cached SDK-owner diagnostics.
} finally {
  await api.close();
}
```

`pinnedSdk` contains an absolute `libraryPath`,64-digit `librarySha256` and literal `abiProfile:'estimated-windows-x64'`. `actualSdkPolicies` supplies the three explicit status-code lists described below,plus actual sensor/joint/channel indexes required by the selected families. `exactDevice` contains `{device:{uuid:Uint8Array(16)},productType,deviceSide,serial?}`;`installedVersion` has exact `major,minor,patch,build`. The documentation snapshot is not a substitute for an installed SDK version. Product and side enums are native values;do not derive them from a friendly model name.

Every selected family follows the existing core getters,events and raw/native shapes. No sensor values are normalized into an invented physical unit or epoch. Both the original callback receipt clock and the coordinator delivery clock survive transport. The proxy `.api` offers only `stats()`,`inspect()`,`lastCloseResult` and a transport label. Native pointer handles and raw SDK methods remain available in the explicitly selected in-child SDK/host entries;the stock process proxy deliberately has no actuator RPC.

One ordinary frame is in flight across IPC. The child wire queue defaults to four readings/eight MiB,with four MiB per message;native copies and core queues have independent explicit bounds. A slow callback holds delivery credit instead of spawning concurrent application callbacks. A selected terminal event and coalesced status request use independent lanes. Status reports native queue/drop/copy/late-callback counters without polling the SDK. Child stdout/stderr are drained and counted,never forwarded as application data. No heartbeat,automatic reconnect or sensor polling loop is introduced.

Startup defaults to30s;close to5s;reserved status to2s. Deadlines and byte/count bounds are configurable in `TeslasuitProcessOptions`. Abort waits for late initialization/opening before cleanup. Parent IPC loss triggers bounded child cleanup. A close deadline kills the child and retains uncertainty. Software timers are not hard realtime guarantees.

### Clean software release versus native validation

A clean **process software** receipt requires the exact run/source/session/device/handle,all selected producer groups,successful owned-stop/handle/SDK operations,and observed exit0 without a signal. Process exit ends callback execution in that address space. Its original SDK owner receipt remains under `receipt.process.native`,with `callbacksDrained:false`,`deviceEventCallbackReleased:false`,`forced:true` and `vendorValidated:false` unchanged. The outer receipt can release the software resource lease;it does not assert SDK unregister/quiescence,physical actuator stop or vendor ABI validation. This stock runner never activates output. Failure before any SDK owner attempt can release on a matching empty receipt plus exit0.

Missing/malformed receipts,failed owned stops,unrecognized initialization,forced kills and cleanup timeouts keep ownership quarantined. Exiting with code0 alone cannot clear a failed native stop. A clean close permits a new fork;an uncertain close blocks reuse of that host. Separate host instances/services need application or OS supervision for the same hardware;the per-service key below is not a cross-process system lock.

## Authenticated HTTP/socket setup

```js
import { teslasuitServerModule } from 'health-codec-node/teslasuit/server';
import { startHealthDemoWorker } from 'health-codec-node/server';

const server = await startHealthDemoWorker({
  ...teslasuitServerModule({
    backend: processOptions,
    resourceId: 'studio-suit-domain',
    audience: [{ subject: 'local-owner', targetUserId: 'local-owner' }],
    sourceId: 'chosen-suit',
    selection: exactDevice,
    expectedSdkVersion: installedVersion,
    streams: { rawPpg: 'owned' },
  }),
  ownerId: 'local-owner',
  deviceIds: ['suit'],
  sockets: false,
  timeoutMs: 35000,
});
// Give server.url/server.token only to the intended client;close when finished.
```

Use the same returned module/resource/cleanup settings with `createHealthService({...,authorize})` for your HTTP or socket server. Admit an **exact subject+targetUserId pair** before a worker can create a native child;the common service also rechecks live authorization before every response. Use a stable `resourceId` for all aliases/subjects referring to one SDK/device ownership domain. Keep returned `resourceKeys` and `cleanupTimeoutMs` intact. Core close must exceed child close by at least1s;the default adds2s,then service cleanup adds2s. Configurations without that margin reject before any native load.

The registry ID is `suit`. Only the reserved read-only `status` command is exposed;it includes cached core state,proxy counters and native-owner diagnostics even when ordinary delivery is waiting. Client setup cannot replace the DLL path/hash,code module,UUID,version,sensor selection,audience or output policies. Native addresses and methods never cross the remote API. The remote getters and event stream retain canonical health-wire typed arrays,bigint and IEEE values. Select `sockets:true` only when needed,with the optional WebSocket backend installed.

The runnable [`examples/teslasuit-server.mjs`](../../../examples/teslasuit-server.mjs) accepts an app-owned trusted configuration and an exclusive private session-file destination. Generate that configuration with `encodeHealthWire(config)` from `health-codec/rpc/wire`;its tagged UUID uses the one canonical wire format. The loopback demo uses `local-owner` as both subject and target,HTTP only,and writes its random session credential to the requested file without printing it. Native work begins only when an authenticated client starts `suit`. The app must still use Studio/Control Center for the vendor's actual connection/calibration workflow.

## Reviewed route and remaining gates

| Layer | Selected implementation | Remaining requirement |
| --- | --- | --- |
| Core/browser |14 copied records,138 native method declarations,nine-family common host,typed callbacks/getters and native tools | Actual copied input from your source;browser does not load a native DLL |
| Raw Node SDK |All138 symbols;explicit estimated Windows x64 ABI | Approved SDK headers/binary,packing/status/thread-affinity validation |
| Sensors/owner |Nine copied callback families,selected owned/attached producers,SDK/device/global-event ownership | Vendor callback unregister/drain contract and real model/firmware acceptance |
| Local output |Explicit finite named touch/asset/Glove2-force profiles in the separate output entry | Actual model/electrical/output validation;no remote output in the stock runner |
| Process/server |Fixed read-only fork,canonical data wire,audience/resource admission,reserved status,checked cleanup | Host deployment permissions,OS isolation and cross-service ownership supervision |

Selected estimated software stages1–4/4 are complete. Overall device coverage remains **partial/gated**. No vendor SDK,physical suit or physical output was executed;no claimed live-compatibility expansion or vendor-qualified ABI was inferred from synthetic compiler tests. Other OS/ABI profiles,unpublished model-specific sensors and autonomous output/calibration remain outside this implementation. The original ten SHA-pinned primary source pages and individual source/owner/output manifests remain the authority for the public declarations.

## Minimal explicit load

Run this module in a dedicated `node:child_process.fork` child with IPC. A browser, application main process or worker thread cannot load this entry's SDK. A worker thread would share the native library's process state. Process isolation here follows the managed SDK's documented singleton and the C initialization API's global form; the exact native C singleton contract remains unconfirmed.

```js
// sdk-child.mjs, launched with fork(new URL('./sdk-child.mjs', import.meta.url))
import { loadTeslasuitSdk } from 'health-codec-node/teslasuit/sdk';

const sdk = await loadTeslasuitSdk({
  libraryPath: process.env.TESLASUIT_LIBRARY_PATH,
  librarySha256: process.env.TESLASUIT_LIBRARY_SHA256,
  abiProfile: 'estimated-windows-x64',
});
// Only this explicit call invokes an SDK export; loading itself invokes none.
const version = sdk.api.ts_get_version();
process.send({ version, vendorValidated: sdk.vendorValidated });
process.disconnect();
```

Pin the SHA-256 of a trusted, host-controlled local binary. The file is hashed in streaming chunks before optional FFI loading; no whole-binary buffer is retained. A hash establishes identity, not vendor authenticity. Keep the binary directory and its native dependencies host-controlled: the loader does not protect against a concurrent file replacement or DLL dependency substitution. The OS may execute library initialization code when loading the DLL.

The loader binds every expected export or rejects the load. Concurrent/repeated loads of the same resolved path and digest share one binding. It retains loaded libraries, including a failed partial binding, until the child exits; a partial binding failure is cached to prevent repeated native loads. Restart the child after correcting a partially loaded SDK. It never automatically initializes/uninitializes the SDK, opens a handle, registers callbacks, starts/stops a producer, sends output or unloads a library. Terminating the process is not proof that a physical actuator stopped.

## Exact native I/O

`sdk.api` is the original 138-method `TeslasuitNativeApi` with source notes, parameter directions and prerequisites in editor hints. It is deliberately local; never send native addresses through an HTTP/socket device API.

- All pointers, C strings, opaque containers and callback slots are explicit branded bigint addresses. Null is `0n`. No JavaScript object, string, function, automatic dereference or implicit callback registration is accepted.
- uint64/int64 inputs require bigint in their exact range. Pointer width, signed status/enum inputs, uint8/uint32 and argument counts are checked before C calls. Bool requires boolean; float inputs require finite float32-representable numbers. Native return statuses pass through unchanged.
- Native output memory remains caller-owned. `sdk.types.TsHrv`, for example, is an actual Koffi type name for explicit `alloc`/`decode` use. These are ABI records, not the core owned DTOs. Koffi may decode small native 64-bit integers as numbers; explicitly convert them to bigint before passing the core typed record contract. Copy arrays with their exact counts before their callback ends. The native `TsBiaConfig.channels` field is a pointer; the core DTO instead owns a channel array. Native by-value records,including `ts_emg_set_options`,are checked/copied by their exact fields before marshalling;extra/missing fields,accessors and out-of-width values are rejected.
- Registering a callback requires a native trampoline, retained registration/context and a verified unregister/drain lifetime. The independently selected stream entry below now implements registered sensor callbacks and bounded copies,with deliberately retained trampolines because vendor quiescence remains unverified. Raw API calls stay synchronous;the stream entry uses internal asynchronous registration/start/stop to keep the callback event loop available. A pointer's numeric range does not establish valid memory or lifetime.
- Full raw haptic/force-feedback symbols remain present in `.api`. The separate optional output entry now adds finite named profiles;the raw loader itself performs no setup,calibration or actuation. Its owner and controller are explicit independent selections below.

The existing core [`teslasuitDevice`](../../../../health-codec/docs/haptics/TESLASUIT.md) takes a nine-family host. The independently selected `createTeslasuitHost` below now supplies that host,including estimated SDK/device/global-event ownership. The raw loader stays inert and the stream entry remains usable independently over a borrowed handle.

## SDK owner and common device handle

Inside the dedicated SDK child,compose the existing canonical device with the native host:

```js
import { createHealthApi } from 'health-codec/api';
import { teslasuitDevice } from 'health-codec/local/teslasuit';
import { createTeslasuitHost } from 'health-codec-node/teslasuit/host';

const host = createTeslasuitHost(sdk, actualSdkPolicies);
const api = createHealthApi({
  suit: teslasuitDevice({
    host,
    sourceId: 'selected-suit',
    selection: selectedNativeDevice,
    expectedSdkVersion: installedVersion,
    streams: { ppg: 'owned', rawPpg: 'owned' },
  }),
});

const suit = await api.start('suit');
const heartRate = await suit.getHeartRate();
await api.close();
```

`selectedNativeDevice` is the existing `{device:{uuid:Uint8Array(16)},productType:1|2,deviceSide:0|1|2,serial?}` selection. Use an exact known UUID from the deployment/SDK discovery workflow;this adapter does not pick the first attached suit. `installedVersion` contains all four `major,minor,patch,build` fields. `actualSdkPolicies` requires `exclusiveInitializationStatuses`, `initializedOutputStatuses` and `successfulCommandStatuses`;the synthetic peer uses `[0]` for each,which is not a vendor code certification. Exclusive initialization must exclude an AlreadyInitialized result belonging to another owner. Sensor read selections and limits use `selection` and `streamLimits` from the stream entry.

Native copying and the common wrapper have independent budgets. For larger frames,configure the core definition's `decode.maxArrayLength`, `decode.maxBytes` and `maxBufferedBytes` alongside the host's `streamLimits`;raising the native limit does not silently change core limits. The common decoder defaults to4096 array elements/1MiB;the standalone native copier and full raw `.api` remain available when an application needs a different pipeline.

Creating the host performs no I/O. `api.start` triggers:

1. Exact native version comparison before initialization.
2. Exclusive SDK initialization,optionally with an explicit absolute UTF8 `dataDirectory`.
3. Global device-event registration with the published Enumerate policy1.
4. Bounded complete enumeration and exact UUID matching,followed by device open.
5. Verification of the handle's UUID,product,side and optional expected serial;bounded name/serial copies;then a second enumeration.
6. Selected native callback registration and passive producer startup before resolving the descriptor.

The default enumeration capacity is64,max4096. A larger native count,duplicate UUID,missing target,null handle or changed identity rejects startup and runs owned cleanup. Native name/serial reads stop at NUL with an explicit byte cap(default256,max65536);UTF8 decoding is strict and remains an estimated encoding assumption. Null native strings remain null. SDK data-directory bytes(max4096+NUL) and the immutable16-byte native selection input stay retained until process exit because SDK input-pointer retention is unverified. No full binary,unbounded string or periodic device poll is allocated.

SDK registration/lifecycle calls use the asynchronous FFI lane. Cancellation during initialization/opening waits for its actual completion before closing a late-acquired handle or shutting down an owned initialization. An unrecognized initialization result never causes uninitialization of a potentially external session. This host owns one selected connection per SDK process;another owner is rejected while startup is pending and remains quarantined after an attempted initialization. Use a new dedicated child for another SDK lifetime. The full raw API remains available for application-owned native workflows outside this coordinator;do not mix external SDK ownership with this owner.

Global events copy their UUID inside the callback and filter other devices before forwarding. Attach events have a bounded awaited lane. A selected detach or unknown terminal event bypasses a slow sensor/attach consumer,so the common core caches the exact original event and faults promptly. Invalid callback pointers do not produce a fabricated selected-device event. There is no automatic reconnect. Core envelopes use monotonic coordinator-delivery time;`callbackReceivedMonotonicNs` separately retains the original callback receipt time. Native device timestamps remain unchanged inside `data`.

`suit.api.native` is the original138-method SDK API. `suit.api.connection()` exposes the concrete descriptor,local raw `handle`,`stats()` and `close()` with native owner hints. The raw handle accessor throws once closing begins. Stats retain event/drop/late/failure counts,stream statistics and native lifecycle operations;only actual TsStatusCode returns are labeled `status`,not product/side enum values. These local tools/addresses are not HTTP/socket response objects.

The owner also closes on parent IPC loss. An explicitly attached output controller is cancelled and awaited before passive producer stops,handle close and SDK shutdown. Its identity checks use fresh native UUID/product/side/serial and complete enumeration;only a counter is retained in owner history so repeated cues do not create an unbounded operation log.

Close fences delivery,waits for startup,attempts each owned passive stop once,closes the owned native handle,and uninitializes only an exclusively owned SDK initialization. Startup errors carry a complete core-compatible `closeResult`,including original initialization/command statuses and selected terminal events. Void handle-close/uninitialize completion is software evidence. Every receipt still reports `forced:true,callbacksDrained:false,deviceEventCallbackReleased:false`:vendor quiescence remains unverified,callbacks stay retained,and the core keeps its ownership quarantine. A successful SDK shutdown is not physical output confirmation. No calibration,filter configuration,BIA excitation or actuator output is performed.

Thirty-six focused cases exercise the complete owner and common getters against the original synthetic native DLL:all nine families,identity/enumeration/string failures,unknown initialization,late cancellation,concurrent owners,device-event backpressure/terminal bypass,foreign devices,private UUID snapshots,Unicode data paths,failed producer startup/stops and native callback joins during teardown. This includes a complete native owner rather than a simulated outer JavaScript host;the vendor SDK itself remains unavailable and unexecuted.

## Optional finite output profiles

The output entry is selected separately and requires a real connection from `createTeslasuitHost`. It sends nothing during construction. Configure fixed host profiles,then request one by name:

```js
import { createTeslasuitOutput } from 'health-codec-node/teslasuit/output';

const output = createTeslasuitOutput(suit.api.connection(), {
  maxHoldMs: deploymentLimits.maxHoldMs,
  maxStartMs: deploymentLimits.maxStartMs,
  profiles: {
    feedback: {
      kind: 'touch',
      params: approvedParams,
      channels: approvedChannels,
    },
  },
});
const receipt = await output.run('feedback', {
  holdMs: requestedHoldMs,
  signal,
});
```

Both limits are required positive integer software durations within Node's timer range(1..2147483647ms). They are deployment policy,not medical limits. Up to128 profile names are copied and validated;requests accept only a configured name,`holdMs` and optional cancellation signal. Live parameter,pointer,angle or target overrides are rejected. One controller is allowed per owner lifetime and one cue runs at a time;there is no positive command queue.

| Profile | Fixed host configuration | Native handling |
| --- | --- | --- |
| `touch` | Up to64 unique parameter records with published type1..4 and exact native uint64 values;up to256 unique borrowed Mapping API channel handles. | `create_touch` creates without playing. The controller checks existence,unlooped state and initialized positive duration before `play_playable`. Native duration must fit `holdMs`;cleanup targets only that owned ID. |
| `asset` | Borrowed SDK asset handle and `maximumDurationMs:bigint`. | Creates with looping=false,then verifies actual existence/loop/duration. Duration must fit both the profile maximum and requested hold. No global pause,mute,power,multiplier or player state is changed. |
| `force` | Verified Glove product2;up to64 unique `TsForceFeedbackConfig` records. Native angle is marshalled as float32,hardness as0..100 percent and lock direction as published1..3. | Enables only configured bones;cleanup disables that exact list. The C API supplies no force-duration argument,so the hold deadline is a software watchdog. |

Parameters retain their native SDK units;no amplitude/period/pulse-width/temperature conversion,calibration or clinical range is invented. Borrowed asset/channel handles must stay valid in this SDK lifetime and belong to the deployment's approved device/mapping workflow. The full raw `.api` remains available for other application-owned workflows;do not mix raw actuator changes with this controller's resource ownership.

Native input allocations are lazy,cached per profile and bounded. Values are re-encoded from the immutable host snapshot before every cue because the touch parameter input is non-const;an SDK-written value cannot silently alter the next cue. Allocations stay retained until process exit under the estimated lifetime profile. Receipts contain parameter/configuration values and counts,not borrowed asset/channel memory addresses.

The setup timer cancels pending creation/inspection before activation. Immediately before native play/enable dispatch,the hold deadline is armed;late SDK acknowledgments never extend it. Stop/abort/close cancels immediately,waits for an in-flight positive call to settle,and then attempts its scoped negative operation exactly once. There is no global `stop_player`/`clear_all_playables` fallback that could affect other playables. No timer is active while idle.

Fresh identity verification precedes positive and negative actions. A mismatch prevents a command to the wrong device and produces an unconfirmed result. A creation response with uninitialized output is never read as an ID. Failed creation/inspection/activation,identity uncertainty or failed stop/removal quarantines further positives;the controller offers no automatic reset. `stop()` while idle returns null and preserves the last actual receipt. `close()` fences further runs and returns the last cleanup receipt;owner close/parent loss invokes it before device/SDK teardown.

Each receipt preserves cue/profile/kind,activation intent and SDK acceptance,original uint64 playable ID(including0),local deadline,typed native input/data,all SDK statuses and initialized scalar outputs,identity failure details,and separate stop/remove results. A rejected duration0 or UINT64_MAX remains visible rather than being rounded or discarded. The common core's owned cleanup snapshot preserves the same values. `stats()` retains only the active cue and last receipt;applications own any additional history.

`physicalConfirmation:'not-reported'` and `vendorValidated:false` always remain explicit. A successful API stop is software evidence. JavaScript deadlines are not hard realtime;an unresponsive native call,blocked process or disconnected hardware cannot establish physical cessation. The owner and callback quarantine still apply. This estimated implementation is not a validated electrical,thermal or force-control system.

Forty-two focused synthetic native cases cover all three profile kinds,policy/request guards,caller/native input mutation,buffer reuse,uint64 extrema/ID0,invalid/looping/oversized assets,late positive calls,cancellation,stop/removal failures,identity changes,callback-thread joins,core cleanup and actual parent IPC disconnect. Instrumentation verifies no global player changes and output cleanup before handle/SDK teardown. No vendor SDK or physical output was executed.

## Selected native sensor callbacks

```js
import { startTeslasuitStreams } from 'health-codec-node/teslasuit/streams';

const source = await startTeslasuitStreams(sdk, {
  device: openedNativeHandle,
  streams: { ppg: 'owned', hrv: 'owned', rawPpg: 'owned' },
  initializedOutputStatuses: actualSdkOutputStatuses,
  successfulCommandStatuses: actualSdkCommandStatuses,
  onFrame: (frame) => applicationPipeline.push(frame),
});
const cleanup = await source.close();
```

`onFrame` receives a discriminated `{kind,data,sequence,receivedMonotonicNs,nativeCalls}` union for the selected families only. `data` reuses the canonical core `TeslasuitStreamData` types. All callback getters run synchronously before returning the native frame to the SDK. The queued frame owns its records and sample arrays;no native address escapes. Applications receive frames later,one at a time,and returned promises supply delivery credit. Library admission includes the currently awaited application callback;application-retained references remain application-owned.

| Family | Data copied | Producer ownership |
| --- | --- | --- |
| `mocapSensors` | Explicit sensor indexes;quaternions,accel/gyro/magnetometer/linear acceleration and exact native timestamp. | Shared `mocap`. |
| `mocapSkeleton` | Explicit bone and biomechanical indexes;poses,angles and original signed foot-contact flags. | Shared `mocap`. |
| `ppg` | Native node count/indexes,heart rate,independent measurement validity and exact timestamp. | Shared `ppg`. |
| `hrv` | Complete native `TsHrv` record. | Shared `ppg`. |
| `rawPpg` | Four native uint64 optical channels,source sample count and timestamp. | Separate `rawPpg`. |
| `emg` | Frame options,native nodes/counts,explicit per-node channel IDs,signed int64 sample arrays and independently sized timestamps. | Separate `emg`. |
| `bia` | Native channel IDs,frequency lists including repeats,and original signed-int complex components. | Attach only;never starts excitation. |
| `currentFeedback` | Native node/channel IDs and original uint32 values. | Separate observation producer. |
| `forcePositions` | Explicit joint indexes and original flexion/abduction values. | Separate observation producer;never enables or locks a joint. |

For selected motion/force families,provide their explicit `selection` index arrays;there is no guessed full-body enumeration. EMG requires `selection.emgChannelIndexesByNode`,for example `{7:[9]}` for one known channel on node7. Each observed node's full list must match its native channel count. The public C API has no EMG channel-index enumeration getter,so this route does not assume channels start at zero. Native methods stay available through `.api` for source-specific choices.

`owned` starts/stops that passive producer;`attached` only registers the bridge's callbacks and never stops the producer. Paired mocap families and paired PPG/HRV must agree on ownership and start/stop only once. The caller must own the selected callback slots,including when attaching to a producer;the bridge cannot inspect or restore a callback installed outside it. No calibration,filter/sampling configuration,actuator output,SDK initialization/open/close/uninitialize or global device-event callback is invoked.

Output and command status policies are required explicitly. The web documentation names statuses without establishing all their numeric values. Tests use synthetic code0;the implementation does not declare that code universal. Only configured initialized-output statuses permit reading out memory. Other getter statuses remain verbatim with `available:false,value:null`. A failed count/size prerequisite rejects that whole frame with the original getter/status in diagnostics;it never fabricates a result for a dependent getter that was not called. Zero counts,zero values,false validity,signed/unsigned64-bit extrema,negative zero and repeated BIA frequencies remain intact.

Default bounds are one reused4MiB native arena,65536 elements per native array/count,1024 getters per callback,and8 queued/in-flight frames with16MiB admission charge. Limits are configurable. The charge is native arena bytes used+256+64 per getter,not exact JS heap usage. Oversize/over-budget or reentrant frames are rejected whole;queue exhaustion drops new frames before getter work when already full. `stats()` exposes exact drop/failure/late-callback counters and the last diagnostic. Diagnostics coalesce to one pending application handler;slow diagnostic consumers cannot grow an unbounded promise queue.

Registration,start and stop run through Koffi's asynchronous FFI lane;callbacks and their getters run on this dedicated child's JS thread. This lets a native call wait for a callback thread without blocking the JS loop needed to service that callback. It does not certify that an unknown vendor build permits every cross-thread getter call. Do not synchronously join a callback-producing native thread through the raw API.

`close()` is idempotent. It fences delivery immediately,awaits an in-progress startup before issuing stops,and attempts each owned producer's stop exactly once,including a failed/late start. Attached producers are untouched. It does not await an application callback,so it can be called from `onFrame` without a circular wait. Startup errors carry `closeResult`;raw command statuses and accepted flags are preserved.

The vendor docs do not establish that setting a callback to NULL unregisters it or that a successful stop drains callbacks. Therefore close deliberately reports `callbacksDrained:false`,retains registered trampolines and the handle lease until process exit,and ignores late native callbacks before touching freed copy memory. The stream entry does not close the borrowed handle or uninitialize the SDK. Its receipt is **not** a confirmed core `TeslasuitNativeClose`. The separate owner above composes producer/output receipts with handle/SDK teardown;verified quiescence remains gated.

## Setup and validation remaining

The [Studio installer](https://documentation.teslasuit.io/docs/software/studio/install) requires an approved developer account. Its bundle includes Control Center, Studio and APIs; Control Center owns actual connection and calibration. The [managed setup](https://documentation.teslasuit.io/docs/apis/csharp/introduction/getting-started) documents SDK 2.5.1+, hardware 4.5+ and its single-instance constraint. No SDK was downloaded, redistributed or executed here.

Before vendor use, compare installed headers/compiler packing, all record sizes/offsets, typedef/enum widths, exports and callback conventions; then establish callback quiescence, device/SDK shutdown and physical output ownership. The current synthetic peer proves internal agreement with an ordinary x64 compiler, not agreement with Teslasuit.

Developer checks, from the repository root in PowerShell:

```powershell
& ./packages/health-codec-node/scripts/build-teslasuit-fixture.ps1 -ProcessFixtures
node ./packages/health-codec-node/scripts/check-teslasuit-sdk.mjs
node ./packages/health-codec-node/scripts/check-teslasuit-streams.mjs
node ./packages/health-codec-node/scripts/check-teslasuit-host.mjs
node ./packages/health-codec-node/scripts/check-teslasuit-output.mjs
node ./packages/health-codec-node/scripts/check-teslasuit-process.mjs
```

The original C++ fixture uses no vendor headers/code or hardware. Checks cover all 138 bindings, 14 compiler sizes, 49 offsets, exact pointer and signed/unsigned 64-bit extrema, negative zero, no automatic SDK exports, load coalescing, hash/process checks and 19 rejected argument cases. Without the explicit fixture environment, native tests report skips rather than silently testing a real installed SDK. Test sources and compiled artifacts are excluded from the published package.

The stream suite adds33 focused cases using actual native C++ callbacks across all nine families,including foreign threads and native registration/start/stop that join a callback thread. It covers abort/late-start ordering,failed registration/start/stop,consumer/diagnostic backpressure,arena/call/count/queue bounds,late retained callbacks,by-value EMG records,and full callback data through the core common getters under a simulated outer identity host. These are synthetic native tests,not execution of the approved Teslasuit SDK.

The process suite adds18 focused cases over the fixed package runner:main/server-worker bootstrap,all nine typed families,held-consumer diagnostics,terminal priority,late initialization,hash failure,process-exit receipts,bad-stop/kill quarantine,exact audience/resource exclusion,live egress authorization,actual HTTP/socket workers,parent IPC loss and unknown-output-RPC rejection. The offline tarball/type proof imports every Teslasuit entry with no optional peer installed and checks actionable missing-Koffi failure before owner acquisition. No vendor SDK/device is substituted for the original synthetic fixture.

# Actronika supplied-host device, finite tools and authenticated server

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/ACTRONIKA.md) · [API reference and types](#api-reference-and-types)

**Check the vest status and receive playback events.** Provide a connection to the Skinetic host that controls the vest.

**External resources** · [Skinetic example](https://gitlab.com/skinetic/examples/mod-template/-/blob/128ecff0e2437643dcf7293338ac7d73970f402e/Skinetic/SkineticSDK.cs)

<details>
<summary>Supported formats and testing limits</summary>

Supplied Skinetic host → common handle and worker server

Simulated-host lifecycle and finite tools checked. Native loader contract and physical output remain gated.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read events once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops) · [Try a command](#device-commands)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

### Events · App-supplied data · `actronikaDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/ACTRONIKA.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `host`, `sourceId`, `selection`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { actronikaDevice } from 'health-codec/local/actronika';

export async function runSensor({ options }) {
  const sensor = actronikaDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getEvents();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `events`. Look for `recordType`, `scope`, `record`. The connection closes after the read.

To try profile or device status, change `device.getEvents()` to `device.getProfile()` in the task. Look under `result.data.profile`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `recordType`, `scope`, `record`, `sequence`, `receivedMonotonicNs` |
| Profile or device status | `device.getProfile()` | — | `result.data.profile` | See format below |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('status')` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.recordType, data?.scope);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('events')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 4) {
      await saveBatch(pending.splice(0));
    }
    if (++count === 10) break;
  }
} finally {
  if (pending.length) await saveBatch(pending.splice(0));
}
~~~

#### Handle events and stops

Select `'events'` to receive the driver’s event data when enabled. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('events', {
  onData(data, reading) {
    console.log(reading.receivedTimeMs, data);
    return ++count < 10;
  },
  onError(error) {
    console.error(error);
  },
  onStop(end) {
    console.log(end.reason);
  },
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Device commands

Request `status` through the shared command API.

~~~js
const response = await device.command('status');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `actronikaDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[Full setup,records/effects,status,server ownership and remaining native gate](../../../docs/haptics/ACTRONIKA.md).

integration.json owns protocol/common-handle pointers. types.ts/schema.ts/catalog.ts/reader.ts own SDK1.6.1 declarations and copied records. device-types.ts/device.ts own the canonical passive host/profile/events and reserved read-only status command. effect-types.ts/effects.ts own finite controls over six supplied synchronous tools. native-source.json records the independent native ABI/lifetime gate. Optional server code lives in health-codec-node/src/integrations/actronika and reuses the generic authenticated worker service and canonical wire.

Stages1,2,4 are implemented for the supplied-host route;stage3 finite controls are implemented,native SDK loader documentation-gated. SDK-global logs require explicit host acquisition plus exact server subject/target audience. Native tools/output remain local;terminal status and original data remain readable after acquisition failure until common disconnect. Failed/forced cleanup retains resource quarantine. No SDK/binary/FFI or physical-output claim. Next candidate:Teslasuit;actual hardware/account acceptance remains priority1,last.

<!-- generated driver guide -->

## Actronika Skinetic coverage

Priority 10, Actronika stages1, 2 and 4/4 are implemented for the explicitly supplied-host route:43 native declarations (14 experimental), six enum groups, 28 status categories, seven copied-record shapes/40 fields, a typed passive `actronikaDevice`, reserved read-only status and an optional authenticated worker-server registry. Stage 3's finite effect controller is implemented; the automatic native SDK loader remains documentation-gated. Imports and construction start no SDK, radio, audio source, worker or output; common `start()` invokes only the selected host. The selected wearable device routes remain5/9 complete; Actronika's overall native route stays partial-gated. Next candidate:Teslasuit.

## Use copied SDK records

```ts
import { decodeActronikaRecord } from 'health-codec/local/actronika';

// copiedDeviceInfo comes from an explicitly owned native bridge,archive or test fixture.
const result = decodeActronikaRecord('DeviceInfo', copiedDeviceInfo);
const serial = result.data.serialNumber;
const source = result.raw.value; // Same owned tree as data,including unknown extensions.
```

The input is an already copied JavaScript DTO, not a pointer, native struct buffer, Bluetooth/HID/WiFi packet,.spn document or JSON text. `raw.contractVersion:'1.6.1'` identifies the reviewed schema; it does not detect an installed SDK. `ActronikaRecords` and the generic decoder preserve the selected record's editor hints. Unknown native enum/status integers stay representable. No sensor measurements or medical interpretation are inferred from this haptic output SDK.

| Copied record | Fields |
| --- | --- |
| `DeviceInfo` | signed `outputType`, uint32 `serialNumber`, signed `deviceType`, nullable copied `deviceVersion` |
| `DeviceInfoList` | ordered `DeviceInfo[]`; the same serial may appear under different transports and is not deduplicated |
| `EffectProperties` | all 18 source fields:priority, volume, speed, repeatCount, repeatDelay, playAtTime, maxDuration, effectBoost, overridePatternBoost, height, heading, tilting, and six inversion/addition flags |
| `ExpAudioSettings` | nullable `deviceName`/`audioAPI`; signed `sampleRate`, `bufferSize`, `nbStreamChannel`; `suggestedLatency` |
| `CAudioSettings` | same names, but native `sampleRate` and `bufferSize` are uint32 in the pinned interop struct |
| `ConnectionCallback` | `state`, `error`, `serialNumber`; the copied public callback has no timestamp |
| `LogCallback` | `level`, nullable `scope` and `message`; explicit data only, no automatic logging |

The nullable strings preserve potential interop nulls rather than inserting labels or default versions. The unknown device enum is signed-1; the unavailable serial sentinel is uint32 `0xFFFFFFFF`. They remain distinct. `outputType` values name SDK transports; they do not supply a portable browser Bluetooth protocol. Actual native CDeviceInfo list links are cataloged as opaque addresses and excluded from the copied-record decoder.

One internal owned-data engine is shared with HaptX. It copies source views before native memory can be reused, freezes plain records/arrays, and retains mutable owned typed arrays. Unknown fields, selected view bytes, bigint values, NaN, infinities and signed zeros survive. It does not round JavaScript numbers to float32, clamp physical ranges, coerce booleans, add defaults or manufacture timestamps. Class-backed values, getters, symbol/unsafe keys, sparse/custom arrays, cycles, shared/detached views and unsupported executable data reject. Diagnostic errors contain only `input`, `format` or `capacity`, not source/log text.

`ActronikaDecodeOptions` controls logical bytes (default 1 MiB, max 16 MiB), values (65536, max 1000000), depth (32, max 64) and array/view length (4096, max 65536). All bounds are positive integers and include unknown metadata. They describe software accounting, not device capacity or measured heap usage. The private engine is emitted once for selected codecs; no HaptX device or other integration is imported by Actronika.

## Native declarations and editor hints

```ts
import { actronikaSdkFunctions } from 'health-codec/local/actronika/catalog';
import type { ActronikaSdkApi } from 'health-codec/local/actronika';

const declaration = actronikaSdkFunctions.ski_playEffect;
// declaration.parameters describes the original native argument names/types.
// ActronikaSdkApi describes an actual future/injected native provider;there is no SDK instance here.
```

The catalog is a separate import so a copied-record consumer need not include all 43 native signatures. Every declaration includes its return type, parameter list, experimental flag and observed calling-convention annotation. The type-only `ActronikaSdkApi` exposes the original `ski_*` names with detailed JSDoc. Native pointers are opaque branded addresses and by-reference outputs use local mutable `ActronikaNativeRef<T>` slots. These declarations provide hints, not an FFI implementation, portable ABI, callable stub or serialized pointer format.

| Family | Native declarations covered |
| --- | --- |
| Instance/identity | serial formatting, create/free instance, SDK/device version, serial as integer/string, device type |
| Discovery/connection | scan/start/status/list head, connect/disconnect/status, connection callback |
| Rendering introspection/configuration | global boost get/set, load pattern JSON, unload, pattern boost, accumulation setup/erase |
| Effect lifecycle | play, stop/fade, effect state, pause/resume/stop all |
| Diagnostics | SDK-wide log callback; 28 observed return/status categories |
| Experimental firmware | explicit backend switch; no automatic compatibility mode |
| Experimental audio/ASH | ASH-to-device, audio output, ASH-to-audio, volume/preset get/set, preset names, output/loopback device names, API names, device limits and supported sample-rate queries |

Native integer return statuses remain separate from pointer/count/ref outputs. The pinned managed helpers sometimes hide failures as empty arrays, prepend sentinel API names, or ignore a return status. Those transformations are documented in hints and are not reproduced as raw native results. Callback registration is also different in scope:connection callbacks carry instance userData, while the log callback is SDK-wide. A host must own both correctly and keep native trampolines alive until callback quiescence is confirmed.

## Source/version and setup boundaries

The primary reference is the vendor's public [Mod Template wrapper at 128ecff0](https://gitlab.com/skinetic/examples/mod-template/-/blob/128ecff0e2437643dcf7293338ac7d73970f402e/Skinetic/SkineticSDK.cs). Its [README](https://gitlab.com/skinetic/examples/mod-template/-/blob/128ecff0e2437643dcf7293338ac7d73970f402e/Readme.md) selects SDK1.6.1. [source.json](source.json) pins the commit and fetched file hashes; no build downloads those references. The example is a Windows/MelonLoader wrapper, not validation of every SDK platform.

Search-indexed [SDK1.6.0 setup documentation](https://unitouch.actronika.com/SDK/intro/) also describes Linux USB rules, Windows VC++ runtime, macOS Bluetooth tooling, Android packaging and experimental audio limitations. Direct DNS resolution of that documentation host failed during this audit, so it is supplementary indexed material rather than fetched1.6.1 header evidence. Its firmware guidance and the pinned README differ:the README says Vest1.2.1+, while the indexed setup says the default backend requires firmware1.3.0+ and older/HSD devices need an explicit experimental backend. No automatic backend or firmware choice is made here.

The source distinguishes Skinetic Vest and HSD mk.II device enums; experimental audio presets additionally name custom, Skinetic, HSD mk.I, mk.II andHSD0 configurations. A preset is not a connected-device compatibility test. USB/Bluetooth/WiFi support stays inside the host-selected vendor SDK until actual transport contracts are available. No HID report descriptor, GATT UUID, WiFi packet layout, actuator count, body layout or SPN schema is invented from those enums.

Three interop structs declare Pack8 and both native callback delegates specify Cdecl; most imported functions leave the calling convention unspecified. Actual vendor headers/runtime are still required to establish pointer/boolean widths, encoding, memory ownership, structure offsets, callback threading/quiescence and cross-platform ABI behavior. Managed text uses LPStr/PtrToStringAnsi while comments discuss UTF-8; this layer accepts copied strings and makes no native encoding assumption. The SDK binary was not downloaded or executed.

The vendor example is LGPL3; the SDK itself has separate commercial/non-commercial terms. This package independently represents functional field/signature contracts and redistributes no vendor wrapper implementation, comments, SDK binary, pattern assets or license PDF. A native host must obtain and use its SDK under the applicable vendor terms. See [NOTICE](NOTICE).

## Playback and next steps

Decoding `EffectProperties` does not authorize haptic playback. Zero repeatCount/maxDuration can describe unbounded rendering; unloading a pattern does not necessarily stop its instances; an invalid effect may report the stopped state; and a native stop status alone is not physical stop confirmation. Global boost, per-effect boost, pattern volume, ASH volume and native audio stream settings remain separate quantities. Transform/addition fields are preserved without applying layout assumptions or extra rendering work.

1. ✅ Source/version/model/functional contract inventory, pure record validator and typed native declaration catalog.
2. ✅ Passive common host with pinned serial/output/model, profile/events, SDK-global log opt-in, callback credits and checked native cleanup ownership.
3. Optional isolated native SDK backend and finite effect/control policy after ABI/lifetime requirements are established. Audio/ASH must be explicitly selected, not opened as a side effect of introspection.
4. Final source/worker/server/package review.

SDK/platform/model/firmware/transport and physical acceptance stays priority 1, last. No current stage is counted as a completed wearable device route until the common/native lifecycle and final review are complete.

## Common device workflow

```ts
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { actronikaDevice, actronikaSdkEnums } from 'health-codec/local/actronika';
import { host } from './my-actronika-host.mjs'; // Explicit native provider;SDK backend is a later stage.

const api = createHealthApi({
  vest: actronikaDevice({
    host,
    sourceId: 'workstation-sdk',
    selection: {
      serialNumber: configuredSerial,
      outputType: 2,
      deviceType: actronikaSdkEnums.DeviceType.E_SKINETICVEST,
    },
  }),
});

const vest = await api.start('vest');
const profile = await vest.getProfile();
await consumeHealthStream(vest.stream('events'), async (reading) => {
  if (reading.status === 'ok') await handleEvent(reading.data.events);
  return false; // One callback for this example;omit to keep consuming.
});
await api.close();
const cleanup = vest.api.lastCloseResult; // Inspect cleanup?.forced.
```

The serial comes from the application's deliberate selection. Common setup rejects first-found0, unavailable0xFFFFFFFF, auto-detect transport0 and unknown model-1. Choose SDK Bluetooth1, USB2 or WiFi3 and the exact expected model; an optional `selection.deviceVersion` pins the original firmware string. No scan, pairing, audio selection or firmware/backend switch occurs implicitly. Expected SDK version is the reviewed1.6.1 contract. The original model/firmware compatibility limits still apply; matching a descriptor is not physical certification.

| Common/native handle | Behavior |
| --- | --- |
| `start()` / `setup()` | Open only the factory-selected host/device; optional `{signal}` cancels startup and cannot replace selection/source settings |
| `getProfile()` | Cached verified startup descriptor, including actual SDK instance/device information and host extensions; no hidden SDK getter polling |
| `getEvents()` / `stream('events')` | Owned connection callbacks and explicitly enabled SDK-global logs, with full native record and source envelope |
| `.api.native` | Exact original host API object and source-specific editor hints; common reads never invoke its rendering controls |
| `.api.connection()` | Original typed native connection, including extra provider methods; manual native close requires disconnecting the common handle too |
| `.api.stats()` | Queue/credit counts, validated callbacks, last sequence/receipt clock; no log text or sensor payload logging |
| `.api.lastConnectionEvent` | Latest identity-checked connection callback, including terminal state/error; one bounded snapshot, no history/log cache |
| `.api.lastCloseResult` | Checked scoped native receipt or explicit unconfirmed cleanup, always with a top-level `forced` flag |
| `.api.lastFailure` | Sanitized source/identity/schema/capacity/lifecycle cause; ordinary successful close does not manufacture a failure |
| `command('status')` | Read-only cached acquisition diagnostics, including original terminal connection data and checked cleanup; reserved independently of pending event reads, with no SDK call or log history |

`logs` defaults false. A literal default/false definition exposes connection-only event hints; `logs:true` adds the log variant. Provider-specific descriptor, event and native close fields keep their concrete hints, including through status and a type-only `RemoteHealthApi` schema. The worker-server route below accepts an explicitly supplied provider; it exposes no output commands. Unrelated generic sensor getters return `unsupported`.

## Supplying an Actronika host

`ActronikaHost<Connection,Api,Event>` is an authored health-codec provider contract, not a claim that the vendor SDK exposes these JavaScript methods. The host supplies an own-data `api` object and an own/prototype data method `open(request,callbacks,lifetimeSignal)`. Factory inspection never invokes `api`/`open` getters, and the captured open method keeps its original receiver. Startup/native paths and any privileged configuration belong inside that explicitly supplied host.

The immutable open request contains `{sourceId,selection,expectedSdkVersion:'1.6.1',logs}`. The provider owns its native instance and confirms actual SDK version, serial, output, model, optional firmware and connected state before returning. Its original connection exposes an own-data `descriptor`, a boolean `closed` state and idempotent `close()` method. Descriptor/close accessors are rejected without executing them. The descriptor contains:

```ts
const sessionInfo = {
  sourceId,
  sessionId,
  sdkVersion: '1.6.1',
  instanceId,
  device: { outputType, serialNumber, deviceType, deviceVersion },
  connectionState: 0,
  logs,
};
```

`sessionId` is a unique forwarding/acquisition lifetime; `instanceId` is the actual nonnegative native SDK ID. Neither is patient identity or authentication. Native source callbacks must be copied/bounded by the provider before thread-owned memory is reused. The common wrapper then snapshots the entire supplied event once and validates its already owned `record` subtree without another copy:

```ts
// Connection callback:
const connectionEvent = {
  sourceId,
  sessionId,
  sequence,
  receivedMonotonicNs,
  recordType: 'ConnectionCallback',
  scope: 'device',
  record: { state, error, serialNumber },
};
// Explicitly enabled log callback:
const logEvent = {
  sourceId,
  sessionId,
  sequence,
  receivedMonotonicNs,
  recordType: 'LogCallback',
  scope: 'sdk-global',
  record: { level, scope, message },
};
```

The inner `record.scope` is the original SDK log namespace. The outer scope deliberately says SDK-global:the native log callback does not identify a device. `sessionId` scopes forwarding ownership, not the originating device of every log. Enable logs only when the host can own and authorize that SDK-wide stream; separate owners may require isolated SDK runtimes. No log file is selected and no text is printed/persisted automatically. Even when two native instances exist, an SDK-global log registration requires provider-level ownership; per-host JavaScript markers do not establish that lock across unrelated host objects/processes.

Every event has a positive strictly increasing safe-integer sequence across all selected callback kinds and a nondecreasing host bigint receipt clock0..uint64max. Native connection/log callbacks have no source timestamp; unknown source clock extensions are retained without becoming the receipt clock. The scope/source/session, connection serial, record shape and ordering gates run before delivery. A log callback with logs disabled or device scope is a source-identity violation.

Any non-connected state, reconnecting/unknown state, or nonzero connection error ends the source immediately. It does not wait for a consumer before shutting down native ownership or automatically reconnecting. Queue teardown may discard that terminal callback; its full identity-checked record remains available through `.api.lastConnectionEvent` and `command('status')`. Status is available after successful common setup until common disconnect/session close; source failure does not turn cached startup readiness into a claim that acquisition is still running. Inspect `status.data.closed`. The cached profile is startup information, not a live connection poll. Failed startup has no ready common command context; the server instead observes its cleanup receipt and quarantines unconfirmed ownership.

Call `callbacks.fail()` on native loss/fault; changing `connection.closed` alone cannot wake a waiting consumer. The lifetime signal covers setup and acquisition. The caller's optional startup signal detaches after readiness, so aborting a completed startup request does not become an accidental permanent disconnect subscription.

## Credits and cleanup ownership

Use one common consumer per native lifetime. Await `callbacks.push()` in a pausable producer; an unpausable native callback thread needs its own bounded copied queue and must observe rejection through `callbacks.fail()`. Do not await an initial callback's delivery credit before resolving open:consumption begins only after descriptor verification. Valid early callbacks may queue but cannot fabricate readiness. Count/byte overflow is terminal, with no silent coalescing or dropping policy. Application callbacks can use the existing awaited `consumeHealthStream` helper.

`maxBufferedReadings` defaults 4, max 64, including a held consumer reading. `maxBufferedBytes` defaults 1 MiB, max 64 MiB. Per-envelope `decode` bounds are independent and cover unknown fields. The latest connection-event cache holds at most one bounded snapshot outside queue accounting; when that frame is delivered/cache-selected it shares the same owned object. Logs have no separate cache/history. There is no background getter polling, fanout, persistence or idle timer. Source read/setup/stream budgets are supplied by the existing coordinator.

The provider's `close()` returns this scoped authored receipt:

```ts
{
  (sourceId,
    sessionId,
    serialNumber,
    outputType,
    instanceId,
    callbacksDrained,
    disconnected,
    sdkReleased,
    ownedLogCallbackReleased,
    forced);
}
```

A clean receipt matches this source/session/serial/output and the known SDK instance, has all four release booleans true, and has `forced:false`. A null instance ID is accepted only for failed startup that never obtained an instance. Release only the SDK-global callback owned by this host; when none was acquired, `ownedLogCallbackReleased:true` reports that no owned callback remains. Preserve extra native receipt fields. These booleans are the host's observations, not new vendor SDK return values or physical stop confirmation. The vendor's void free call or integer stop result alone cannot certify callback quiescence.

Common `closeTimeoutMs` defaults 5000, max 30000 and bounds receipt waiting. Missing, malformed, rejected or timed-out cleanup remains unconfirmed/forced; reuse cannot erase that uncertainty. Same-host concurrent definitions are excluded before a second native open. Only an actual checked clean receipt releases the marker. Late open is cleaned even after cancellation/deadline or a malformed returned descriptor; late genuine cleanup can update the receipt and permit reuse. Old callbacks/source contexts cannot read or affect a reopened common generation. Open errors may carry an own-data `closeResult`; a getter is never invoked as release evidence.

These are in-process host-object markers, not SDK-global, OS or distributed locks. The provider owns native thread quiescence, global callbacks, SDK memory and any separately invoked native output. Common reads issue no playback, stop-all, boost, pattern or audio command. The optional finite controller below supervises explicitly supplied effect tools; there is still no automatic native backend or remote/common output command.

Stage 2's29 lifecycle checks and the 17 record checks pass with simulated injected hosts. Browser module workers, strict native/provider/remote hints, and core-only offline Node/module-worker installs exercise the same public handle. No actual SDK, radio/audio device or physical output was loaded by these checks.

## Finite effects over an owned native host

```ts
import { createActronikaEffectController } from 'health-codec/local/actronika';

// The application's native provider owns nativeLifetime and the acquired instance.
// vest.api.native must supply the six synchronous SDK tools listed below.
const effects = createActronikaEffectController({
  sdk: vest.api.native,
  connection: vest.api.connection(),
  signal: nativeLifetime.signal,
});
const playing = effects.play({
  patternId: loadedPatternId,
  properties: { ...configuredEffect, maxDuration: 1 }, // Full18-field native shape.
});
const receipt = await playing.done; // Or playing.stop() for an immediate stop request.
effects.close(); // Stop pending owned effects before closing/releasing the native instance.
```

The controller requires the host's actual acquisition lifetime signal. Abort it on source loss and before freeing or replacing the instance. A provider can own this helper internally so the application only uses its native tools; its close path must run `effects.close()` before native disconnect/free. After independently verified native cleanup, a forced controller can release its marker with `effects.releaseAfterNativeClose(nativeReceipt)`. Passing a common startup-request signal instead of the native lifetime would leave source loss unsupervised.

Construction validates configuration and copies the acquired descriptor but calls no SDK tool. `play()` uses captured data methods with the original SDK receiver: `ski_getSkineticSerialNumber`, `ski_getSkineticType`, `ski_connectionStatus`, `ski_playEffect`, `ski_stopEffect`, and `ski_effectState`. Synchronous methods are the pinned interface; an async worker RPC proxy is not this interface. Run the controller and blocking native binding together in an explicitly selected worker/process. No FFI module, SDK binary, worker, child process or runtime download is imported or started by this helper.

Each play/stop checks the original source/session/instance/model/firmware/transport descriptor, current native serial/model and connected status. A changed source never receives a stop using another device's effect ID. `.api` and `.connection` retain the exact supplied objects and concrete editor hints; captured method references prevent later method replacement from silently changing the controller. No discovery, pattern loading/unloading, SPN parsing, global stop, pause/resume, boost, experimental firmware or audio command is implicit.

Commands require all 18 `ActronikaEffectProperties` fields. Unknown keys, accessors, missing fields, nonfinite numbers, float32 overflow and wrong boolean types reject before I/O. Priority is 1..10, volume0..250, speed0.01..100, repeatCount0..int32max, repeatDelay nonnegative, effectBoost-100..100 and height-1..1. Heading/tilt retain any finite float32-representable angle rather than being wrapped. `playAtTime` is nonnegative and less than the duration after float32 conversion. `repeatCount:0` may repeat within the required finite cap. No values are clamped/defaulted/coerced; the frozen owned properties preserve the submitted JavaScript values, including signed zeros. Native float32 marshalling may round them.

`maxDuration` is positive and at most `maxDurationSeconds` (default 30, max 300 seconds), and the float32 duration must also be positive and within that policy. For example, a0.1-second policy rejects a0.1-second request because its float32 representation slightly exceeds0.1; select an appropriate policy cap. Concurrent effects are bounded by `maxEffects` (default 4, max 32), with no queued command backlog. Each active effect uses one deadline timer and optional abort listener; there is no background status polling or completed-effect history. The host deadline includes upward millisecond/float32 rounding and requests `ski_stopEffect(instance,effect,0)`. Timers are best effort if the event loop/native call blocks; the native `maxDuration` is the independent SDK duration cap, not a physical stop guarantee.

`play()` returns the positive native effect ID, full owned properties, and exact source/session/instance/serial/transport scope. `playing.stop()` is idempotent; `playing.done` resolves to the same receipt after manual stop, deadline, cancellation, source shutdown or controller close. A stopped handle never sends another command if its native effect ID is later reused. Duplicate IDs while active or an unknown/throwing play outcome make ownership uncertain and close known effects. Capacity refusal and pre-aborted requests perform no SDK I/O. A valid negative play return is preserved on `ActronikaEffectError.nativeStatus`, with no invented effect ID or raw native exception text.

Every stop retains signed `native.stopStatus` and `native.state` (null when unavailable), its reason and original properties. Status 0 plus state-1 is labeled `sdk-reported-stopped`; all other outcomes are `unconfirmed`/`forced`. The SDK reports stopped for invalid IDs too, so this observation relies on exclusive native instance/ID ownership and never certifies physical cessation. There is no follow-up polling or automatic retry. Other pending effects are still attempted when one stop fails. All receipts explicitly set `physicalStopConfirmed:false`.

The controller reserves the same SDK object/native instance ID on first play. Close releases that in-process marker only when owned output is reported stopped and no unknown play/stop remains. Failed/unknown ownership stays quarantined until a matching native close receipt reports all four callback/disconnect/SDK/log releases, `forced:false` and the exact source/session/instance/serial/transport. This is provider evidence, not authentication or a new vendor API. Distinct API wrappers, other processes and direct `.api` calls can bypass JavaScript ownership; applications/providers must supervise those paths.

Native callbacks may reenter cancellation/close while a synchronous play/stop is in progress. A provisional close receipt remains forced and the marker stays owned until the call returns; any returned ID is stopped before final release. `lastCloseResult` then records the final receipt. An already returned provisional receipt remains an immutable snapshot. One controller retains at most its bounded active/closing effect set; completed handles retain their own receipts without a controller history.

The 28 focused effect tests exercise finite output, strict native I/O, identity drift, reused IDs, source cancellation, stop failures, quarantine and reentrant cleanup. Strict concrete native hints, actual browser module workers and offline core-only Node/module-worker installs run the same simulated-SDK flow. Codec-only, passive-only and effect-only bundles discard unselected acquisition/control code; core still has zero runtime dependencies.

## Native loader gate and next stage

[native-source.json](native-source.json) records stage 3 as partial-gated:finite controls are implemented, while a native SDK loader needs matching1.6.1 headers/platform SDK and documented ABI/string/pointer/callback-release requirements. The reviewed managed declarations alone do not establish those contracts. The separately indexed [vendor setup page](https://unitouch.actronika.com/SDK/intro/) describes1.6.0 platform and firmware prerequisites; it cannot validate1.6.1 native lifetime behavior. No SDK binary or original wrapper implementation is redistributed.

Stage 4's selected source/worker/server review is implemented below. Native loading/physical output remain unavailable through this package until the explicit native contracts are supplied; hardware/runtime acceptance remains priority 1, last. The next wearable candidate is Teslasuit; this native loader gate stays open independently.

## Worker server and terminal diagnostics

```ts
import { actronikaServerModule } from 'health-codec-node/actronika/server';
import { startHealthDemoWorker } from 'health-codec-node/server';

const registry = actronikaServerModule({
  providerModule: new URL('./my-actronika-host.mjs', import.meta.url).href,
  resourceId: 'workstation-skinetic-sdk',
  sourceId: 'owned-sdk',
  selection: {
    serialNumber: configuredSerial,
    outputType: 2,
    deviceType: 17826049,
  },
});
const server = await startHealthDemoWorker({
  ...registry,
  deviceIds: ['vest'],
  ownerId: 'local-owner',
  sockets: false,
});
// Use server.url/server.token with connectHealthServer. Close with await server.close().
```

The trusted local provider module exports `createActronikaHost(context)` and returns the same inert `ActronikaHost` contract described above. It can be async while resolving host configuration; native acquisition still belongs in `open()`. The authenticated context supplies subject, target user and session attribution. Provider code, SDK paths and credentials are host-owned. This registry does not implement/download a vendor loader and is useful with an already implemented injected provider. The generic server runs its registry/provider/common device in a per-session worker and its HTTP/socket listener independently. HTTP-only installation needs no optional backend; enable sockets explicitly to load `ws`.

Registry construction copies/validates configuration without importing the provider or creating a worker/listener. `providerModule` must be a trusted absolute local file URL with no query/fragment. Resource ID, source, serial, model, transport, optional firmware and callback/cleanup limits are pinned there. Remote setup requests cannot change them or turn logging on. Only profile/events and the read-only `status` command are exposed. Native `.api`, SDK pointers, finite controllers, pattern methods and output commands stay local. Existing HTTP/socket/request-response transport code owns framing, authorization, admission, deadlines and cleanup; this integration adds no separate wire format.

Global logs are disabled when `sdkGlobalLogAudience` is omitted. To enable them, declare a nonempty bounded list of exact `{subject,targetUserId}` pairs in trusted configuration. Every session must match both before the provider module is imported; an unmatched principal fails initialization. This authorizes SDK-wide diagnostics, including potential activity outside this vest, so device access alone does not imply consent to the whole log stream. No network request can edit that list. Applications that also serve users without global-log permission should use their own registry policy or a connection-only configuration. Logs have no separate replay/history/persistence cache and never enter the status snapshot.

For shared deployments, use `createHealthService({...registry,authorize})` and the existing HTTP/socket adapters with application-managed authentication and transport. Its live authorize callback binds subject, target user and device IDs on entry and before egress. Remove `vest` access or deny the grant to revoke a pending global log read; revocation prevents delivery and closes the worker session. The demo is a single-owner loopback server with an ephemeral token, not an account/sharing service. No Google/Zepp permissions are inferred here.

After readiness, local or remote code can use `const result=await vest.command('status')`. An ok result contains `descriptor`, `closed`, `lastConnectionEvent`, `lastFailure`, `cleanup`, `validated`, `lastSequence` and `lastReceivedMonotonicNs`. Absent native events/failure/cleanup/receipt clock are explicitly null. The native event keeps its full source record and unknown owned fields; descriptor/close receipt keep concrete provider types. Status does not consume callback credit, query the SDK, reconnect, wait for cleanup or cache logs. It uses the coordinator/server reserved lane so one held event read does not block diagnostics. Once common disconnect/close invalidates the generation, status requires fresh successful setup; it is not an archival endpoint. Repeated reads can observe a genuinely late checked native receipt without any background polling.

`resourceId` maps the vest to one service-level resource lease across all subjects. Use the same stable ID for all overlapping serials/SDK-global callbacks/provider aliases that cannot coexist. The key is host policy, not a global device lock. Separate service instances/processes and applications bypassing the registry need host/OS-level exclusion. Pass the returned resource map and cleanup budget intact; the service must wait beyond the common close timeout. The registry's supervised disconnect surfaces unconfirmed cleanup; the generic worker also checks cleanup from failed/late startup. Forced/missing native release retains the resource quarantine even after the worker is terminated. Replacing a service intentionally after external recovery is not proof that native output stopped.

The final route has 10 focused framework/HTTP/socket tests plus 4 new common status tests (33 device tests total). They cover immutable pinned setup, exact log audiences before import, revocation before egress, reserved status during an occupied ordinary lane, original terminal errors, native/output exclusion and failed-start/forced-close quarantine. Actual Edge module workers and offline packages also exercise authenticated HTTP and canonical bigint/typed-array fields with a simulated SDK provider. No actual SDK or physical device/output is executed. The separately checked codec/device/effect bundles retain zero required runtime dependencies and remove unselected code.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Events · App-supplied data · Core · actronikaDevice

`health-codec/local/actronika` · [Type declarations](../../../dist/local/actronika.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `actronikaDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `await device.command('status')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof actronikaDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof actronikaDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'events'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Haptics and input devices](../README.md#haptics-and-input-devices) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

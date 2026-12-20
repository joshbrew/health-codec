# BHaptics Player

<!-- generated overview -->

[Driver directory](../README.md#haptics-and-input-devices) · [Guide](../../../docs/haptics/BHAPTICS.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**App-owned initialized bHaptics Player JS/WASM**

Typed inventory and selected finite output implemented. Host supplies SDK. Runtime/model/output acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Device status and controls · `bhapticsDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/haptics/BHAPTICS.md) for the accepted values. Include `appId`, `apiKey` in `setup` (`BhapticsLogin`).

`options` uses `BhapticsOptions { sdk, targets }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { bhapticsDevice } from 'health-codec/local/bhaptics';

const sensor = bhapticsDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getProfile();

  if (result.status === 'ok') {
    console.log(result.data.profile);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `bhapticsDevice` |
| --- | --- |
| Read once | `getProfile()`, `getDevices()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| Commands | `device.command('play', input)`, `device.command('stop')`, `device.command('status')`, `device.command('mappings')` |
| `device.api` | `connection` |
| `device.api.connection()` | `close`, `play`, `stop`, `devices`, `mappings`, `status` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `profile` | `protocol`, `initialized`, `targets`, `eventKeys` |
| `devices` | `length` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Read two metrics together

Read two metrics in sequence. Check the result for each metric separately.

~~~js
const batch = await device.getData({
  profile: undefined,
  devices: undefined,
});

console.log(batch.results.profile);
console.log(batch.results.devices);
~~~

#### Device commands

Request `status` through the shared command API.

~~~js
const response = await device.command('status');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

Optional native SDK namespace interop. [Setup, full data/command contracts and limits](../../../docs/haptics/BHAPTICS.md).

`integration.json` owns protocol/source/common-handle pointers; `source.json` records pinned public source evidence. Runtime: `types.ts` → `input.ts` → `client.ts` → `device.ts`; public import `health-codec/local/bhaptics`. Native SDK/Player/WASM are supplied by the app, never bundled or downloaded by this package. One application session can address multiple positions; layouts/indexes are explicit application assertions. Physical acceptance remains deferred.

<!-- generated driver guide -->

## bHaptics Player

Selected source adapter for an application-owned, initialized bHaptics JS/WASM namespace. Import only `health-codec/local/bhaptics`; it does not install, download, launch or import bHaptics Player, the vendor SDK, WASM, Bluetooth drivers, other device backends or a server. Source/fixture acceptance is recorded in [bhaptics-audit.json](../../../evidence/audits/bhaptics-audit.json). Actual Player/browser/model/firmware and physical output acceptance remain priority 1.

## Minimal application setup

Acquire Player and the JS SDK through bHaptics under its SDK license, create your application in the vendor developer portal, configure its event mappings, and pair devices in Player. The app must serve and initialize the licensed SDK assets itself. Use the **raw namespace** (`sdk/src/bhaptics_web.js` in the audited source), not the default `Tact` facade: the facade drops some request IDs and does not expose namespace close or request-specific stop/query. Do not deep-import a guessed npm export; arrange a legal app-owned asset/module path and pass its namespace after initialization.

~~~js
import init, * as sdk from './licensed-sdk/bhaptics_web.js'; // app-owned assets
import { createHealthApi } from 'health-codec/api';
import { bhapticsDevice } from 'health-codec/local/bhaptics';

await init();
const api = createHealthApi({
  suit: bhapticsDevice({
    sdk,
    targets: { vest: { position: 'Vest', deviceIndex: 0, motorCount: 40 } },
    eventKeys: ['pulse'],
  }),
});
const suit = await api.device('suit').start({ appId, apiKey }); // host supplies credentials
try {
  const inventory = await suit.getDevices(); // data.devices + untouched raw JSON text
  const result = await suit.command('play', {
    kind: 'event',
    eventKey: 'pulse',
    deviceIndex: 0,
  });
  console.log(result); // SDK request ID; physicalOutput: 'unknown'
} finally {
  await api.close();
}
~~~

The example's 40-motor layout is an application assertion, not automatic model detection. Verify your exact hardware/layout and SDK index before direct motor output. Inventory reports address and position but does **not** publish motor count or the address-to-index mapping. No MAC/index inference, fixed market-wide model map, default broadcast index -1, automatic test/ping or fallback to another actuator is performed. An authored event can contain multiple positions: this handle owns an **application SDK session**, not a single physical vest. The glove SDK calls select a left/right position and have no device-index argument, so they cannot promise selection of one particular glove among multiple gloves at that position.

Direct applications can instead use `await connectBhaptics(options, {appId, apiKey}, signal)` and `connection.play(...)`, `.stop({requestId})`, `.devices()`, `.mappings()`, `.status()`, `.close()`. The common definition's `api.connection()` returns that same connection. `connection.api.sdk` retains the exact supplied namespace type and its extensions; there is one canonical `.api` native surface. Setup performs one initialization call. The returned `api.initialized` boolean is the SDK's **first attempt** result, not a continuing connection guarantee. The audited native declarations describe vendor-managed retry/reconnect; this adapter adds no timer, polling, automatic launch, replay or retry. A false first attempt still returns a handle; query `status()` explicitly and close it when finished. Initialization rejection triggers namespace close and retains the original local diagnostic on `BhapticsError.native`. Optional `remote` is an explicit SDK remote Player host string, passed unchanged; no scan, guessed endpoint, authentication proxy or network authorization is supplied.

## Input and result contracts

| Operation | Expected input and bounds | Native behavior retained |
| --- | --- | --- |
| `dot` | target key, duration integer ms, integer motorValues 0..100; exact configured motor count | Int32Array, position enum, explicit device index |
| `path` | target, duration integer ms; equal dense x/y/intensity arrays of 1..256 entries; x/y 0..1, integer intensity 0..100 | Simultaneous spatial points, not a time sequence; explicit Float32 x/y and Int32 intensity |
| `glove` | GloveL/R target with verified 8-motor layout; 8 motors 0..100, 8 playtimes in {1,2,4,6,8}, 8 shapes in {0,1,2}, positive repeatCount | playtimes represent 5/10/20/30/40 ms; shapes constant/decay-to-half/rise-from-half; repeatCount is total plays. Wrapper budgets max playtime × repeats |
| `event` | allowlisted eventKey, nonnegative deviceIndex; optional startTime ms, intensityRatio 0..2, positive durationRatio, offsetX 0..360 degrees, offsetY -0.5..0.5 | startTime is playback offset, **not future scheduling delay**; native argument order and request ID preserved |
| `loop` | same ratios/offsets; positive integer maxCount and nonnegative interval ms | interval is pause between plays; total duration includes every repeated event and all inter-play gaps |
| `stop` | optional owned signed 32-bit requestId; omit to stop all IDs owned by this connection | request-specific stop, followed by connected-state and native playing queries; never Player-wide `stop_all` |
| `devices` | no input | `{rawText,data}`; position, deviceName, address, connected, paired, battery, audioJackIn, vsm and additional JSON fields retained |
| `mappings` | no input | `{rawText,data}`; eventName and eventTime ms plus additional JSON fields retained |
| `status` | no input | explicit current connected boolean and playing boolean for each owned ID; no background polling or automatic removal |

All play variants return `{requestId,outcome:'sdk-request-id',physicalOutput:'unknown'}`. Signed native IDs, including zero/negative values, are retained without inventing undocumented sentinel meanings. ID validity/uniqueness is checked; malformed/duplicate replies quarantine ambiguous output. Stop results retain the native void return and report `sdk-reported-inactive` or `sdk-reported-playing`; neither promises a hardware acknowledgement. `getDevices()` uses the coordinator's usual `data.devices` aggregation and original JSON text in `raw`. Native direct readers expose the same parsed objects through `data` without the common metric aggregation. Unknown fields, sentinel numbers, ordering and text are preserved; malformed/duplicate-key, oversized, deeply nested or unsafe-integer JSON rejects instead of becoming an empty inventory. Raw text is limited to 1 Mi UTF-16 characters, 100,000 JSON values, depth 16 and 4,096 records.

Event playback reads `get_event_time` first; zero/unregistered or invalid duration rejects without dispatch. The wrapper conservatively budgets the full mapped duration even with a nonzero start offset. This is not atomic with edits in Player; do not mutate mappings/layouts during a managed session. Configure fixed app-owned event keys and a Player session you control.

Defaults: 5,000 ms request timeout, 2,000 ms close timeout, 5,000 ms maximum output duration and 256 tracked requests. Timeout/duration policies can be set to 1..60,000 ms; tracked requests to 1..4,096. Request arrays are copied before awaiting SDK calls. One ordinary operation may run at a time; another receives `busy`. Completed IDs remain owned until an explicit scoped `stop` or close, so call `stop` to retire them before the bounded request limit. There is no idle collection/polling loop. Status deliberately does not discard a false playing result that could mean a paused event.

## Native access, callbacks and integration

`BhapticsSdk` types every callable export in the audited raw namespace, including Player discovery/launch, initialization/remote/retry, connectivity, JSON inventory/mappings, all playback variants, playing queries, scoped/global stop, pause/resume, ping, VSM and position swap. `play_glove_dk3` is available with its exact declared typed arrays, frequency number and request-ID result, but **native-only**: the audited public reference does not establish frequency units/range/model requirements, so the common wrapper does not fabricate a safe generic frequency contract. SDK initialization/WASM memory functions remain on your concrete namespace when supplied, not a second opaque wrapper.

The audited namespace is request/response, not a sensor stream or callback subscription API. Compose your own application callbacks around awaited results; use the existing common coordinator/server hooks and authorization to expose selected commands. Credentials belong to the host, never a public read-only profile or storage manifest. Serving actuation over HTTP/sockets requires app-defined account grants, output authorization, private SDK lifetime and resource identity; importing this entry does not expose a server or grant remote ownership. For more than one server handle pointing at the same Player, configure the same exclusive physical resource identity. Separate realms/namespaces/processes cannot infer each other's ownership automatically.

The wrapper shares the canonical haptics lease owner. Browser/module-worker use is possible when the chosen vendor SDK/Player transport supports that environment; our browser-worker proof uses an injected fixture and does **not** establish vendor worker/Node support. Offload source preparation and DSP in your chosen worker; supply the SDK from the realm in which its WASM/WebSocket runtime is supported. No worker is spawned per command, no polling runs while idle, and no SDK/backend is included by a root or unrelated device import.

Raw `.api.sdk` methods bypass wrapper limits, tracked IDs and lifecycle. They retain all native features rather than hide them, but the app must coordinate their use. Do not use global stop/close, other SDK copies, external clients, live mapping edits, pause/resume or untracked playback concurrently and then interpret wrapper cleanup as proof of those operations. Use the canonical namespace object, not a new facade for each handle.

## Cancellation and cleanup

Setup and per-operation AbortSignals use the same finite owner as other local haptics. Cancellation or deadline closes admission immediately, waits for any admitted native operation to settle, records a late returned ID, then stops owned IDs before disconnecting the namespace. Close is idempotent and bounded for callers. A timeout returns a historical forced receipt while late native cleanup continues; reuse stays blocked until cleanup is confirmed. Failed stop, still-playing reply, malformed ID, ambiguous dispatch failure, lost connection with owned output or failed namespace disconnect leaves the namespace quarantined without a time-based unlock. A connected SDK query is still software evidence, not physical stop confirmation.

`connection.closeResult` and the common definition's `api.lastCloseResult` report forced/pending/native outcome. `connection.api.lastNativeCloseResult` retains detailed stopped IDs, possibleOutput, sdkDisconnected and opaque errors even when the generic owner summarizes cleanup as failed. There is no silent Player-wide emergency stop or replacement backend. App-level recovery must inspect the real Player/hardware state before recreating resources; physical acceptance is deferred to priority 1.

## Audited primary sources and licensing

Development checks: build, `node --test tests/bhaptics.test.mjs`, `node scripts/check-bhaptics.mjs --bundles`, and the browser/installed scripts named `check-bhaptics-browser.mjs` / `check-bhaptics-installed.mjs`. The latter use the existing explicit host Playwright/TypeScript paths. Set `HEALTH_CODEC_BHAPTICS_DECLARATIONS_PATH` to the pinned SDK's raw `bhaptics_web.d.ts`, then run `node scripts/check-bhaptics-sdk.mjs` for strict bidirectional signature compatibility. It reads declarations only, installs nothing and executes no vendor code. Browser/installed workflow proofs use an original simulated namespace. `node scripts/check-bhaptics.mjs` checks recorded evidence, source hashes and queue consistency, rather than rerunning SDK or hardware tests.

Reviewed 2026-11-03: [official JS reference](https://docs.bhaptics.com/sdk/js/references/), [JS setup guide](https://docs.bhaptics.com/sdk/js/guide/) and [tact-js source](https://github.com/bhaptics/tact-js/tree/d68c687cade7a5072cc4be703f7555982fcb9f29), SDK package 2.1.0. Pinned paths: `sdk/src/bhaptics_web.d.ts`, `sdk/src/bhaptics_web.js`, `sdk/src/index.ts`, `sdk/src/internal/position.ts`, `sdk/package.json`, `LICENSE`. Source manifest [source.json](source.json) records hashes and exact limits. This is original interop code based on published signatures and behavior; it is not a reimplementation of the closed WASM/Player protocol. No vendor source, WASM, SDK, runtime, icon or credentials are redistributed. The vendor SDK is subject to its own **bHaptics SDK License Agreement**, not this package's license; obtain and review it through the official SDK distribution. The private development declaration compatibility check does not run the SDK or grant redistribution rights.

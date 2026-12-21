# BHaptics Player

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/BHAPTICS.md) · [API reference and types](#api-reference-and-types)

**List connected devices and play a supported effect.** Start bHaptics Player and pass the initialized client from your app.

**External resources** · [bHaptics SDK](https://docs.bhaptics.com/sdk/js/references/)

<details>
<summary>Supported formats and testing limits</summary>

App-owned initialized bHaptics Player JS/WASM

Typed inventory and selected finite output implemented. Host supplies SDK. Runtime/model/output acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Check the device before sending feedback](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Try a command](#device-commands)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Profile or device status · Device status and controls · `bhapticsDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/BHAPTICS.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `sdk`, `targets`. |
| `setup` | The value passed to the connection function when the driver starts. Include `appId`, `apiKey`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { bhapticsDevice } from 'health-codec/local/bhaptics';

export async function runSensor({ options, setup }) {
  const sensor = bhapticsDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getProfile();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `profile`. Look for `protocol`, `initialized`, `targets`. The connection closes after the read.

To try devices, change `device.getProfile()` to `device.getDevices()` in the task. Look under `result.data.devices`.

**No data?** Check the selected source and permissions. Print `device.capabilities()` inside the task to see which requests are available.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `protocol`, `initialized`, `targets`, `eventKeys` |
| Devices | `device.getDevices()` | `result.data.devices` | `length` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('play', input)`, `device.command('stop')`, `device.command('status')`, `device.command('mappings')` |
| `device.api` | `connection` |
| `device.api.connection()` | `close`, `play`, `stop`, `devices`, `mappings`, `status` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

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

[API reference and types for `bhapticsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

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
| `glove` | GloveL/R target with verified 8-motor layout; 8 motors 0..100, 8 playtimes in {1, 2, 4, 6, 8}, 8 shapes in {0, 1, 2}, positive repeatCount | playtimes represent 5/10/20/30/40 ms; shapes constant/decay-to-half/rise-from-half; repeatCount is total plays. Wrapper budgets max playtime × repeats |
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

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Profile or device status · Device status and controls · Core · bhapticsDevice

`health-codec/local/bhaptics` · [Type declarations](../../../dist/local/bhaptics.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `bhapticsDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `BhapticsLogin`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getDevices()` | `result.data.devices` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `await device.command('play', input)` | Check `status` before using the command’s `data`. |
| `await device.command('stop')` | Check `status` before using the command’s `data`. |
| `await device.command('status')` | Check `status` before using the command’s `data`. |
| `await device.command('mappings')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection` |
| `device.api.connection()` | Connection members · `close`, `play`, `stop`, `devices`, `mappings`, `status` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof bhapticsDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof bhapticsDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof bhapticsDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'profile'
  | 'devices'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
~~~

[Back to Haptics and input devices](../README.md#haptics-and-input-devices) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

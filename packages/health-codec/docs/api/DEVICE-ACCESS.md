# Device setup, customization and selective loading

Start with [the generated access index](../reference/DEVICE-ACCESS-COVERAGE.md): choose the
integration, exact route and guide, then import that factory. The index comes
from every owned `integration.json`. It distinguishes common devices from
codecs, protocol tools, import/job pipelines and access gates.

## Connect a heart-rate strap and show each reading

Call `connectStrap` when someone clicks Connect. The browser asks them to choose a
strap. Each time it sends a measurement, your function receives the decoded values.

```ts
import { createHealthApi } from 'health-codec/api';
import { heartRateDevice } from 'health-codec/api/local/heart-rate';

const health = createHealthApi({ strap: heartRateDevice() });

async function connectStrap(targetUserId: string) {
  const strap = await health.start('strap', {
    targetUserId,
    connectionId: crypto.randomUUID(),
  });

  return strap.subscribe('heartRate', (measurement) => {
    console.log(measurement.hr, 'beats per minute');
  });
}
```

Keep the subscription returned by `await connectStrap(userId)`. When someone
clicks Stop, call `await subscription.stop()`, then `await health.close()`.
You can also [handle errors and stops](RECORDING.md#handle-errors-and-stops)
or [collect samples in batches](RECORDING.md#collect-samples-in-batches).

The package archive contains adapter JavaScript and documentation. Selected
subpath imports and tree shaking keep unused adapters out of application bundles;
SDK binaries, optional runtime packages and companion apps are separate choices.
This does not create a separate npm package for every hardware model.

| Operation | Shared meaning |
| --- | --- |
| `setup(input)` | Explicit ready/action-required/failure result; native session stays local |
| `start(input)` / `health.start(key,input)` | Run/reuse setup and return the exact handle; challenges throw `HealthStartError` with an action |
| `getEeg(request)` / `read('eeg',request)` | One source-defined reading |
| `subscribe('eeg', onData)` | Call your function each time the device sends data |
| `record('eeg', { batchSize: 100, onBatch })` | Keep a rolling history and call your function every 100 samples per channel |
| `stream('eeg',request)` | Demand-driven iteration with native start/stop/EOF semantics |
| `getData({eeg:request,...})` | Sequential getters; no simultaneous-batch promise |
| `command(name,input)` | Declared source controls through common authorization/deadlines |
| `.api` | Complete native tools; active local sessions use `.api.connection()` |
| `capabilities()` | Registered routes; firmware/permissions can still reject them |
| `disconnect()` / `health.close()` | Invalidate work and release owned resources |

Configured cloud clients retain their original client tree directly under `.api`;
local factories expose the session created during setup through `.api.connection()`.
This reflects ownership. Native features are not removed to fit metric names.
Direct native calls retain native policy and may conflict with a common reader;
use one owner per cursor. Source-specific controls can also be typed commands.
Native access means the implemented adapter's full surface; it does not imply
that every vendor SDK primitive is implemented. New primitives can be exposed
through typed native tools/commands without changing or weakening common getters.

Readings share `{status,source,receivedTimeMs,data:{eeg:…},raw,standard?}`.
Payloads remain specific: LSL strings/integers, raw PPG counts, clinical reports
and sleep stages have different valid shapes. Preserve native clocks, units,
quality, unknown fields and buffer/loss evidence. `raw` is the original adapter
response. Wire transport preserves values, not local object/buffer identity.

## Bootstrap only the selected backend

| Route | Select/install | Setup differences |
| --- | --- | --- |
| Browser BLE/serial | Core and selected subpath | Secure context, browser support, user gesture and granted device/port |
| Capacitor BLE | Selected adapter/plugin | Native permissions; inject the adapter into typed setup |
| LSL | Core + Node + optional `koffi`; explicitly supplied liblsl library | Deliberate resolve, one UID, source ownership and batch/ring limits |
| BrainFlow | Core + Node + optional `koffi`; BoardController/vendor dependencies | Board/model, transport parameters, presets and native descriptors |
| Other native SDK | Selected package/SDK from its guide | Approved runtime path, device and permissions |
| Playback | Selected reader and its optional backend | Authorized file/range source, explicit format, chunks and EOF; pacing only when documented |
| Cloud | Selected provider/client and host engine as required | Grants, target user, credential storage/refresh, quotas and polling policy |
| Browser to local/LAN native hardware | Selected worker server/gateway | Allowlisted source, authentication and command grants; SDK paths stay on host |

`nodeBackendRequirements` and `nodeBackendStatus('native-ffi')` from
`health-codec-node/backends` provide machine-readable install instructions and
presence checks without evaluating optional packages. Presence does not validate
a DLL, ABI, driver, device, license or account. No backend/SDK is downloaded,
installed, discovered by path scanning, or substituted automatically.

For an agent: read the index row and guide; inspect the factory's setup type;
check prerequisites; obtain missing authorized device/account choices; start;
inspect negotiated descriptors; read/stream; close. Use `setup()` or
`HealthStartError.action` to show required user steps. Credentials stay in
host-owned storage. An access-gated entry is not a working adapter.

### One-source recipes

For a fresh project, pack the built core package and, for a native gateway,
pack the Node package. These commands run from the repository root with the
workspace development dependencies already installed.

```sh
npm run build
npm pack ./packages/health-codec --offline --ignore-scripts
npm pack ./packages/health-codec-node --offline --ignore-scripts
```

Run `npm init -y` in a new project, then pass the core tarball's path to `npm install --offline --ignore-scripts --omit=optional`.
For a gateway, pass both tarball paths to the same install command.

- **Browser BLE.** Copy or import the installed [heart-rate recipe](../../examples/one-bluetooth-device.mjs) through your bundler. Call `readHeartRate({targetUserId, onReading, signal})` directly from a user action in a secure Web Bluetooth context. The callback receives the typed measurement and original response. Return `false` to finish, or abort the signal to cancel.
- **EDF recording.** The [recording recipe](../../examples/one-edf-recording.mjs) accepts a `Blob` or owned bytes, an explicit `signalIndex` and exact `label`, and the host's source identity. It calls `onReading(data, raw)` once per record through EOF, or until the callback returns `false`. Digital counts and native units remain available.
- **Selected LSL or BrainFlow gateway.** Run the installed script with `node node_modules/health-codec-node/examples/one-device-gateway.mjs --check lsl <absolute-library-path>` or substitute `brainflow`. The check prints missing optional package commands and whether the specified file exists. It resolves package names and checks the file only. `--serve lsl <absolute-library-path> <uid>` opens the selected publisher on authenticated demand. The BrainFlow form uses its synthetic board. Set `HEALTH_CODEC_GATEWAY_TOKEN` to a random secret of at least 32 characters, `HEALTH_CODEC_GATEWAY_ORIGIN` to one exact browser origin, and `HEALTH_CODEC_TARGET_USER` for LSL. The script prints the loopback URL and stream ID. Pass those and the token privately to the client below. Stop the server with Ctrl+C.

```js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { gatewayDevice } from 'health-codec/api/bridges';

const health = createHealthApi({ inlet: gatewayDevice(['eeg']) });

try {
  const inlet = await health.start('inlet', {
    url,
    token,
    streamId: 'selected',
  });
  await consumeHealthStream(inlet.stream('eeg', { signal }), onReading);
} finally {
  await health.close();
}
```

Use the `eeg` label for the synthetic BrainFlow board or an LSL stream whose
semantic role the host has verified. The LSL recipe uses its exact UID.

## First-class LSL and BrainFlow

```ts
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { lslDevice, resolveLslStreams } from 'health-codec-node/lsl';

const streams = await resolveLslStreams({
  libraryPath: liblslPath,
  selector: { property: 'source_id', value: chosenPublisher },
});
if (streams.length !== 1) throw new Error('Choose one exact LSL stream');
const health = createHealthApi({
  inlet: lslDevice(['eeg'], { emptyPollMs: 10 }),
});

const inlet = await health.start('inlet', {
  libraryPath: liblslPath,
  source: authorizedSource,
  selector: { property: 'uid', value: streams[0].id },
  includeXml: true,
  batchSamples: 128,
});

try {
  await consumeHealthStream(inlet.stream('eeg'), onReading);
} finally {
  await health.close();
}
```

Paths, publisher, source identity and callback are host values. EEG is an explicit
host-known label; stream names alone are not a clinical classifier. LSL retains
all seven supported channel formats, irregular rates, original per-sample times,
metadata/XML and explicit correction evidence. `command('describe')` and
`command('clockCorrection')` supplement native inlet tools under `.api.connection()`.
Outlets/resolver are native tools in the same selected import. Clock correction
does not automatically modify sample timestamps.

```ts
import { createHealthApi } from 'health-codec/api';
import { brainFlowDevice } from 'health-codec-node/brainflow';

const health = createHealthApi({
  board: brainFlowDevice({
    eeg: { preset: 0, channels: knownEegRows },
    accelerometer: { preset: 1, channels: knownMotionRows },
  }),
});

const board = await health.start('board', {
  libraryPath: boardControllerPath,
  source: authorizedSource,
  boardId: selectedBoardId,
  params: selectedBoardParams,
  presets: [0, 1],
});
```

Rows must match actual selected descriptors. For supported models,
`brainFlowProfileDevice` from `health-codec-node/profiles` supplies audited
descriptor-based mappings and model setup hints. The selected BrainFlow entry
avoids that registry when unnecessary. Presets keep independent clocks/rates/rows.
Native reads/markers remain available; `describe` and `insertMarker` commands
offer common controls. Software markers are not hardware triggers.

Native SDK calls run in isolated child hosts, with bounded termination for blocked
calls and cleanup. They do not run vendor DLLs on the UI thread. Batches use the
existing binary bridge; this is not a zero-copy claim. Common pulls add no prefetch;
empty reads back off. Native rings can fill while callbacks are slow: inspect
capacity/loss diagnostics. Normal pull-stream return leaves acquisition alive
until disconnect or its documented idle lease. Callback sources may stop a native
subscription on return; follow the selected guide. Browser LSL uses the explicit
Node server/gateway route, rather than an in-browser liblsl implementation.

## Customize callbacks, mappings and controls

`consumeHealthStream(stream,onReading)` is optional sugar over `for await`.
The exact inferred reading/failure reaches the callback. Awaiting it applies
backpressure; return `false` to stop, or throw to reject after iterator cleanup.
There is no queue, sample copy, timer or additional worker. Pass cancellation to
`device.stream(metric,{...request,signal})`; callbacks must cancel their own work.
Disconnect explicitly when acquisition should close too.

The callback and pull bridges reserve their session while native cleanup is
pending. If the native adapter returns a cleanup receipt, read it from
`.api.lastCloseResult` after disconnection. That property describes the latest
session and preserves the adapter's own receipt type.

For several consumers of one native frame, stream once and fan out within one
awaited callback, optionally using `Promise.all` for independent consumers. Separate
getters on a shared cursor consume separate frames or return busy. They are not
broadcasts or synchronized multimodal capture. Independent native rings/sockets
can use `pullDevice` routes with `readerKey`.

Existing typed building blocks support custom hardware without a new coordinator:

- `defineHealthDevice`: plain concrete setup/getter/stream/command methods.
- `pullDevice`: owned session, typed selectors, explicit EOF, bounded empty/skipped
  reads, complete raw data and optional independent reader keys.
- `callbackDevice`: `connect(input,callbacks,signal)`, byte/count bounds and awaited
  push credit. Callback-only transports must handle rejected pushes.
- `gatewayDevice`: one selected native bridge stream in a browser worker.

For the generic callback bridge alone,import `callbackDevice` and its concrete
types from `health-codec/api/callback`. This pure entry avoids loading the
Bluetooth/serial registrations provided by `health-codec/api/local`.

When extending commands, preserve existing entries with
`commands:{...definition.commands,myOperation}`. A server must explicitly grant
the new operation. Native/file/socket/storage adapters stay injectable.
Process hot data per batch in the appropriate worker/native host. Tune chunk,
credit and ring bounds to the source rate; stream large recordings. DSP, filtering,
conversion and downsampling remain explicit. The common layer imposes no charting
stack, JSON sample encoding, silent reconnection or worker per getter.

## Audit scope

`node scripts/update-device-access.mjs --check` checks the generated index and
strict contracts for every registered factory binding. Node's consumer checks
declarations without skipping library errors. Concrete setup/data/native types
remain covered by source-specific consumers; generic signature conformance alone
cannot prove runtime paths or every output. Targeted lifecycle and selected-entry
tests check callback demand and optional backend isolation. Physical/device/account
acceptance remains priority1,last; synthetic tests do not establish clinical use.

From the repository root, `npm run check:health-codec-offline` builds the SDK,
checks the registered types, runs focused lifecycle and file/cloud/Sheets
regressions, and installs and runs the examples from isolated local tarballs.
The tests use synthetic input and temporary local services. Run
`npm run bench:health-codec-offline` after a build for machine-readable EEG
processing and bridge-frame baselines. Each workload has its own process and
reports median throughput and peak process RSS. RSS includes the Node runtime.
Compare like-for-like runs on the same host, Node version, and workload size.

Reference run on Windows x64 with Node 22.18.0, using 4,096 batches of 128 samples per workload.

| Workload | Rows per batch | Median channel values/s | Peak RSS |
| --- | ---: | ---: | ---: |
| EEG filter chain | 8 | 24.4 million | 46.3 MiB |
| Native bridge encode and decode | 16 | 48.4 million | 47.6 MiB |

The bridge fixture encoded to 18,616 bytes per batch. The offline suite also
checks the queue budget independently of machine speed. A sustained 2,048-batch
producer retains exactly one 2 KiB batch while an awaited callback owns it and
releases that credit at stop. These baselines measure local software workloads.

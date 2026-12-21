# Connect LSL or BrainFlow

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](API.md)

<details>
<summary>On this page</summary>

- [Choose where the code runs](#choose-where-the-code-runs)
- [Install the parts you need](#install-the-parts-you-need)
- [Entry points](#entry-points)
- [Plain object API](#plain-object-api)
- [Native LSL](#native-lsl)
- [Native BrainFlow](#native-brainflow)
- [Host-side filtering](#host-side-filtering)
- [Browser gateway and worker](#browser-gateway-and-worker)
- [Bounds, ownership and shutdown](#bounds-ownership-and-shutdown)
- [Evidence and lab](#evidence-and-lab)

</details>
<!-- end guide navigation -->

[Lab Streaming Layer (LSL)](../../src/integrations/lsl/README.md) receives data from a program that already publishes a stream. [BrainFlow](../../src/integrations/brainflow/README.md) connects directly to a supported board. You can try its synthetic board before you have hardware.

## Choose where the code runs

| Your app | What to do |
| --- | --- |
| Node.js on the device computer | Start with [one LSL or BrainFlow reader](DEVICE-ACCESS.md#first-class-lsl-and-brainflow). |
| Browser showing a continuous waveform | Run a [binary gateway](#browser-gateway-and-worker) on the device computer. The browser worker receives and decodes samples. |
| App that needs remote reads and commands | Register the device on the [HTTP or WebSocket server](SERVER.md). |

## Install the parts you need

1. Install the [Core and Node packages](../start/BACKENDS.md) on the host running [Node.js](https://nodejs.org/en/download) 22.18 or newer.
2. Install [`koffi@3.3.3`](https://koffi.dev/) in that host project. Add [`ws@8.22.0`](https://github.com/websockets/ws) if you use the socket gateway.
3. Supply the absolute path to [liblsl](https://github.com/sccn/liblsl/releases) or [BrainFlow’s BoardController library](https://github.com/brainflow-dev/brainflow/releases/tag/5.23.0). The packages do not download these libraries.
4. Choose the [LSL publisher](#native-lsl) or [BrainFlow board](#native-brainflow). Check the channel labels and units before recording.

[LSL setup](https://labstreaminglayer.readthedocs.io/info/getting_started.html) · [BrainFlow installation](https://brainflow.readthedocs.io/en/stable/BuildBrainFlow.html) · [Board list](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html)

The host runs native calls in a child process. The browser talks to that host. It does not need access to a DLL or the device network.

<details>
<summary>Native library versions and clock handling</summary>

The Windows x64 tests cover liblsl 1.17.7 and BrainFlow 5.19 and 5.23. Other operating systems and architectures still need testing.

[BrainFlow version support](../biofeedback/SHIMMER.md#brainflow-abi-compatibility) covers the different function signatures for versions 5.19 through 5.23. Version 5.22 and later can report the session rate. The host rejects unchecked versions before preparing the board.

LSL handles discovery and clock synchronization in its native library. Keep the original timestamps and review the offset before aligning streams. [NIRS examples](../optical/NIRS.md) show how to select a stream ID and specify channel units.

</details>

## Entry points

For the shared device API, import `lslDevice` from `health-codec-node/lsl` or `brainFlowDevice` from `health-codec-node/brainflow`. For a browser gateway, import `gatewayDevice` from `health-codec/api/bridges`.

The following modules give you direct access to the underlying tools.

| Import | Role |
| --- | --- |
| `health-codec/bridges` | Typed batches, bounded binary frame codec, pipe framing and explicit conversion to dense DSP blocks |
| `health-codec/bridges/browser` | Browser worker session, including optional worker DSP |
| `health-codec/bridges/gateway` | Small direct socket client and configured-stream listing; usable inside a host-owned worker |
| `health-codec-node` | Native LSL discovery/inlets/outlets and BrainFlow board sessions |
| `health-codec-node/gateway` | Explicitly configured local browser access |

## Plain object API

```js
import { createHealthCodec } from 'health-codec';
import {
  resolveLslStreams,
  createLslSession,
  createLslOutlet,
  createBrainFlowSession,
} from 'health-codec-node';

const health = createHealthCodec({
  bridges: {
    lsl: {
      resolve: resolveLslStreams,
      connect: createLslSession,
      outlet: createLslOutlet,
    },
    brainflow: { connect: createBrainFlowSession },
  },
});
```

There is no global registry, function serialization, eval, automatic discovery, automatic reconnection, file recording or cloud upload. Each session belongs to its explicit participant/connection/device identity.

SDK startup only happens when the caller creates a native session or opens a configured gateway stream.

## Native LSL

Use this lower-level example when you need discovery or control over the inlet. It continues from the [plain object API](#plain-object-api).

```js
const candidates = await health.bridges.lsl.resolve({
  libraryPath: liblslPath,
  selector: { property: 'type', value: 'EEG' },
  resolveTimeoutMs: 1000,
});
const selected = await chooseExplicitStream(candidates);
const inlet = health.bridges.lsl.connect({
  libraryPath: liblslPath,
  selector: { property: 'uid', value: selected.id },
  source: {
    targetUserId: authorizedParticipantId,
    connectionId: crypto.randomUUID(),
    deviceId: selected.id,
    transport: 'liblsl',
  },
  batchSamples: 128,
  capacitySamples: 4096,
  includeXml: true,
});

try {
  const { descriptors } = await inlet.ready;
  while (!abortSignal.aborted) {
    const batch = await inlet.read();
    if (batch) await consume(batch);
    else await new Promise((resolve) => setTimeout(resolve, 10));
  }
} finally {
  await inlet.close();
}
```

Selectors match the literal value of `uid`, `source_id`, `name` or `type`, including values with quotes. Discovery returns at most 32 entries by default (64 maximum). For a name, type or source ID, discovery waits through the configured window so it can see multiple matching outlets.

Opening requires exactly one observed match. Pin the selected UID for setup and fast resolution. Inlet recovery is disabled, so a restarted outlet requires explicit discovery and selection.

When liblsl reports publisher loss, the common getter returns `status: 'source-error'` with `code: 'LSL_-2'`, including through the binary gateway and its browser worker. Disconnect, rediscover the intended publisher, and explicitly set up the new UID.

Treat the resumed readings as a new source clock and sequence. To rehearse this with an existing liblsl installation, run `node examples/research-preflight.mjs lsl` from the Node package with `HEALTH_CODEC_LSL_LIBRARY` pointing to the library.

The example stops a synthetic outlet, recreates it under the same source ID, and verifies the old UID is absent and reads resume only after selection.

To run the same recovery through a real browser and authenticated loopback gateway, build core, set `HEALTH_CODEC_LSL_LIBRARY` and `HEALTH_CODEC_PLAYWRIGHT_PATH`, and run `node packages/health-codec-node/scripts/check-lsl-browser-recovery.mjs` from the workspace root.

It uses existing `koffi` and `ws` installations and defaults to headless Edge. Set `HEALTH_CODEC_BROWSER_CHANNEL` to select another installed Chromium channel. It checks exact native sample types and timestamps, source ownership, and cleanup of both browser workers and inlet sessions.

Each batch retains Float64 per-sample source timestamps in seconds, the original stream clock label, units/labels and native value types. Float32, Float64, signed Int8/16/32 and exact BigInt64 values remain typed arrays.

String markers preserve UTF-8, Unicode, empty strings and embedded nulls via explicit byte lengths. Arbitrary non-UTF-8 binary blobs are outside the current string API; they fail explicitly and allocated native strings are freed. Label/unit metadata is retrieved once from full stream info.

`includeXml` optionally retains the original XML, limited to 32 KiB; default discovery does not copy full XML. Native metadata/string allocations occur within liblsl before application-side limits can be checked.

`inlet.clockCorrection()` returns the native offset, remote reference time, uncertainty, local LSL time and both clock labels. Add the offset to source timestamps only when you explicitly choose to map to that receiving host's LSL clock.

The API never overwrites timestamps, enables LSL dejitter/monotonization, converts LSL time to Unix time or assumes browser `performance.now()` shares a native clock. The nominal rate is a hint and can be zero for irregular marker streams.

For outlets, use `createLslOutlet({ ...nativeOptions, outlet: { name, type, sourceId, format, sampleRateHz, channels } })`, await `ready`, and use `clock()`, `hasConsumers()`, `push(batch)` and `close()`.

A push must match the configured channels, units, rate, native format and the outlet's clock ID from `ready`. Supply explicit positive timestamps from that outlet clock; zero/current-time and deduced timestamp shortcuts are rejected.

Publishing makes the configured outlet discoverable according to liblsl's own network configuration. No outlet is created on import.

## Native BrainFlow

For a first read, [try the synthetic board](../../src/integrations/brainflow/README.md). Use the code below to control the session directly.

```js
const board = createBrainFlowSession({
  libraryPath: boardControllerPath,
  boardId: -1, // BrainFlow synthetic board; choose the actual SDK board ID for hardware
  params: {},
  presets: [0],
  batchSamples: 128,
  capacitySamples: 4096,
  source: {
    targetUserId: authorizedParticipantId,
    connectionId: crypto.randomUUID(),
    deviceId: explicitlySelectedDeviceId,
    transport: 'brainflow',
  },
  channels: { 0: { 1: { label: 'Configured EEG channel', unit: 'uV' } } },
});
await board.ready;
const batch = await board.read(0);
await board.insertMarker(12, 0); // explicit finite, nonzero soft marker
const shutdown = await board.close();
```

Parameters use native snake_case object fields, such as `serial_port`, `mac_address`, `ip_address`, `ip_port`, `serial_number`, `timeout`, `other_info`, `master_board`, `file` and the auxiliary/ancillary variants. Unknown fields are rejected.

Native connection timeout defaults to five seconds and is limited to 60. Playback/streaming boards require an explicit `master_board` for their metadata layout. Device-specific supported transports and SDK permissions still apply.

One board session can expose up to three selected presets with separate descriptors/rates/batch sequences. Each native row is retained as `row:N`, including package counters, marker and timestamp rows; the original SDK description is attached to the descriptor.

Native row units remain `unknown` unless configured explicitly. No scaling or physiological role is guessed. The SDK timestamp row remains Unix seconds under a session-specific clock label.

Reading drains only the requested count from the selected preset, rather than repeatedly copying overlapping history. No `release_all_sessions`, board configuration commands, BrainFlow file streamers or automatic device writes are exposed.

The marker method changes the SDK's software marker stream explicitly.

The independent adapter calls BrainFlow's native BoardController ABI. The official npm BrainFlow package is installed only as a development fixture/SDK binary source here; its JavaScript wrapper, lodash and older Koffi version are not imported by the runtime API.

Physical board support is inherited as a target of the native SDK, not proven compatibility for every device listed by BrainFlow.

## Host-side filtering

For host-side DSP, use `readWithRaw(preset?)` on a native BrainFlow session or LSL inlet. It returns `{ raw, processed? }` for one pull, or `null` when the source buffer is empty.

To get the same pair through common getters or streams, pass `{ preserveRaw: true }` to `brainFlowDevice` or `lslDevice`. The full native batch is in `reading.raw` and the filtered waveform is in the metric under `reading.data`.

For BrainFlow, any mapped rows must also appear in the selected DSP timing policy. Both views share the original timestamps.

The [common worker server](SERVER.md#host-registration-a-few-lines-per-device) can send both views in one HTTP or WebSocket response. In the host registration, use `lslDevice(['eeg'], { preserveRaw: true })` and include the DSP policy in the trusted setup options.

Remote callers use the ordinary `getEeg()` or `stream('eeg')` handle. The response preserves the native typed rows and the filtered projection, with one shared timestamp array.

To verify both transports, set `HEALTH_CODEC_LSL_LIBRARY` to the installed liblsl library, install the host's `koffi` and `ws` peers, and run `node --test --test-name-pattern "paired native LSL" packages/health-codec-node/tests/server.native.integration.mjs`.

For BrainFlow, use `brainFlowDevice({ eeg: { preset: 0, channels: ['row:1'] } }, { preserveRaw: true })` and assign a `resourceKeys` entry to the board when multiple clients can connect. The server keeps the board leased to one session until disconnect completes.

A new session gets its own source clock and filter state.

To rehearse the handoff with the synthetic board, set `HEALTH_CODEC_BRAINFLOW_LIBRARY` and run `node --test --test-name-pattern "hand off a BrainFlow board" packages/health-codec-node/tests/server.native.integration.mjs` with the same peers installed.

## Browser gateway and worker

```js
// Node host: operator configures exactly the source and participant routing it permits.
import { startNativeGateway } from 'health-codec-node/gateway';

const gateway = await startNativeGateway({
  allowedOrigins: ['http://127.0.0.1:4174'],
  streams: {
    eeg: {
      name: 'Selected EEG inlet',
      operations: ['read', 'clockCorrection'],
      create: () => createLslSession(approvedLslOptions),
    },
  },
});
// Deliver gateway.url and gateway.token to your own local UI through an explicit session flow.

// Browser:
import { createBrowserGatewaySession } from 'health-codec/bridges/browser';

const session = createBrowserGatewaySession({
  url: gatewayUrl,
  token: sessionToken,
  streamId: 'eeg',
});
await session.ready;
const batch = await session.read();
session.close();
```

The server binds IPv4 loopback only, requires exact HTTP Host and allowed Origin values, authenticates an ephemeral token in the first binary message and limits clients to four by default.

It never accepts browser-supplied SDK paths, arbitrary board configurations, process commands or participant routing. Stream factories must synchronously return a native session; its asynchronous `ready` handles startup.

One connection owns a configured stream at a time, including while it starts or closes. Late/disconnected handles are closed.

Default gateway access is read-only. Explicit operation allowlists can also permit `clockCorrection`, `clock`, `hasConsumers`, `push` or `insertMarker`, according to the actual native session kind. Browser pushes must retain the server-configured source identity.

The browser factory exposes matching methods; unauthorized operations end that session. A token is for the operator's configured local access scope, not a cloud OAuth session or a general user authorization service. The application still chooses who can receive it and what they can access.

To check BrainFlow's browser gateway, build core, set `HEALTH_CODEC_BRAINFLOW_LIBRARY` to the existing BoardController library and `HEALTH_CODEC_PLAYWRIGHT_PATH` to the Playwright entry point.

With `koffi` and `ws` installed, run `node packages/health-codec-node/scripts/check-brainflow-browser-gateway.mjs` from the workspace root. It defaults to headless Edge and uses BrainFlow's synthetic board. It verifies stream ownership, marker access, exact typed native rows, and cleanup.

It also compares a browser-worker moving average and unit conversion across four reads with the original native samples on the socket.

The browser worker owns WebSocket and parsing and transfers completed sample buffers to the UI. It imports the shared signal processor only when you pass `processing: { filters: processorOptions, timing: { [streamId]: policy } }`. `'*'` is an explicit fallback policy for a chosen source.

Each policy supplies waveform `channels`, `sampleRateHz`, `toleranceMs` and a stable `originSeconds`. Only selected dense numeric channels enter DSP. Irregular timestamps and unsafe int64-to-Number conversion fail.

Processed batches retain the source channel labels and original timestamps, and report the output units and `processing` counters and reset reasons. Equivalent processing options on a native session run the same processor inside that native host. Choose one stage for filtering paired reads.

Use `gatewayDevice(['eeg'], { preserveRaw: true })` to get `reading.raw` and the filtered waveform in `reading.data.eeg` from the same getter or stream read. For direct access, `session.readWithRaw(preset?)` returns `{ raw, processed? }` or `null` on an empty pull.

It shares the cursor with `read()`. The two views share the original timestamp array and use separate waveform buffers.

For host-side DSP over the binary gateway, declare `operations: ['read', 'readWithRaw']` on the stream to explicitly expose the original native rows. The gateway forwards two bounded binary frames from one native pull and the browser pairs them by request ID.

Use a matching gateway and browser build for this option and configure the filter on the host. Streams that allow ordinary `read` only use that batch as browser `raw`. If DSP runs in the browser, its output is available alongside that incoming batch.

With DSP disabled at both ends, the common getter shares its one batch as both views.

The built-in browser client requests compact paired frames. The first frame carries the original Float64 timestamps and the filtered frame reuses them, saving eight bytes per sample on the binary link.

The decoder checks the pending request, source, clock, sequence, and sample count before sharing that array. Clients that request paired frames without the compact option receive timestamps in both frames and can decode each independently.

Direct hosts can call `bridgeBatchToSignalBlock(batch, policy)` and then the existing browser/Node DSP worker. This conversion copies selected channels into independent Float64 buffers and retains original timestamps and queue evidence.

String markers are event data, not waveform-filter input. Rate/timing policy is explicit; there is no implicit resampling or clock alignment.

Use the optional third argument `{ shareTimestamps: true }` when keeping both views and treating their timestamps as shared data. Waveforms still get independent buffers.

The native host and paired browser reads use this option, while a processed-only browser read can transfer a compact timestamp array without carrying the full raw frame's backing buffer.

## Bounds, ownership and shutdown

- One native process per connection; liblsl/BrainFlow acquire in their own native threads. Synchronous ABI calls, discovery and optional DSP stay out of the Node application event loop. Processes also isolate SDK global state and native faults. Per-process V8/native memory is an overhead; this increment does not claim optimal scaling for hundreds of simultaneous devices.
- One request/response in flight per native/browser session, with no hidden request queue. Consumers control when the next batch is read. Reads are nonblocking native pulls and can return null; use a small wait when empty. A slow consumer does not stop a physical producer or prevent native ring overwrite.
- Defaults: 128 samples per batch, 4096 native queued samples. Options allow 1–2048 samples per batch, 128–65536 queued samples, at most 256 channels and 65536 channel values in one batch. BrainFlow limits apply per preset. Native queues are limited in samples; arbitrary string/XML content may require larger native allocations before validation.
- Numeric native scratch buffers are reused. BrainFlow channel-major data is framed directly from views; LSL numeric input is transposed once into a reusable planar buffer. The binary frame owns its completed payload, so later native reads cannot mutate caller data. Browser numeric views share one received frame. The gateway patches a fixed request ID and forwards that frame without JSON sample expansion or a second encoding pass.
- Frames are <=2 MiB, JSON metadata <=64 KiB, optional XML <=32 KiB and each native string batch <=1 MiB. The pipe decoder holds one partial frame. Native metadata and strings are freed on success/error. Strings must be valid UTF-8. Caller-visible nonfinite numeric values remain raw; DSP reports invalid values separately.
- `native.bufferedSamples` reports observed queue occupancy, `atCapacity` indicates observed saturation and `droppedSamples` stays null: neither selected native API exposes a trustworthy exact overwritten-sample count. Original timestamps and BrainFlow package-counter rows remain available for analysis. Sequence numbers count delivered batches, not device samples.
- SDK requests default to a ten-second deadline; timeouts terminate only that session's native process. Graceful close attempts SDK stop/release, rejects pending delivery and has a two-second deadline. Its `forced` report is conservative when a graceful handshake could not be confirmed, including an already-exited host. Physical device state after an SDK fault/forced exit still needs hardware validation.
- Native idle leases default to ten seconds (configurable 1–60 seconds), checked every 500 ms; valid active calls refresh idle time when they complete. Gateway connections also expire after ten seconds without requests. Browser close terminates its worker/socket; the gateway closes its native session, with the native lease as fallback. Sources should be reopened explicitly after expiry. There is no automatic reconnection or continuous browser heartbeat.

This is a local browser bridge. Mobile native LSL plugins, standalone browser UDP/TCP, remote/LAN gateway hosting, TLS reverse-proxy support, XDF recording, arbitrary binary/video string payloads, LSL automatic recovery, and hardware-specific BrainFlow calibration remain separate work.

LSL's own LAN discovery/publication follows its SDK configuration and has a separate trust boundary from the token-protected browser gateway.

## Evidence and lab

Run the existing main package build/tests first, then the optional package tests. On this Windows x64 host: 171 main tests passed; six gateway lifecycle/access tests passed; 13 tests exercised actual liblsl 1.17.7 and BrainFlow 5.19.0 native libraries with synthetic data, with no skips.

They include all seven LSL formats, exact int64, UTF-8/NUL markers, full metadata/freeing, missing channel metadata, native DSP, deadlines/event-loop responsiveness, idle release and caller ownership after scratch-buffer reuse.

The optional package's public TypeScript declarations were checked strictly.

The [native lab](../../examples/native.html) ran a real synthetic LSL outlet through native inlet → binary gateway → actual browser module worker/filter → uplot-webgpu.

Final run: **61,312 samples / 1,916 worker batches / zero invalid values / zero clock gaps / no browser warnings or errors**. Test streams and native processes were stopped afterward.

These results do not establish physical EEG/EMG compatibility, accuracy, multi-host clock precision, sustained maximum throughput, mobile support or battery use.

The optional package's [setup and executable lab](../../../health-codec-node/README.md) explain native SDK paths and how to repeat it. No API key or cloud account is involved. Packages remain private/unpublished.

Primary references: [official LSL language bindings](https://labstreaminglayer.readthedocs.io/info/language_wrappers.html), [LSL protocol overview](https://github.com/sccn/labstreaminglayer/blob/master/docs/info/user_guide.rst), [liblsl C inlet API](https://github.com/sccn/liblsl/blob/v1.17.7/include/lsl/inlet.h), [liblsl releases](https://github.com/sccn/liblsl/releases/tag/v1.17.7), [BrainFlow installation](https://brainflow.readthedocs.io/en/stable/BuildBrainFlow.html), [BrainFlow native ABI](https://github.com/brainflow-dev/brainflow/blob/5.19.0/src/board_controller/inc/board_controller.h), [BrainFlow data format and timestamps](https://brainflow.readthedocs.io/en/stable/DataFormatDesc.html), [Koffi pointer decoding](https://koffi.dev/values).

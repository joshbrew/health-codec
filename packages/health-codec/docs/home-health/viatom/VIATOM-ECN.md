# ECN110: demand access and explicit streaming/control

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact common workflow](#compact-common-workflow)
- [Explicit push and recording controls](#explicit-push-and-recording-controls)
- [Native I/O and exact layouts](#native-io-and-exact-layouts)
- [Identity, hosts and source evidence](#identity-hosts-and-source-evidence)

</details>
<!-- end guide navigation -->

Import `health-codec/local/viatom/ecn`. This is the independent ECN model110 dispatcher, not another name for ER1/ER2/ER3 or Lepod. It has its own byte-waveform decoder and reuses the canonical Viatom A5 framing, CRC, connection ownership, demand cursor, deadlines and file transfer. There are no runtime dependencies, vendor SDKs or automatic backend downloads.

The selected profile is `ecn-sdk139-demand`. A caller must select a quiescent/demand-capable device and explicitly choose `responseCounter: "echo-request"` or `"preserve"`. Opening sends only state03. Unrequested push packets fail the session; it never starts/stops streaming or collection to make the radio fit this profile. The separate `ecn-sdk139-stream` profile adds explicit acknowledged controls and bounded device-push acquisition through the same canonical engine.

## Compact common workflow

Use an already granted, disconnected Web Bluetooth or Capacitor-compatible device facade. The shared GATT layer owns the new connection and disconnects it on close; an already connected or leased device is rejected.

```js
import { createHealthApi } from 'health-codec/api';
import {
  viatomEcnDevice,
  viatomEcnGatt,
} from 'health-codec/local/viatom/ecn';

const granted = await navigator.bluetooth.requestDevice({
  filters: [{ name: 'ECN' }],
  optionalServices: [viatomEcnGatt.service],
});
const options = {
  profile: 'ecn-sdk139-demand',
  responseCounter: 'echo-request', // reviewed behavior of this selected radio
  source: {
    targetUserId: 'authorized-user',
    connectionId: 'ecn-session',
    deviceId: granted.id,
    transport: 'ble',
  },
  expectedDeviceId: granted.id,
  device: granted,
};
const board = createHealthApi({
  board: viatomEcnDevice(
    { ecg: true, activity: true, events: true, profile: true },
    options,
  ),
}).device('board');
await board.start({});

try {
  const result = await board.getEcg();
  if (result.status === 'ok') {
    const wave = result.data.ecg;
    const firstChannel = wave.values.subarray(0, wave.pointsPerChannel);
    // result.raw retains state, complete native frame and host receipt clock.
  }
  const state = await board.getActivity();
  const reportedDiagnosis = await board.getEvents();
  const collectBuffer = await board.api.connection().getCollectData();
} finally {
  await board.disconnect();
}
```

Select only the getters the app needs. Literal types expose only those getters and the full native `.api.connection()` methods. There is no ECN heart-rate, accelerometer, PPG, sleep or INFO getter without a documented format. `getActivity` returns the source device state; it does not invent physical activity units. `getEvents` returns reported diagnosis JSON, not inferred diagnoses or a normalized medical event interpretation.

All common routes share one exclusive demand cursor. `getEcg` issues06, `getActivity` issues03, `getEvents` issues07, and `getProfile` returns cloned startup metadata without I/O. Empty waveform/diagnosis replies return null internally and use the existing bounded idle backoff. An empty native `read()` or `getDiagnosisResult()` still returns its complete typed reply. A continuous consumer requests the next packet only when it advances; an idle handle has no poller, queue history, prefetch or keepalive. Concurrent native/common operations fail busy. Getter abort closes the owned session through the shared lifecycle.

## Explicit push and recording controls

Use `createViatomEcnStream` or `viatomEcnStreamDevice` with `profile: "ecn-sdk139-stream"`. Demand and push contracts are separate typed facades over one native engine and one common projection. The demand handle still has no controls; neither profile silently switches to the other.

```js
import { createHealthApi } from 'health-codec/api';
import { viatomEcnStreamDevice } from 'health-codec/local/viatom/ecn';

const board = createHealthApi({
  board: viatomEcnStreamDevice(
    { ecg: true, activity: true, profile: true },
    {
      ...options, // source and exactly one granted disconnected device or host link
      profile: 'ecn-sdk139-stream',
      startup: { realtime: true }, // explicit01 command, after status03
      maxQueuedPackets: 32,
      maxQueuedBytes: 1024 * 1024,
    },
  ),
}).device('board');
await board.start({});

try {
  const ecg = await board.getEcg(); // consumes pushed06/08, never sends a data poll
  const api = board.api.connection();
  const started = await api.startCollect(); // explicit04, native status1 ACK
  // Consume further data while the device collects.
  const stopped = await api.stopCollect(); // explicit05, independent of realtime
  await api.stopRtData(); // explicit02, independently acknowledged
  // Queued/tail packets remain readable until disconnect.
} finally {
  await board.disconnect(); // detaches only; does not automatically issue02/05
}
```

`startup` is optional. Without it, readiness sends only 03 and accepts device-pushed06/08 without starting anything. `startup: { realtime: true, collection: true }` requests01 then04 once after status 03; each requires a matching command/counter and status 1 before ready resolves. Empty startup objects, unknown keys and false values are rejected; omit an effect to leave it untouched. Failed startup closes the owned link without sending compensating measurement writes. Applications that require device-state recovery must explicitly reconnect and review native state before further controls.

The native stream handle offers `startRtData()`01, `stopRtData()`02, `startCollect()`04 and `stopCollect()`05. Each request has an empty body and returns `ViatomEcnControlReceipt`: source, literal control name, `acknowledgement: "native-status-1"`, original frame/payload/counter/status, host receipt clock and provenance. ACK payloads are not guessed or discarded. Metadata and close report hold separate snapshots of only the last successful realtime and collection receipts. These are command acknowledgements, not observed physical acquisition state. A returned receipt cannot mutate stored metadata. Failed or missing ACKs close through the canonical lifecycle and never fabricate success.

The device may send waveform data before, during or after an ACK. Streaming accepts only status 1 packets06/08, with the existing exact waveform layout; unexpected commands/status/CRC/layout close the session. Source packet counters are preserved independently of command-response counter policy. The bounded decoder permits fragmented push frames even when no command is pending. Stop acknowledgements do not clear already queued packets or suppress in-flight tail packets. Stopping realtime does not stop collection, and stopping collection does not stop realtime. No settings, clock, reset or implicit device restore is added.

`read()` on the native stream handle is a nonblocking FIFO pull returning a typed `ecn-live`06 or `ecn-collect`08 reading, or null when empty. No native data poll, polling timer, prefetch promise or background drain runs. Empty common pulls reuse the shared adaptive idle backoff. Common `getEcg` projects the queued waveform; `getActivity` projects state from the next queued packet, including a packet with an empty waveform. Both consume the same exclusive cursor; calls do not fan out or replay packets. `getProfile` is cached metadata; `getEvents` retains explicit07 diagnosis queries. Native `getState`, `getDiagnosisResult`, `listFiles` and `readFile` remain available and allow push packets to queue around their distinct command replies.

The streaming handle intentionally has no `getCollectData()`08 demand query: an unsolicited08 packet can be indistinguishable from a requested08 reply, especially under preserve-counter policy. Use its queued08 readings or close and open the explicit demand handle. Likewise, `read()` never sends06 while push06 is possible.

Queue defaults are 32 complete packets and 1 MiB, hard 4096 packets and 64 MiB. The O(1) ring charges each retained envelope, separate payload copy and decoded snapshot: `frame.raw.length + 2 * frame.payload.length`. This byte budget covers packet backing stores, not object overhead, parser scratch, metadata or a concurrent file allocation. Overflow fails closed before decoding/retaining another packet; it never overwrites older readings. Admission/dequeue are synchronous, with no per-notification async job. Consumers should stop realtime explicitly before a long file operation if they cannot drain at the incoming rate.

`stats()` reports `pushedPackets`, `deliveredPackets`, `queuedPackets`, `queuedBytes`, `discardedPackets` and explicit query `polls`. Successful pushes and explicit state/diagnosis queries share a monotonic reading index; ACKs/files/startup do not advance it. Close/abort/fault release retained packets and report discarded count. Close is idempotent, returns last control receipts, and always retains `nativeAcquisitionStopped: false`; a radio detach cannot prove that acquisition or recording stopped. A fault during an explicit control preserves uncertainty even when a device might have received that command.

The same module can live in the optional authenticated acquisition worker described in [SERVER.md](../../api/SERVER.md). Startup effects belong to the host's authorized device definition. Generic remote getters do not expose arbitrary native control invocation; applications can bind the typed native controls to their own explicitly authorized request handlers. No Node backend is imported into the browser entry.

## Native I/O and exact layouts

`createViatomEcn(options)` exposes `ready`, `metadata()`, `read()`, `getState()`, `getCollectData()`, `getDiagnosisResult()`, `listFiles()`, `readFile()`, `stats()` and idempotent `close()`. Native query methods return typed `data`, original `frame`, `source`, a monotonically increasing successful query `index` and `clockBasis: "host-receipt"`. Startup, metadata and file operations do not advance the query index.

| Method / command | Request | Selected response / output |
| --- | --- | --- |
| Startup and `getState` /03 | Empty | At least 4 bytes: u8 state, u16LE durationRaw, u8 mode; every extension byte preserved |
| `read` /06 | Empty | State10 + u8 channels + u16LE pointsPerChannel + exactly channels×points bytes |
| `getCollectData` /08 | Empty | Same layout as06, kind `ecn-collect`; reads an existing buffer without starting collection |
| `getDiagnosisResult` /07 | Empty | Strict UTF-8 JSON object with `DiagnosisResult` array; original object and raw text bytes retained |
| `listFiles` /F1 | Empty | Unsigned u8 count followed by exactly count×16-byte UTF-8 filename slots |
| `readFile` /F2 | Name16 +zero u32LE offset | Exactly four-byte u32LE total size |
| File chunks /F3 | Absolute u32LE byte offset | Nonempty bytes up to remaining size; no silent clipping |
| File close /F4 | Empty | Successful command acknowledgement; original END frame retained |

All commands use A5/cmd/~cmd/status/u8-counter/u16LE-length/payload/CRC8 with polynomial07. Requests have status 0; this selected response profile requires status 1. Request counters wrap0..254. Echo policy requires an exact counter match. Preserve policy retains the peer counter, while still requiring the outstanding command and status; it cannot prove the identity of a stale same-command reply. There is no heuristic retry or policy switch.

### Native byte waveform

`ViatomEcnWave` exposes `channels`, `pointsPerChannel`, `organization: "channel-major"`, `values: Uint8Array`, a zero-copy `sdkSignedValues: Int8Array`, `raw`, `unit: "native-count"` and `sampleRateHz: null`. Channel i occupies `[i*pointsPerChannel,(i+1)*pointsPerChannel)`. The Java SDK exposes `byte[]`, so the signed view preserves that representation without imposing signed 16 ECG, lead names, scaling, sentinel rules or filtering. Both views reference the same owned data snapshot; consumers should treat returned buffers as read-only. All byte patterns survive.

State codes, mode, duration word, reserved bytes and raw state survive. Duration units, sample cadence, acquisition timestamps, continuity, loss counts and clinical scales are unestablished. Host receipt time is never substituted for an acquisition clock. No timezone, sample interpolation or duration-to-UTC conversion is applied.

### Diagnosis and files

The diagnosis type contains `entries: readonly ViatomEcnJson[]`, `diagnoses: readonly string[] | null`, `json` and `raw`. The string view is available only if every entry is a string; future object/number/null entries survive intact. Bounds are 256 diagnosis entries, depth 32 and 4096 JSON nodes, plus the payload cap. Malformed UTF-8, nonfinite numbers, missing/wrong-shaped arrays and trailing NULs are rejected. Unknown fields, including inert JSON prototype-named properties, are preserved without merging them into application settings.

File names are exact UTF-8, at most 16 encoded bytes; full16-byte names are accepted. Short slots require all-zero NUL padding. Source order, duplicates, spaces and valid Unicode are retained; empty/all-whitespace, control characters, path separators, dot names, malformed Unicode and overlong requests are rejected rather than normalized or truncated. The source SDK treats its file count as signed; this adapter preserves the underlying unsigned byte through255. `listFiles` does not download files.

```js
import { createViatomEcn } from 'health-codec/local/viatom/ecn';

const native = createViatomEcn(options); // use after the common handle disconnects
try {
  await native.ready;
  const { files } = await native.listFiles();
  if (files.length) {
    const file = await native.readFile(files[0].name, {
      maxBytes: 4 * 1024 * 1024,
      onChunk: async ({ offset, total, raw }) => {
        // Awaited observer; the engine retains no chunk history.
      },
    });
    // file.bytes is the complete opaque file, not an assumed EDF/SCP/ER recording.
  }
} finally {
  await native.close();
}
```

The canonical F2–F4 engine allocates once after checking size, requests absolute offsets, awaits observers, and attempts END on recoverable transfer errors. It never returns partial success or infers an empty-file contract. Defaults:4 MiB, 8192 chunks, 120s. Hard caps:64 MiB, 65536 chunks, 3600s. Per-command timeout defaults 5000 ms/hard 300000 ms; close defaults 2000 ms/hard 30000 ms; native payload defaults 8192/hard 65535 bytes; write pause defaults 0/hard 1000 ms between bounded writes. File observers receive raw chunks after the engine has copied them, so they cannot alter the completed file. `close()` reports `fileReadClosed` separately and always reports `nativeAcquisitionStopped: false`: detaching cannot establish that recording has stopped.

## Identity, hosts and source evidence

The SDK's ECN INFO, clock-sync and reset helpers are stubs. Startup therefore requests state03 rather than a guessed INFO/E1 handshake. The standalone reply has a four-byte minimum; waveform packets retain a separate ten-byte state area. Both preserve all remaining bytes. The pure status decoder defaults to 8192 bytes with hard 65535. Metadata names `model: "ECN"`, `sdkModelId: 110`, and `identity: "selected-link-no-native-serial"`; a granted link is not an attested native serial. Source routing is snapshotted before opening. Exactly one `device` facade or `openLink(signal, fail)` provider is accepted. A host link must return the exact expected id and honor the canonical owned link/close contract. Browser and Capacitor reuse the reviewed service/characteristics in `viatomEcnGatt`; no first-device scan or silent fallback occurs.

For Node, place `viatomEcnDevice` and an explicit byte-link provider in a device module and return it from `createDevices()`, then use the existing optional `health-codec-node/server` acquisition worker. [Server setup](../../api/SERVER.md) documents authentication, allowed devices/origins, HTTP and sockets. The main browser package imports no Node or vendor backend. The worker HTTP test checks auth denial, user ownership, native profile, unsigned/signed typed arrays, state and diagnosis transport. Standard RPC serialization preserves types/bytes but does not promise shared-buffer aliasing across the wire.

Pinned manufacturer source: [LepuDemo](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c), commit `c6b54051b44bf4cbc106d03477f252e7964a0b5c`; [README ECN section](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#ecn-bluetoothmodel_ecn). The pinned [SDK1.3.9 artifact](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar) SHA256 is `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. Static selector110 → `doab.doca`; commands `doad.ifan`, envelope `doad.ifb`, diagnosis `doad.ifba`, data/state/wave `doad.ifbc`/`ifbd`/`ifbe`, file-list `doae.doei`, request CRC table `doaj.doae.doab`, receive CRC `doad.dobm`, GATT manager `doab.docb`. Only protocol/public data flow was inspected; SDK execution, private signing/key extraction and SDK redistribution are not part of this implementation.

Demand baseline validation:16 focused tests +99 affected ECG/model/monitor/BP2 tests, one authenticated worker HTTP test +two worker regressions, strict positive/negative consumers, 65536 independently generated duration vectors, six waveform dimension vectors, 24 independent request packets and all 256 request CRC table entries. Streaming increment:16 new +115 affected focused tests, one new authenticated worker HTTP +two worker regressions, strict demand/stream getter/control hints, 65536 independent minimum-four-byte status vectors, 12 control command/counter packets and all 256 independent receive CRC table entries. This is selected code/type/synthetic/static-source coverage. Physical ECN, sustained mobile/radio behavior, other firmware, whole-file format/integrity and established medical units remain open. The [numbered queue](../../../../../docs/health-codec-priority-queue.md) now records group 13 complete, with 13/15 Wellue groups implemented and group 14 home vitals next.

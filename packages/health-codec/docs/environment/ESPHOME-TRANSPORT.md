# ESPHome native transport

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Startup and ownership](#startup-and-ownership)
- [Native data,commands and hints](#native-datacommands-and-hints)
- [Efficiency,workers and cleanup](#efficiencyworkers-and-cleanup)
- [Evidence and development checks](#evidence-and-development-checks)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/esphome.svg" width="22" height="22" alt="ESPHome"> Priority10 / ESPHome native substep3b implements an optional **Node22+ TCP/Noise session**. The [pure wire codec3a](ESPHOME-NATIVE.md) and [selected device/common getters3c](ESPHOME-DEVICE.md) remain independently selected. [Final review4/4](ESPHOME-FINAL.md) records permissions,model and deployment limits;this transport is usable directly.

```ts
import { connectEsphomeNative } from 'health-codec-node/esphome';

const node = await connectEsphomeNative({
  host: '192.168.1.50', // Host-selected IP literal;port defaults6053.
  encryption: {
    mode: 'noise',
    psk: await hostSecrets.get('bedroom-esphome'),
  },
  expectedName: 'bedroom',
  expectedMac: 'aa:bb:cc:dd:ee:ff',
  targetUserId,
  connectionId,
});

try {
  await node.send('SubscribeStatesRequest', {});
  for await (const reading of node.messages) {
    const event = reading.event;
    if (event.kind === 'message' && event.name === 'SensorStateResponse') {
      await save(event.message.data, event.message.raw, reading.wireBytes);
    }
  }
} finally {
  await node.close();
}
```

Select `health-codec-node` only in the host that wants native TCP. Importing this entry opens nothing. Byte-port code loads at connect; Noise/OpenSSL crypto loads only for `mode:'noise'`. There is no external SDK, Python, Noise package, native binary, device backend or protobuf runtime to install for production. Browser applications use a host-owned worker/server/gateway or the separate [browser-native web routes](ESPHOME.md); a browser import never acquires arbitrary TCP access.

## Startup and ownership

Configure ESPHome's native `api` and its encryption key on the node first. Supply that existing32-byte key as canonical padded base64 or a32-byte `Uint8Array`. Key byte inputs are copied; caller buffers remain unchanged. Extra whitespace/invalid base64, shared-memory views and the all-zero provisioning key reject. This library does not generate/provision/rotate a node's key, flash firmware, change WiFi, discover nodes or negotiate an older password login. Keep secrets in host configuration rather than readings or source code.

`connectEsphomeNative()` owns one explicit IP/port and completes TCP, Noise, Hello and DeviceInfo within one startup deadline. It advertises the pinned native API1.19 and requires major1; the server's minor/version/fields remain visible in `peer.hello` and `peer.deviceInfo`. Known fields/types cover the pinned2026.10.1 schema; an older/different minor does not establish every feature's availability. Check native capabilities and compiled firmware before using a specific command or proxy.

The initial Noise server name/MAC are plaintext labels and are **not bound into the Noise transcript**. The session rechecks them against authenticated encrypted Hello/DeviceInfo replies before returning. Optional `expectedName` is exact; MAC comparison ignores hexadecimal case while original native labels stay untouched. `peer.authenticated:true` means successful PSK possession and encrypted label consistency. A shared key holder can assert labels; these checks are not unique physical-device attestation, patient identity or application authorization. Plaintext has `authenticated:false`.

Explicit plaintext is available only on a private/loopback/link-local IP route:

```ts
const node = await connectEsphomeNative({
  host: '127.0.0.1',
  port: 6053,
  encryption: { mode: 'plaintext', allowInsecureLocal: true },
  targetUserId,
  connectionId,
});
```

This does not authenticate the peer or encrypt the data. There is no fallback between modes, no DNS/mDNS discovery and no implicit provisioning key. The host controls network reachability, PSK custody, authorized users, resource selection and any permission boundary around its server.

## Native data,commands and hints

`send(name,data)` exposes the pinned **client/both-direction messages** with their concrete native I/O hints. Server-only messages and nested-only shapes reject; the removed password-authentication workflow is absent from its type union. Commands, proxy writes and key-change requests remain available as explicit native messages, so the low-level transport does not hide device functionality. Sending a command is the host's policy decision and may actuate hardware or change configuration. The library automatically sends only Hello/DeviceInfo setup and driven peer ping/disconnect acknowledgements. It does not subscribe to states/logs, camera, Bluetooth, serial or other feeds automatically.

```ts
await node.send('ListEntitiesRequest', {});
await node.send('SubscribeLogsRequest', { level: 6, dump_config: false });
await node.send('BluetoothGATTReadRequest', {
  address: 18446744073709551615n,
  handle: 1,
});
```

Native availability and command responses depend on the actual firmware/device configuration. The low-level call acknowledges **local socket writing**, not remote receipt or successful execution. Consume and correlate the relevant native reply/status yourself; the selected-device workflow is the next increment. Discovery completion is the native `ListEntitiesDoneResponse`; this transport does not manufacture a device list, match an entity to a person or normalize a scalar into PPG/EEG.

`messages` is one demand-driven async cursor; only one outstanding `.next()` is permitted. Drive it while acquiring data so native PingRequest/DisconnectRequest can be read and acknowledged. Both requests still appear as native records; disconnect delivers its final record and closes. A host that pauses the cursor also pauses peer-control processing. No hidden reader, keepalive timer, reconnect loop or historical recording queue is installed. Returning from the iterator or calling `.return()` closes the session.

Valid non-setup server records arriving before readiness are retained in order in a bounded startup buffer (at most 16 records/64 KiB expanded estimate). They are delivered before later wire records, with their original receipt/raw data. This preserves requests such as `GetTimeRequest` without manufacturing a host clock or silently discarding native features; the host can explicitly send its chosen `GetTimeResponse`. Excess early traffic closes with `capacity`. Startup ping acknowledgements are sent once, even if their records are delivered later.

Each record contains:

| Property | Meaning |
| --- | --- |
| `event` | Discriminated known native message/expected data, or opaque unknown future ID |
| `event.message.raw` | Exact owned protobuf bytes and original top-level TLV spans for known messages |
| `event.packet` | Exact plaintext frame or authenticated/decrypted Noise type/length body, including declared payload and trailing native padding |
| `wireBytes` | Original outer ciphertext frame for Noise, or original plaintext frame |
| `source` | Fixed application user/connection labels, adapter `esphome-native`, transport `tcp` |
| `receivedTimeMs` | Receipt of the final host TCP chunk; not a device sampling clock |
| `security` | Explicit selected `noise` or `plaintext` |

All 184 native shapes remain available, including binary log/audio/camera/proxy data. No implicit string decoding, JSON conversion, units, UTC or missing-value replacement occurs. Fields are wire-present only; explicit zero, false, empty values and omitted protobuf defaults remain distinct. Numeric64-bit fields stay `bigint`. Unknown future message IDs remain opaque with their original bytes; known client-only messages arriving from the server reject as a protocol error.

`peer.hello` and `peer.deviceInfo` preserve the same concrete native record types from startup. `peer.serverHello` retains the original plaintext labels/bytes for Noise. `.api.port` exposes the exact owned TCP byte port and its full native socket tools. Direct host reads/writes/listeners there are a privileged escape hatch:they bypass framed-session coordination and can corrupt sequencing, issue controls or change ownership. Keep ordinary application traffic on `send()` and `messages`.

## Efficiency,workers and cleanup

The owned paused TCP port applies readable backpressure. One bounded chunk and one exact-sized current frame are retained; there is no completed-message archive. Encrypted data is exposed only after successful AEAD tag verification. Each direction has an independent monotonic64-bit nonce; replay, tag failure, counter exhaustion and malformed frames close acquisition. No nonce reset, retry of encrypted writes or automatic rekey is attempted. Crypto uses Node/OpenSSL X25519, secure ephemeral generation, SHA256, HMAC and ChaCha20-Poly1305; the JavaScript layer composes the fixed Noise pattern rather than implementing those primitives.

Writes serialize through a bounded FIFO. Capacity rejection occurs before nonce consumption/queueing; caller shape errors leave the valid session open. A partially failed write closes the session. A frame is split across configured TCP write chunks under one actual-write deadline. Reads assemble arbitrary byte splits/coalesced frames; partial-frame active network waiting is bounded separately from an idle read and excludes consumer pauses. A task yield every 64 delivered native messages keeps timers and cancellation responsive. Run the owner inside a Node worker/server worker for sustained feeds or processing; no worker or second backend is spawned implicitly.

| Option | Default / bounds |
| --- | --- |
| `startupTimeoutMs` | 10s total TCP+Noise+Hello+DeviceInfo; 1 ms..300s |
| `readTimeoutMs` | 30s per active host read; 1 ms..300s; explicit `null` disables idle deadline |
| `frameTimeoutMs` | 10s cumulative network waiting on a partial frame; 1 ms..300s |
| `writeTimeoutMs` | 10s per actual serialized frame write; 1 ms..300s |
| `closeTimeoutMs` | 2s; 1 ms..30s |
| `maxPayloadBytes` | 65,515; Noise max 65,515, plaintext max 65,535 |
| Handshake frame | At most 128 bytes before body allocation; current empty-payload handshake shape required |
| `maxChunkBytes` | 64 KiB; 7 bytes..1 MiB |
| `maxBufferedBytes` | 1 MiB paused native buffer; 64 KiB..16 MiB |
| `maxPendingWrites` | 4 including active request; 1..64 |
| `maxPendingWriteBytes` | 256 KiB expanded frame budget; 32 bytes..8 MiB |

These are library budgets; actual firmware may have smaller compiled limits. Close publishes one idempotent ownership promise before abort callbacks, clears held chunks, rejects queued work, aborts the native port and waits for bounded native cleanup and the serialized write tail. `.closeResult` reports `{forced,pendingRequests}`; startup errors expose the same optional receipt through `EsphomeNativeStartupError`. Forced cleanup means the native backend has not fully acknowledged, not that a socket/device/key was revoked. Caller-owned key buffers remain untouched; owned key buffers are wiped where possible, but JavaScript/OpenSSL heap erasure is not guaranteed.

The actual worker proof runs TCP, Noise, decryption, native parsing and cleanup in a Node module worker. A host can register the separately selected `esphomeNativeDevice` in the existing authenticated server worker; the transport entry itself does not load that common device/cache/getter layer.

## Evidence and development checks

38 focused tests cover independent deterministic Noise handshake/hash and directional nonce vectors, real encrypted/plaintext TCP peers, identity tampering, wrong keys, tag tampering, replay, unknown IDs, maximum 65,535-byte ciphertext, seven-byte chunking, binary logs, startup-record preservation, queue limits, deadlines, abort/reentry and timer fairness. The independent peer uses Python `noiseprotocol0.3.1` and `cryptography50.0.2` in a test-only environment. They are not production dependencies or shipped backends. A separate module-resolution proof confirms inert import, plaintext without Noise/crypto and encrypted-only dynamic crypto loading. Actual Node-worker and offline two-package installed checks include strict consumer compilation against the installed declarations.

To reproduce the independent tests, install the reference into a development-only directory and set `PYTHONPATH` for the test process; then run `node --test packages/health-codec-node/tests/esphome.test.mjs`. Deterministic private keys exist only in reference fixtures; the public transport always generates fresh X25519 keys. Package scanners exclude test keys, Python wheels, native binaries and temporary tools. No live ESPHome firmware, PSK account, physical sensor, other-platform crypto build or sustained hardware acceptance is claimed; those remain priority 1, last.

From the repository root in PowerShell:

```powershell
python -m pip install --target .temp/esphome-noise-oracle noiseprotocol==0.3.1
$env:PYTHONPATH=(Resolve-Path .temp/esphome-noise-oracle).Path
node --test packages/health-codec-node/tests/esphome.test.mjs
node packages/health-codec-node/scripts/check-esphome-transport-worker.mjs
```

The worker proof's [small worker module](../../../health-codec-node/tests/esphome-transport-worker.mjs) shows the ownership pattern; the [public declarations](../../../health-codec-node/src/esphome.d.ts) enumerate every setup option, record and native session method. These development checks launch only loopback protocol peers with test keys.

[Source contract](../../src/integrations/esphome/transport-source.json) · [Native codec guide](ESPHOME-NATIVE.md) · [Web device guide](ESPHOME.md) · [Tracked queue](../../../../docs/health-codec-priority-queue.md)

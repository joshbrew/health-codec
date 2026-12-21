# Moticon Endpoint TCP: selected step2/3

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Local setup](#local-setup)
- [Native handles and schema integration](#native-handles-and-schema-integration)
- [Worker/server composition](#workerserver-composition)
- [Demand,bounds and cleanup](#demandbounds-and-cleanup)
- [Validation and remaining work](#validation-and-remaining-work)

</details>
<!-- end guide navigation -->

`health-codec-node/moticon/endpoint` adds a read-only incoming TCP listener for
the OpenGo App's custom Endpoint workflow. The optional Node package uses only
built-in networking and the [core framing reader](MOTICON-ENDPOINT.md).
All protobuf payloads remain opaque. No SDK, Python process, native library or
protobuf dependency is downloaded.
[Step 2 evidence](../../evidence/audits/moticon-endpoint-step2-audit.json).

## Local setup

```js
import { createHealthApi } from 'health-codec/api';
import { moticonEndpointDeviceNode } from 'health-codec-node/moticon/endpoint';

const insole = createHealthApi({
  insole: moticonEndpointDeviceNode(
    { activity: true, profile: true },
    {
      profile: 'opengo-guide-3.4-u16be',
      source: {
        targetUserId: 'wearer',
        deviceId: 'opengo-app',
        connectionId: 'session-unique-id',
        transport: 'tcp',
      },
      tcp: {
        localAddress: '192.168.1.10',
        localPort: 9999,
        remote: { address: '192.168.1.20' },
      },
    },
  ),
}).device('insole');
await insole.start({}); // listener ready;the phone may connect afterward
try {
  console.log(await insole.getProfile()); // no byte read
  for await (const reading of insole.stream('activity')) {
    if (reading.status === 'ok')
      await consume(reading.raw.frame.payload, reading.raw);
  }
} finally {
  await insole.disconnect();
}
```

Replace both example addresses with the laptop's selected interface and the
phone's source address. Configure the corresponding destination IP/port in the
OpenGo App. The IP filter is an explicit host policy; it is not authenticated
wearer identity, TLS, pairing or consent. `source` is a host attestation. If a
source port is known, `remote.port` additionally pins it; otherwise its ephemeral
value is recorded in `tcp().stats().peer`. IPv4/IPv6 families must match; IPv6
listeners are IPv6-only, with canonical literal comparison. No DNS, discovery,
cloud access, automatic pairing or reconnect is performed.

Only empty common setup objects are accepted. Source, binding, peer, limits and
profile are snapshotted at registration; mutating application options afterward
does not change the selected device. Registration opens no socket.

## Native handles and schema integration

```js
import { createMoticonEndpointNode } from 'health-codec-node/moticon/endpoint';

const session = await createMoticonEndpointNode(hostOptions);

try {
  console.log(session.tcp().address(), session.tcp().stats());
  const reading = await session.read();
  // Optional application-owned matching vendor schema:
  const decoded = AuthorizedEndpointMessage.decode(reading.frame.payload);
  await consumeDecoded(decoded, reading); // original bytes/receipt/source stay available
} finally {
  await session.close();
}
```

`AuthorizedEndpointMessage` is an application-supplied decoder from matching
authorized `common.proto`/`service.proto`; it is not provided by this package.
The reader never guesses protobuf fields, discards initial messages, rounds values,
assigns SDK units or mistakes a sensor-side timestamp for host receipt time.
It retains empty envelopes and all setup/metadata/control payload bytes.
No pressure/force/motion/recording getter or write command is inferred.

The common handle retains `insole.api.connection().tcp()` with full TypeScript
hints. Native session `metadata/read/stats/close` are unchanged; `stats()` reports
decoder counts, while `tcp().stats()` reports listener/peer/buffering/delivered
chunk counts. `receivedTimeMs` is host dequeue time for the chunk completing the
envelope, not wire-arrival/acquisition time. `receivedPacketIndex` is only local
envelope order. `openMoticonEndpointTcpPort(binding)` is also available for an
explicit host byte-port workflow; await its `ready` before reading `address()`.
Port0 requests an OS-assigned destination port. Do not interleave transport
`read()` with session/common reads:they share one byte cursor.

## Worker/server composition

The Node example `health-codec-node/examples/moticon-endpoint-devices.mjs` is a
trusted device-map module. Set `HEALTH_CODEC_MOTICON_LOCAL_ADDRESS`,
`HEALTH_CODEC_MOTICON_LOCAL_PORT` and `HEALTH_CODEC_MOTICON_PHONE_ADDRESS` in
the server process. It exports one device using the server's scoped identity.

```js
import { startHealthDemoWorker } from 'health-codec-node/server';

const server = await startHealthDemoWorker({
  moduleUrl: new URL(
    './node_modules/health-codec-node/examples/moticon-endpoint-devices.mjs',
    import.meta.url,
  ),
  ownerId: 'wearer',
  deviceIds: ['insole'],
  allowedOrigins: ['https://your-app.example'],
  sockets: false,
});
// Deliver server.url/token only to the authorized application.
```

```js
import { connectHealthServer } from 'health-codec/api/remote';

const client = await connectHealthServer(serverUrl, { token });

const insole = await client.start('insole', {});

try {
  await consume(await insole.getActivity());
} finally {
  await insole.disconnect();
  await client.close();
}
```

The existing server runs acquisition in a Node worker and serializes typed data
using the canonical health wire format. Its configured `setup:{}` overrides
client setup input; remote callers cannot replace the listener, source, peer or
limits. Native tools are not implicitly remote commands. No write command is
registered. HTTP bearer authorization and origin policy remain the server's
responsibility; the incoming raw phone TCP connection is a distinct boundary.
Wire decoding preserves values and typed arrays; shared local object/buffer
identity is not guaranteed after serialization. Existing server/socket adapters
can use this same device map without another transport-specific backend.

## Demand,bounds and cleanup

- One accepted selected connection per listener session; additional/wrong peers
  are destroyed without parsing. A dropped connection is terminal; disconnect
  and create a new session/connectionId to accept another. `maxConnections=2`
  bounds accepted/closing native sockets to the selected socket plus a reject.
- No JavaScript packet queue, background consumer, keepalive, recording or writes.
  Paused/readable-mode TCP uses backpressure. `maxChunkBytes` defaults 64 KiB,
  range1 byte–1 MiB. Core retains at most one owned unconsumed chunk and a maximum
  65,537-byte framing workspace. Returned frames belong to consumers; consumer
  histories are outside library bounds.
- `maxBufferedBytes` defaults 1 MiB, range64 KiB–16 MiB. Checked native readable
  overflow closes with `capacity`. The configured high-water mark is a soft
  backpressure threshold, not a strict OS/driver/kernel memory cap. See
  [Node networking](https://nodejs.org/api/net.html#netcreateserveroptions-connectionlistener)
  and [stream buffering](https://nodejs.org/api/stream.html#buffering).
- `timeoutMs` defaults 15s, max 300s for binding and each demand read. Once bound,
  there is no background accept/idle timer; the first read may wait for the phone.
  One in-flight read only. Abort, deadline, malformed framing or EOF terminates
  demand I/O; there is no retry or silent reconnection.
- Complete envelopes already owned by core drain even after a peer FIN. A
  truncated final prefix/body fails visibly with core `partialBytes`; this count
  does not include bytes still buffered in Node, the OS or the phone. Live EOF
  does not claim a valid finalized protobuf recording.
- `closeTimeoutMs` defaults 2s, max 30s. Close settles pending reads, destroys all
  accepted/rejected sockets and waits for the native listener to close, including
  a bind still completing. An expired wait reports `forced:true`. Core releases
  its canonical byte-port lease only after acknowledged close and pending I/O
  settle. Socket close never claims phone/sensor acquisition stopped.

## Validation and remaining work

17 new Node checks plus 69related core/Node checks cover actual local sockets,
peer address/source-port selection, fragmented/coalesced/empty/max 65535payload
messages, no idle delivery, bind conflict/late bind, deadlines/abort, FIN/partial data,
common snapshotting, canonical worker HTTP and reopen. Strict hints, an actual
Edge module-worker HTTP/TCP proof and isolated offline core+Node install pass.
The phone sender is synthetic; no insole, real phone, vendor SDK or protobuf schema
was exercised. No physical model/rate/calibration compatibility is claimed.

[Step 3/3 final audit](MOTICON-ENDPOINT-AUDIT.md) is now complete with exact access followups.
Matching sensor schemas, direct Insole BLE/control/storage and ReGo access remain
separate contracts. Physical/account acceptance stays priority 1, last.

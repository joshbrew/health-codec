# Moticon OpenGo Endpoint: selected step1/3

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Compact common setup](#compact-common-setup)
- [Expected I/O and clocks](#expected-io-and-clocks)
- [Standalone decoder and resource bounds](#standalone-decoder-and-resource-bounds)
- [Shared lifecycle and ownership](#shared-lifecycle-and-ownership)
- [Source/model boundaries and validation](#sourcemodel-boundaries-and-validation)

</details>
<!-- end guide navigation -->

`health-codec/local/moticon-endpoint` adds independent **u16 big-endian framing**
over an explicitly authorized byte source. Every complete envelope is retained,
including metadata/setup messages and empty payloads. The payload is
**opaque protobuf**:no field numbers, SDK messages, sensor units or commands are
invented. [Source/validation evidence](../../evidence/audits/moticon-endpoint-step1-audit.json).

This is separate from [desktop numeric UDP and recorded exports](MOTICON.md).
The optional incoming Node TCP listener/worker/server route is now implemented in
[step 2](MOTICON-ENDPOINT-TCP.md); this guide records the step 1 core contract.
The browser core opens no TCP socket or BLE chooser. Direct Insole SDK/BLE,
matching protobuf definitions, device controls and physical acceptance remain
separate work. No vendor SDK/schema, Python package or native backend is required.

## Compact common setup

```js
import { createHealthApi } from 'health-codec/api';
import {
  moticonEndpointDevice,
  openMoticonEndpoint,
} from 'health-codec/local/moticon-endpoint';

const endpoint = createHealthApi({
  endpoint: moticonEndpointDevice(
    { profile: true, activity: true },
    {
      connect: (_input, signal) =>
        openMoticonEndpoint({
          profile: 'opengo-guide-3.4-u16be',
          source: authorizedSource,
          openPort: openAuthorizedByteSource,
          signal,
        }),
    },
  ),
}).device('endpoint');
await endpoint.start({});

try {
  const metadata = await endpoint.getProfile(); // no transport read
  for await (const reading of endpoint.stream('activity')) {
    if (reading.status === 'ok')
      await consume(reading.raw.frame.payload, reading.raw);
  }
} finally {
  await endpoint.disconnect();
}
```

Source identity, port opening and consumption are host/application functions.
Use a new connectionId for a new counted session. Native `openMoticonEndpoint`
provides `source,closed,metadata/read/stats/close`. A concrete connector's
additional native methods retain their types on `.api.connection()`.
Only selected `activity/profile` getters are generated. Sensor-specific getters
require a future verified SDK schema binding; there is no placeholder pressure,
force, motion or recording-control API that silently guesses the message layout.

When matching SDK definitions are available, application code can decode
`reading.frame.payload` with its explicitly supplied codec and still archive
the original envelope. This reader performs no protobuf tag/semantic validation
and does not certify that an arbitrary payload is a valid Moticon message.

## Expected I/O and clocks

`MoticonEndpointFrame` contains:

- `profile:'opengo-guide-3.4-u16be'`, `length` (payload bytes).
- `raw:Uint8Array`, exact owned two-byte prefix plus payload.
- `payload:Uint8Array`, a shared subview of raw after the prefix.

`MoticonEndpointReading` contains `source, frame, receivedTimeMs,
receivedPacketIndex, diagnostics`. Receipt time belongs to the host chunk that
completed the envelope. Multiple frames from one chunk can share that time;
it is not an insole timestamp. The index is local arrival order, not an insole
sample counter, foot ID or proof of acquisition continuity. Device clocks,
sample-rate/side/channel selection and sensor units remain inside opaque bytes.
No resampling, rounding, clock merge, first-five-message skipping or field selection
occurs. Common `reading.data.activity === reading.raw`.

The wire itself establishes only length boundaries. Metadata declares
`framing:'uint16-big-endian-payload-length', payload:'opaque-protobuf',
schema:'not-provided'`. Host source identity is not authenticated by those bytes.
The profile pins documented framing, not a firmware or protobuf-version handshake.

## Standalone decoder and resource bounds

`createMoticonEndpointDecoder({profile,maxMessageBytes?})` returns
`feed/stats/finish/close`. `feed(bytes,emit)` accepts arbitrary prefix/body
fragmentation and coalescing. Return false from emit to stop immediately after
one complete frame; the returned count is the exact consumed prefix. The caller
retains the unconsumed suffix. No queue or message history is retained.

One reusable workspace is `maxMessageBytes+2` bytes. Default/hard payload
maximum 65535; lower values including 0 are allowed. Declared sizes over the chosen
limit fail before reading/copying that body. Empty envelopes remain visible;
their semantic validity depends on the matching schema. Each emitted raw frame
owns one new buffer and payload shares it. Inputs require ordinary buffers;
SharedArrayBuffer and backing allocations over 1 MiB reject. A standalone feed is
synchronous; applications choose bounded chunks/emit backpressure or a worker.

`stats()` reports `closed, messages, consumedBytes, pendingBytes, declaredLength,
workspaceBytes`. Counter overflow rejects rather than wraps. `finish()` is for
an explicitly finite captured stream:it rejects an incomplete prefix/body and
frees workspace. It is not a live acquisition EOF receipt. Live sessions expose
source close/failure through their owned byte transport.

## Shared lifecycle and ownership

`openMoticonEndpoint` reuses the canonical cross-integration byte-port owner,
including leases, one-pending-read admission, deadline/abort, late-open cleanup
and bounded close. The same port cannot be acquired by the Endpoint and NIC
adapters simultaneously. Profile/stats cause no transport reads. Coalesced
suffixes are consumed only on later demand; there is no prefetch or keepalive.

The supplied port has `ready,closed,read(),close()`. Read returns
`{bytes:Uint8Array,receivedTimeMs:number}`. The port must settle pending work on
close and manage its own transport buffers. Library-owned chunk copies default
to 64 KiB and cap at 1 MiB; decoder workspace is at most 65537 bytes. Source/OS/backend
buffer allocations outside the library are not covered by these limits.

Options `timeoutMs` default 15s/hard 300s per setup/read; `closeTimeoutMs`
default 2s/hard 30s; `maxChunkBytes`1..1 MiB. Options and source are inert data-only
snapshots; unknown fields/accessors and malformed identity reject before opening.
Chunks are copied into bounded owned memory. Errors expose typed sanitized
codes, never payload text or native exception descriptions. A standalone emit
callback's own thrown application error is propagated after closing its decoder.

Close reports `{forced,portClosed,partialBytes,nativeAcquisitionStopped:false}`.
`partialBytes` includes retained unread chunk bytes plus decoder partial bytes;
it can include complete but unconsumed envelopes. A host that ignores abort or
never completes close can produce a forced receipt and keep its lease. Stopping
the OpenGo App, measurement, recording or sensor is not claimed. Aborting an idle
or active session also releases its decoder workspace. Full native SDK/source
controls are not automatically remote commands.

## Source/model boundaries and validation

The manufacturer [Programmer's Guide](https://moticon.com/wp-content/uploads/2023/09/AN-002-OpenGo-Programmers-Guide-A4-EN-03.04.pdf)
currently contains version 3.4, dated24June2025, despite its URL path. Pages6/7
were visually checked. It documents the framing and a mobile-app-to-endpoint
TCP-server workflow. Endpoint decoding needs `common.proto` and `service.proto`;
direct insole access needs `common.proto` and `insole.proto` plus BLE handling.
No schemas have been supplied/redistributed or their field numbers inferred.
The guide's SDK sensor representations differ from desktop text/UDP units.
Its feature matrix also separates Endpoint reception from Insole SDK controls.

[Original research example](https://github.com/Huawei-UTwente/WearableMeasurementSystem/tree/f2560f8fea9464ebf3fedf0619c9ee0b718f9941)
corroborates the framing but imports a separately placed Endpoint SDK. It drops
initial messages, rounds selected values and accumulates recordings; those behaviors
are not adopted. Research/vendor code is inspected only, not executed/copied or
bundled. The public `moticon-opengo` package is a desktop export/report reader,
not the missing Endpoint/Insole protobuf definitions.

16 new focused tests plus 44related Moticon/NIC checks cover framing boundaries,
maximum/empty payloads, callback faults, shared leases, deadlines/abort, late opens,
common source/frame/progress fences and concrete native hints. Independent
Python stdlib framing vectors check512 synthetic envelopes and exact concatenated
raw bytes; they are not a vendor capture or protobuf-schema acceptance. Actual
Edge module-worker host-feed and isolated core-package proofs require no SDK.
No phone, insole, BLE profile, physical rate/calibration or real SDK was exercised.

[Step 2/3](MOTICON-ENDPOINT-TCP.md) now adds the optional host-fixed incoming Node TCP listener, peer/ownership policy,
worker/server hooks and supplied-schema integration boundaries. Next step 3:final
source/model/resource/lifecycle audit. Direct BLE, SDK controls/storage and ReGo
backend access remain separate contracts. Physical acceptance is priority 1, last.

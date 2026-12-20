# Philips IntelliVue read-only Data Export sessions

<!-- generated overview -->

[Driver directory](../README.md#clinical-and-laboratory) · [Guide](../../../docs/clinical/INTELLIVUE.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected2015 guide readonly UDP association/poll session**

Independent native decoder, capability and worker/reference proof. Other releases, serial framing and physical monitor acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Choose a route** · Network feed. Expand the other options below for their setup and examples.

### Network feed · `intellivueDevice`

#### Setup

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Pass the [connection or input settings](../../../docs/clinical/INTELLIVUE.md) as `setup`. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`mapping` uses `IntellivueMapping`. `input` uses `IntellivueDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { intellivueDevice } from 'health-codec/clinical/intellivue';

const sensor = intellivueDevice(mapping, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  if (!device.capabilities().read.includes(metric)) {
    throw new Error('Choose a metric registered for this device');
  }

  const result = await device.read(metric, request);

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `intellivueDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `stats`, `close` |

Choose the associated monitor and poll configuration. Retain metric identifiers, scale information and the result clock for each poll. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Inspect the active mapping

Use the returned names when choosing a metric. This prints the available operations and the fields in one successful response.

~~~js
console.log(device.capabilities());
const item = await device.read(metric, request);
if (item.status !== 'ok') throw item;
const value = Object.values(item.data)[0];
console.log(value && typeof value === 'object' ? Object.keys(value) : value);
~~~

#### Subscribe to readings

Choose `metric` from the active stream list. Use the driver’s query as `request`, or `undefined` if none is required. The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(
  metric,
  (data) => {
    console.log(data);
    return ++count < 10;
  },
  request,
);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

const pending = [];
let count = 0;

try {
  for await (const reading of device.stream(metric, request)) {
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

Check `device.capabilities().stream.includes('events')` before selecting a device event feed. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(metric, {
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
}, request);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>intellivueUdpDevice · Network feed · health-codec-node/intellivue</summary>

### Network feed · `intellivueUdpDevice`

#### Setup

**Node host** · `health-codec-node`.

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`mapping` uses `IntellivueMapping`. `options` uses `IntellivueUdpOptions { source, mode, association, polls, resultClock, udp }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { intellivueUdpDevice } from 'health-codec-node/intellivue';

const sensor = intellivueUdpDevice(mapping, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  if (!device.capabilities().read.includes(metric)) {
    throw new Error('Choose a metric registered for this device');
  }

  const result = await device.read(metric, request);

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `intellivueUdpDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats`, `udp` |
| `device.api.connection()` | `association`, `mds`, `initialCreate`, `lastControl`, `lastRemoteError`, `stats`, `close`, `metadata`, `read` |

Choose the associated monitor and poll configuration. Retain metric identifiers, scale information and the result clock for each poll. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Inspect the active mapping

Use the returned names when choosing a metric. This prints the available operations and the fields in one successful response.

~~~js
console.log(device.capabilities());
const item = await device.read(metric, request);
if (item.status !== 'ok') throw item;
const value = Object.values(item.data)[0];
console.log(value && typeof value === 'object' ? Object.keys(value) : value);
~~~

#### Subscribe to readings

Choose `metric` from the active stream list. Use the driver’s query as `request`, or `undefined` if none is required. The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(
  metric,
  (data) => {
    console.log(data);
    return ++count < 10;
  },
  request,
);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

const pending = [];
let count = 0;

try {
  for await (const reading of device.stream(metric, request)) {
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

Check `device.capabilities().stream.includes('events')` before selecting a device event feed. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(metric, {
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
}, request);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<!-- end overview -->

Owned independent passive types/codec are in `types.ts` and `codec.ts`.
Public import:`health-codec/clinical/intellivue`. No native/Java/DDS backend.
See [../../../INTELLIVUE.md](../../../docs/clinical/INTELLIVUE.md) for exact data shapes,
profile,bounds and remaining live coverage. [integration.json](integration.json)
records the protocol and owned-source pointers. [NOTICE.md](NOTICE.md) records
the primary-source/reference boundaries.

The passive codec decodes already-deframed packets only. The separately selected
active route below opens authorized UDP sessions. Both are distinct from the
existing OpenICE DDS,SDC/IHE DEV gateway and FHIR EHR routes. Source selection,
association/polling/acknowledgment and clinical/physical acceptance are not
established by successful passive decoding.

[Native metadata and linked replies](../../../docs/clinical/INTELLIVUE-METADATA.md) documents the canonical expanded decoder and bounded opt-in tracker. Binary cursors,decimal values,attributes/metadata and transaction coordination have separate owned modules.

[Common device handles](../../../docs/clinical/INTELLIVUE-COMMON.md) documents `session.ts` and
`device.ts`:typed selectors over host-authorized packet feeds,one shared cursor,
native `.api` access and authenticated worker HTTP composition. Shared datagram
and pull-device owners retain transport ownership and lifecycle handling.
[Active observation sessions](../../../docs/clinical/INTELLIVUE-ACTIVE.md) now implement the
selected association/MDS/polling route. The selected baseline is now3/3 complete;
[final model/resource audit](../../../docs/clinical/INTELLIVUE-AUDIT.md) documents exact model,
transport and shutdown boundaries. Physical acceptance remains priority1,last.

[Control wire codecs](../../../docs/clinical/INTELLIVUE-CONTROL.md) owns `association-types.ts`,
`association.ts`,`control-binary.ts` and `commands.ts`:pure bounded native
association negotiation,Create confirmation and observation/control messages.
These prepare/decode bytes without opening a socket or claiming association readiness.

`active.ts`/`active-types.ts` own the active state machine;the separately selected
`health-codec-node/intellivue` factory injects the shared fixed-peer UDP transport.
Both routes use the same `intellivueDevice` selectors,getters and native `.api`.

<!-- generated driver guide -->

## Philips IntelliVue: selected passive codec step1/3

`decodeIntellivueDataExport()` from `health-codec/clinical/intellivue` is an independent,bounded decoder for already
deframed Data Export APDUs. It adds no socket,Java/OpenICE dependency,Python
backend,device discovery,association,polling or monitor commands.
[Source/validation record](../../../evidence/audits/intellivue-step1-audit.json).

[Step2 native data/linked tracking](../../../docs/clinical/INTELLIVUE-METADATA.md) now expands this
canonical decoder to68attribute IDs and adds a bounded opt-in tracker. This
guide retains the original sensor/time subset. [Common device handles](../../../docs/clinical/INTELLIVUE-COMMON.md)
support authorized packet feeds. The [active UDP session](../../../docs/clinical/INTELLIVUE-ACTIVE.md)
now completes selected step2;the [final model/resource audit](../../../docs/clinical/INTELLIVUE-AUDIT.md) completes the selected baseline3/3.

[Association/MDS/poll control codecs](../../../docs/clinical/INTELLIVUE-CONTROL.md) now prepare and decode
the read-only dialog's wire messages. The pure functions perform no I/O;the
active session composes them with one explicitly selected peer/source port.

```js
import { decodeIntellivueDataExport } from 'health-codec/clinical/intellivue';

const frame = decodeIntellivueDataExport(capturedPacket, {
  profile: 'philips-data-export-2015-08',
  contextId: negotiatedContextId,
});
if (
  frame.kind === 'result' &&
  frame.command.kind === 'action' &&
  frame.command.poll
) {
  for (const context of frame.command.poll.contexts)
    for (const observation of context.observations)
      for (const attribute of observation.attributes)
        await consume(
          attribute,
          { contextId: context.contextId, handle: observation.handle },
          frame,
        );
}
```

`capturedPacket`,the negotiated context and `consume` are supplied by the host.
One call decodes exactly one Data Export APDU,not a PCAP,UDP/IP header,serial
frame or arbitrary byte stream. Monitor transport checksums and source identity
are outside this pure decoder. All branches have discriminated TypeScript types
and native field hints. Step2 common device/getter handles are implemented for
host-authorized feeds;this codec does not claim a connected or configured monitor.

## Native structures

- `kind:'invoke'|'result'|'linked-result'` preserves `invokeId,commandType,
  commandLength` and a typed `command`. Linked results retain their original
  `linked.state/count` and full individual command. No hidden transaction cache,
  merging,sorting,retransmission or completeness assertion is performed.
- `kind:'error'` preserves `invokeId,errorCode,errorLength,errorBytes`.
  Unknown remote-operation types retain `roType,roLength,body` with
  `kind:'unknown-operation'`;unknown command payloads remain opaque.
- Action arguments/results retain managed object class/context/handle,
  native scope/action ID and exact payload. Single and extended poll replies
  decode poll number,extended sequence,relative/absolute clocks,polled type/group,
  ordered contexts,object handles and ordered AVAs. Empty terminal/context lists
  remain valid;no loss/wrap inference is made from sequence fields.
- Event arguments/results retain managed object,event ID,relative ticks and
  original payload. Get and confirmed-Set **results** decode ordered attributes.
  Observing a command/result is not a capability to transmit it.

Every frame includes `raw`,a single owned exact packet copy. `body`,command/poll
payloads,AVA `raw/valueBytes`,numeric raw fields and encoded waveform samples
share that allocation. Input mutation afterward cannot change the result.
Returned byte views belong to the caller;mutating them changes sibling views.
No buffers/history are retained between calls. Duplicate attributes/objects and
source ordering are preserved instead of flattening everything into ID-keyed maps.

## Selected attribute interpretations

All AVAs keep `id,length,raw,valueBytes`,including unrecognized ones.

| Native ID | `kind` / fields |
| --- | --- |
| 0x0950 | `numeric`:physio ID,state,unit code,decimal FLOAT and exact10raw bytes |
| 0x094B | `numeric-compound`:variable-length ordered numeric values |
| 0x096E | `wave`:physio ID,state and encoded `Uint8Array` samples |
| 0x0967 | `wave-compound`:ordered independent wave values |
| 0x096D | `sample-array-spec`:array size,sample-size bits,significant bits,flags |
| 0x096F | `scale-range`:two native decimal bounds,two unsigned scaled bounds |
| 0x098D / 0x098F / 0x0991 | `relative-time`:native125us ticks |
| 0x0987 / 0x0990 | `absolute-time`:all8BCD bytes and all-0xFF invalid marker |
| 0x0996 | `unit-code`:native dimension-partition ID |
| 0x092F | `type`:native partition/code |
| Unrecognized IDs | `opaque`:exact ordered AVA;expanded documented metadata is covered in the step2 guide |

No physiological ID is assumed to mean a generic getter without an explicit
mapping. Wave sample width/masks/scale/sample period must be matched to that
object's metadata;this pass does not infer calibrated waveform values. It does
not cache stale metadata across context changes. The step2 guide describes added
native alarm/demographic and metadata types plus bounded linked tracking. No
values are rendered or interpreted clinically. Common handles preserve these
native views;the active session adds association/polling separately.

`decodeIntellivueFloat(word)` retains exact `rawWord,exponent,mantissa` alongside
`kind` and an approximate JS numeric `value`. This is decimal FLOAT,not binary32.
Both signed exponent extremes are supported. NaN/infinities stay distinct;
NRes and the unassigned out-of-normal-range mantissa0x800001 return `null` with
their respective `kind`. NRes is never disguised as a small finite measurement.
The exponent is retained even for special mantissas. No decimal precision,
original word or source status is discarded when creating a JS approximation.

`decodeIntellivueMeasurementState(word)` preserves all known flags,`raw` and
`unknownBits`. `protocolValid` applies only the specified first-octet-zero rule;
it does not replace clinical quality assessment. Invalid/questionable/test/demo
measurements remain in the output. Consumers decide what to display/use.
Absolute BCD bytes are not converted to UTC,relative clocks are not aligned to
host time,and no timezone,clock rollover or sample interpolation is invented.

## Bounds and worker use

Required options are the explicit profile and negotiated presentation context.
Context2 is not silently assumed. The default packet cap is1,380bytes;an explicit
capture limit may be8–65,507bytes. Ordinary `Uint8Array` input may have at most
1MiB backing storage;SharedArrayBuffer input is rejected. The parser copies only
the bounded packet. All nested lengths/counts must consume their exact declared
ranges. Truncation,trailing bytes and inconsistent nested list sizes fail with
`format`;capacity failures are explicit,no partial success or resynchronization.

A global `maxItems` list-element budget defaults1,024,range1–16,384 across all
contexts,objects,attributes and compound values. List counts are checked against
minimum encoded width before iteration. Nesting depth is fixed by the selected
grammar. Options are data-only snapshots;getters,hidden/symbol/unknown keys reject.
Errors expose only `input|format|capacity`,without packet/patient content.

The entry is browser-native and inert. Run the same call inside a browser module
worker or a host's Node acquisition worker when decoding many packets. No
automatic worker,HTTP server or native runtime is installed. Future live routes
will reuse the canonical device/server/wire owners rather than introducing a
parallel data format or separate backend bundle.

## Sources,checks and next

The manufacturer's [Data Export Programming Guide](https://www.documents.philips.com/doclib/enc/fetch/2000/4504/577242/577243/577247/582636/582882/X2%2C_MP%2C_MX_%26_FM_Series_Rel._L.0_Data_Export_Interface_Program._Guide_4535_645_88011_%28ENG%29.pdf)
is453564588011,August2015,339pages. Source facts and relevant packet/value tables
were read;pages43/76 were also visually inspected. It describes selected
IntelliVue X2/MP/MX and Avalon FM software generations;the profile does not
attest all current models/firmware. The exact document hash and page references
are in the audit. The manual is not redistributed.

[Original OpenICE Philips source](https://github.com/mdpnp/mdpnp/tree/ea30b5d9ea91292353c36e87852dff84c32a3e23/devices/philips)
corroborates field order/IDs. Individual blob pins and BSD2license context are
recorded. The independent JS parser does not execute,bundle or port its Java
runtime. It does not adopt unbounded linked-result maps,weak nested-length
handling,the finite NRes sentinel or the exponent-128 lookup gap observed in
the reviewed implementation. No old health-codec/device-decoder package is used.

16focused tests,strict public hints,3,072 independent Python stdlib decimal
vectors (all256exponents),a135byte independently constructed nested packet,
actual Edge module-worker checks and isolated offline core-package proof pass.
All data are synthetic;no vendor SDK,patient capture or physical monitor was used.

Selected IntelliVue step2/3 is complete. Native data/linked tracking,common
handles and active association/polling transport are implemented;the [final model/resource audit](../../../docs/clinical/INTELLIVUE-AUDIT.md)
completes selected step3.
Bedside monitor group coverage remains in progress;GE,Dräger and
Mindray model/protocol audits are queued separately. No whole-family support
is inferred from an OpenICE gateway. Physical/account acceptance is priority1,last.

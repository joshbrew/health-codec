# Philips IntelliVue read-only Data Export sessions

<!-- generated overview -->

[All drivers](../README.md) / [Clinical and laboratory](../README.md#clinical-and-laboratory) · [Detailed guide](../../../docs/clinical/INTELLIVUE.md) · [API reference and types](#api-reference-and-types)

**Request and read supported monitor measurements.** Use an approved network connection and confirm which measurements the monitor advertises.

**External resources** · [Philips manual](https://www.documents.philips.com/doclib/enc/fetch/2000/4504/577242/577243/577247/582636/582882/X2%2C_MP%2C_MX_%26_FM_Series_Rel._L.0_Data_Export_Interface_Program._Guide_4535_645_88011_%28ENG%29.pdf)

<details>
<summary>Supported formats and testing limits</summary>

Selected2015 guide readonly UDP association/poll session

Independent native decoder, capability and worker/reference proof. Other releases, serial framing and physical monitor acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Your selected channels](#setup) | Network feed · Core | Read, subscribe, save messages |
| [Your selected channels](#option-1) | Network feed · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

### Choose a reading · Network feed · `intellivueDevice`

#### Setup

[Find the connection settings and examples](../../../docs/clinical/INTELLIVUE.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `IntellivueMapping`. |
| `input` | The data or connection your app gives the driver. `IntellivueDeviceOptions`. |
| `setup` | The connection settings your network reader needs to reach the sender. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { intellivueDevice } from 'health-codec/clinical/intellivue';

export async function runSensor({ mapping, input, setup, metric, request }) {
  const sensor = intellivueDevice(mapping, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    if (metric === undefined) {
      console.log(device.capabilities());
      return;
    }

    // Start task
    if (!device.capabilities().read.includes(metric)) {
      throw new Error('Choose a metric registered for this device');
    }

    const result = await device.read(metric, request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the names your setup enabled. This first call closes after listing the names.

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, input, setup, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose the associated monitor and poll configuration. Retain metric identifiers, scale information and the result clock for each poll.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `intellivueDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Network feed · Node · intellivueUdpDevice</summary>

### Choose a reading · Network feed · `intellivueUdpDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/clinical/INTELLIVUE.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `IntellivueMapping`. |
| `options` | Settings for this driver. Include `source`, `mode`, `association`, `polls`, `resultClock`, `udp`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ mapping, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { intellivueUdpDevice } from 'health-codec-node/intellivue';

export async function runSensor({ mapping, options, metric, request }) {
  const sensor = intellivueUdpDevice(mapping, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    if (metric === undefined) {
      console.log(device.capabilities());
      return;
    }

    // Start task
    if (!device.capabilities().read.includes(metric)) {
      throw new Error('Choose a metric registered for this device');
    }

    const result = await device.read(metric, request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the names your setup enabled. This first call closes after listing the names.

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, options, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose the associated monitor and poll configuration. Retain metric identifiers, scale information and the result clock for each poll.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats`, `udp` |
| `device.api.connection()` | `association`, `mds`, `initialCreate`, `lastControl`, `lastRemoteError`, `stats`, `close`, `metadata`, `read` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `intellivueUdpDevice`](#api-2)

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

`decodeIntellivueDataExport()` from `health-codec/clinical/intellivue` is an independent, bounded decoder for already
deframed Data Export APDUs. It adds no socket, Java/OpenICE dependency, Python
backend, device discovery, association, polling or monitor commands.
[Source/validation record](../../../evidence/audits/intellivue-step1-audit.json).

[Step 2 native data/linked tracking](../../../docs/clinical/INTELLIVUE-METADATA.md) now expands this
canonical decoder to 68attribute IDs and adds a bounded opt-in tracker. This
guide retains the original sensor/time subset. [Common device handles](../../../docs/clinical/INTELLIVUE-COMMON.md)
support authorized packet feeds. The [active UDP session](../../../docs/clinical/INTELLIVUE-ACTIVE.md)
now completes selected step 2; the [final model/resource audit](../../../docs/clinical/INTELLIVUE-AUDIT.md) completes the selected baseline 3/3.

[Association/MDS/poll control codecs](../../../docs/clinical/INTELLIVUE-CONTROL.md) now prepare and decode
the read-only dialog's wire messages. The pure functions perform no I/O; the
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

`capturedPacket`, the negotiated context and `consume` are supplied by the host.
One call decodes exactly one Data Export APDU, not a PCAP, UDP/IP header, serial
frame or arbitrary byte stream. Monitor transport checksums and source identity
are outside this pure decoder. All branches have discriminated TypeScript types
and native field hints. Step 2 common device/getter handles are implemented for
host-authorized feeds; this codec does not claim a connected or configured monitor.

## Native structures

- `kind:'invoke'|'result'|'linked-result'` preserves `invokeId, commandType,
  commandLength` and a typed `command`. Linked results retain their original
 `linked.state/count` and full individual command. No hidden transaction cache,
  merging, sorting, retransmission or completeness assertion is performed.
- `kind:'error'` preserves `invokeId,errorCode,errorLength,errorBytes`.
  Unknown remote-operation types retain `roType,roLength,body` with
 `kind:'unknown-operation'`; unknown command payloads remain opaque.
- Action arguments/results retain managed object class/context/handle,
  native scope/action ID and exact payload. Single and extended poll replies
  decode poll number, extended sequence, relative/absolute clocks, polled type/group,
  ordered contexts, object handles and ordered AVAs. Empty terminal/context lists
  remain valid; no loss/wrap inference is made from sequence fields.
- Event arguments/results retain managed object, event ID, relative ticks and
  original payload. Get and confirmed-Set **results** decode ordered attributes.
  Observing a command/result is not a capability to transmit it.

Every frame includes `raw`, a single owned exact packet copy. `body`, command/poll
payloads, AVA `raw/valueBytes`, numeric raw fields and encoded waveform samples
share that allocation. Input mutation afterward cannot change the result.
Returned byte views belong to the caller; mutating them changes sibling views.
No buffers/history are retained between calls. Duplicate attributes/objects and
source ordering are preserved instead of flattening everything into ID-keyed maps.

## Selected attribute interpretations

All AVAs keep `id,length,raw,valueBytes`, including unrecognized ones.

| Native ID | `kind` / fields |
| --- | --- |
| 0x0950 | `numeric`:physio ID, state, unit code, decimal FLOAT and exact10raw bytes |
| 0x094B | `numeric-compound`:variable-length ordered numeric values |
| 0x096E | `wave`:physio ID, state and encoded `Uint8Array` samples |
| 0x0967 | `wave-compound`:ordered independent wave values |
| 0x096D | `sample-array-spec`:array size, sample-size bits, significant bits, flags |
| 0x096F | `scale-range`:two native decimal bounds, two unsigned scaled bounds |
| 0x098D / 0x098F / 0x0991 | `relative-time`:native 125us ticks |
| 0x0987 / 0x0990 | `absolute-time`:all 8BCD bytes and all-0xFF invalid marker |
| 0x0996 | `unit-code`:native dimension-partition ID |
| 0x092F | `type`:native partition/code |
| Unrecognized IDs | `opaque`:exact ordered AVA; expanded documented metadata is covered in the step 2 guide |

No physiological ID is assumed to mean a generic getter without an explicit
mapping. Wave sample width/masks/scale/sample period must be matched to that
object's metadata; this pass does not infer calibrated waveform values. It does
not cache stale metadata across context changes. The step 2 guide describes added
native alarm/demographic and metadata types plus bounded linked tracking. No
values are rendered or interpreted clinically. Common handles preserve these
native views; the active session adds association/polling separately.

`decodeIntellivueFloat(word)` retains exact `rawWord,exponent,mantissa` alongside
`kind` and an approximate JS numeric `value`. This is decimal FLOAT, not binary32.
Both signed exponent extremes are supported. NaN/infinities stay distinct;
NRes and the unassigned out-of-normal-range mantissa0x800001 return `null` with
their respective `kind`. NRes is never disguised as a small finite measurement.
The exponent is retained even for special mantissas. No decimal precision,
original word or source status is discarded when creating a JS approximation.

`decodeIntellivueMeasurementState(word)` preserves all known flags, `raw` and
`unknownBits`. `protocolValid` applies only the specified first-octet-zero rule;
it does not replace clinical quality assessment. Invalid/questionable/test/demo
measurements remain in the output. Consumers decide what to display/use.
Absolute BCD bytes are not converted to UTC, relative clocks are not aligned to
host time, and no timezone, clock rollover or sample interpolation is invented.

## Bounds and worker use

Required options are the explicit profile and negotiated presentation context.
Context2 is not silently assumed. The default packet cap is 1,380 bytes; an explicit
capture limit may be8–65,507 bytes. Ordinary `Uint8Array` input may have at most
1 MiB backing storage; SharedArrayBuffer input is rejected. The parser copies only
the bounded packet. All nested lengths/counts must consume their exact declared
ranges. Truncation, trailing bytes and inconsistent nested list sizes fail with
`format`; capacity failures are explicit, no partial success or resynchronization.

A global `maxItems` list-element budget defaults 1,024, range1–16,384 across all
contexts, objects, attributes and compound values. List counts are checked against
minimum encoded width before iteration. Nesting depth is fixed by the selected
grammar. Options are data-only snapshots; getters, hidden/symbol/unknown keys reject.
Errors expose only `input|format|capacity`, without packet/patient content.

The entry is browser-native and inert. Run the same call inside a browser module
worker or a host's Node acquisition worker when decoding many packets. No
automatic worker, HTTP server or native runtime is installed. Future live routes
will reuse the canonical device/server/wire owners rather than introducing a
parallel data format or separate backend bundle.

## Sources,checks and next

The manufacturer's [Data Export Programming Guide](https://www.documents.philips.com/doclib/enc/fetch/2000/4504/577242/577243/577247/582636/582882/X2%2C_MP%2C_MX_%26_FM_Series_Rel._L.0_Data_Export_Interface_Program._Guide_4535_645_88011_%28ENG%29.pdf)
is 453564588011, August 2015,339 pages. Source facts and relevant packet/value tables
were read; pages43/76 were also visually inspected. It describes selected
IntelliVue X2/MP/MX and Avalon FM software generations; the profile does not
attest all current models/firmware. The exact document hash and page references
are in the audit. The manual is not redistributed.

[Original OpenICE Philips source](https://github.com/mdpnp/mdpnp/tree/ea30b5d9ea91292353c36e87852dff84c32a3e23/devices/philips)
corroborates field order/IDs. Individual blob pins and BSD2license context are
recorded. The independent JS parser does not execute, bundle or port its Java
runtime. It does not adopt unbounded linked-result maps, weak nested-length
handling, the finite NRes sentinel or the exponent-128 lookup gap observed in
the reviewed implementation. No old health-codec/device-decoder package is used.

16focused tests, strict public hints, 3,072 independent Python stdlib decimal
vectors (all 256exponents), a135 byte independently constructed nested packet,
actual Edge module-worker checks and isolated offline core-package proof pass.
All data are synthetic; no vendor SDK, patient capture or physical monitor was used.

Selected IntelliVue step 2/3 is complete. Native data/linked tracking, common
handles and active association/polling transport are implemented; the [final model/resource audit](../../../docs/clinical/INTELLIVUE-AUDIT.md)
completes selected step 3.
Bedside monitor group coverage remains in progress; GE, Dräger and
Mindray model/protocol audits are queued separately. No whole-family support
is inferred from an OpenICE gateway. Physical/account acceptance is priority 1, last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Network feed · Core · intellivueDevice

`health-codec/clinical/intellivue` · [Type declarations](../../../dist/clinical/intellivue.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `intellivueDevice(mapping, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof intellivueDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  mapping: Parameters<typeof intellivueDevice>[0];
  input: Parameters<typeof intellivueDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, input, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof intellivueDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Your selected channels · Network feed · Node · intellivueUdpDevice</summary>

`health-codec-node/intellivue` · [Type declarations](../../../../health-codec-node/src/intellivue.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `intellivueUdpDevice(mapping, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats`, `udp` |
| `device.api.connection()` | Connection members · `association`, `mds`, `initialCreate`, `lastControl`, `lastRemoteError`, `stats`, `close`, `metadata`, `read` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof intellivueUdpDevice>[0];
  options: Parameters<typeof intellivueUdpDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof intellivueUdpDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Clinical and laboratory](../README.md#clinical-and-laboratory) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

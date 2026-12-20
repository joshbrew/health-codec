# Nonin OEM III and7500-family serial

<!-- generated overview -->

[Driver directory](../README.md#home-health-and-sleep) · [API reference and types](#api-reference-and-types) · [Guide](../../../docs/home-health/NONIN.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Read oxygen, pulse and signal quality messages.** Match the model and serial output format before choosing the reader.

<details>
<summary>Supported formats and testing limits</summary>

OEM III formats 1/2/7,7500-family serial and explicit TCP bridge

Independent readonly packets/quality and worker/reference checks. Exact hardware, firmware and UART acceptance pending.

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Heart rate](#setup) | Serial feed · Core | Read, subscribe, save messages |
| [Heart rate](#option-1) | Serial feed · Core | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read heart rate once](#connect-and-read-once). Check the console for the result.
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

### Heart rate · Serial feed · `noninDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/NONIN.md).

| Pass in | Where it comes from |
| --- | --- |
| `format` | Match the output format configured on your device. `NoninFormat`. |
| `setup` | Provide the source identity and the function that opens the selected port. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ format, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { noninDevice } from 'health-codec/local/nonin';

export async function runSensor({ format, setup }) {
  const sensor = noninDevice(format);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `standard4`. The connection closes after the read.

To try oxygen saturation, change `device.getHeartRate()` to `device.getOxygenSaturation()` in the task. Look under `result.data.oxygenSaturation`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `standard4` |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `standard4` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.standard4);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('heartRate')) {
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

`onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('heartRate', {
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
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `noninDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Heart rate · Serial feed · Core · nonin7500Device</summary>

### Heart rate · Serial feed · `nonin7500Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/NONIN.md).

| Pass in | Where it comes from |
| --- | --- |
| `selectedModel` | The exact model printed on the device. `Nonin7500Model`. |
| `input` | The data or connection your app gives the driver. Include `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ selectedModel, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nonin7500Device } from 'health-codec/local/nonin';

export async function runSensor({ selectedModel, input }) {
  const sensor = nonin7500Device(selectedModel, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `validity`, `unit`, `token`. The connection closes after the read.

To try oxygen saturation, change `device.getHeartRate()` to `device.getOxygenSaturation()` in the task. Look under `result.data.oxygenSaturation`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `validity`, `unit`, `token`, `value`, `interpretation` |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `validity`, `unit`, `token`, `value`, `interpretation` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `length` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.validity, data?.unit);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('heartRate')) {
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

Select `'events'` to receive the driver’s event data when enabled. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('events', {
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
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `nonin7500Device`](#api-2)

</details>

<!-- end overview -->

Read-only OEM III Rev J formats1/2/7 and independently audited7500/7500FO ASCII. See [integration.json](integration.json) for owned route pointers and [the full guide](../../../docs/home-health/NONIN.md) for native field/quality tables, timing, source restrictions and examples.

- `types.ts`: exact format-specific native packets, measurement metadata, structural read port and close report.
- `codec.ts`: fixed-state standalone packet and incremental decoders.
- `client.ts`: typed OEM binary wrapper.
- `session.ts`: shared exclusive acquisition/deadline/abort/cleanup and cross-route leases.
- `ascii7500.ts`: typed7500-family line codec,raw headers/markers,common factory and canonical events.
- `device.ts`: canonical `noninDevice`, common getters and `.api.connection()`.

The core route has no SDK, Node, browser-global or backend dependency. Optional host serial/native/tunnel transports stay explicit. Physical hardware,cable/adapter/firmware acceptance and other Nonin models remain unvalidated.

The ASCII factory is `nonin7500Device` from the same public import;no OEM missing/quality/clock semantics are copied to that route. [Worker HTTP registration](../../../../health-codec-node/examples/nonin-7500-devices.mjs).

<!-- generated driver guide -->

## Nonin OEM III and 7500-family serial

<img src="../../../assets/icons/nonin.svg" width="28" height="28" alt="Pulse oximetry waveform"> Independent, read-only decoding of the **OEM III 4518-001-10 Rev J** serial formats **1, 2 and 7**. Source: [Nonin's manufacturer specification](https://www.nonin.com/wp-content/uploads/2018/09/OEM-III-Module-Specifications.pdf), pages 6–9. [Machine-readable scope and evidence](../../../evidence/coverage/nonin-coverage.json).

| Selected external UART format | Pulse / SpO2                                                                | PPG                                           | Integrity                                        |
| ----------------------------- | --------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------ |
| `1`                           | Standard four-beat readings; three bytes, nominal 1 packet/s                | Absent; no `getPpg()`                         | Framing only; no checksum                        |
| `2`                           | Standard/display four/eight-beat pulse and SpO2; fast and beat-to-beat SpO2 | 25 vendor-compressed 8-bit values/packet      | Every frame checksum and whole-packet SYNC phase |
| `7`                           | Same named measurement families as format 2                                 | 25 unsigned 16-bit vendor pleth values/packet | Every frame checksum and whole-packet SYNC phase |

These are external device wire modes. Applications receive the existing authoritative `data`/`raw` model, with native tools under `.api`; there is no second internal format, compatibility alias or new persistence codec. Use `health-codec/rpc/wire` for exact typed-array transport/persistence.

## 7500 and 7500FO ASCII serial

The same public import now also owns a separate read-only **7500/7500FO ASCII route**. It does not reinterpret either model as an OEM III binary device. The manufacturer’s [7500 manual](https://www.nonin.com/wp-content/uploads/7500-English.pdf), PDF page 28 / numbered 22, and [7500FO manual](https://www.nonin.com/wp-content/uploads/Model-7500FO_Operators-Manual_11MAR24.pdf), PDF page 31 / numbered 25, specify 9600 baud, 8 data bits, 2 stop bits, CRLF lines, one reported reading per second and a trailing asterisk event marker. Their model/date/time startup header is mentioned without a complete grammar. Exact source hashes/pages are in [machine coverage](../../../evidence/coverage/nonin-coverage.json); PDFs/rendered pages remain temporary research material.

```js
import { createHealthApi } from 'health-codec/api';
import { nonin7500Device } from 'health-codec/local/nonin';
import { openSerialBytePort } from 'health-codec/local/serial-port';

const native = await navigator.serial.requestPort(); // user gesture
const monitor = createHealthApi({
  monitor: nonin7500Device('7500FO', {
    source: { targetUserId, connectionId, deviceId, transport: 'serial' },
    openPort: (signal) =>
      openSerialBytePort(native, {
        baudRate: 9600,
        dataBits: 8,
        stopBits: 2,
        parity: 'none',
        flowControl: 'none',
        signal,
      }),
  }),
}).device('monitor');
await monitor.start({});

try {
  const reading = await monitor.getHeartRate();
  if (reading.status === 'ok') {
    consume(reading.data.heartRate, reading.raw); // native token/value, no transmitted validity bit
  }
} finally {
  await monitor.disconnect();
}
```

The actual 7500SC cable/adapter and its electrical/serial configuration are host responsibilities. These two models share the published line contract; their connector tables differ, including pin 9, so this software does not assert generic cable/power compatibility. The example explicitly chooses no parity/no flow control; the cited serial paragraphs specify baud/data/stop bits. No analog capture, accessory-power control, alarm limit, device-clock write, memory download, nVISION access or hardware start/stop command is implemented.

The `nonin7500Device(model, options)` factory provides typed `getHeartRate`, `getOxygenSaturation`, `getEvents`, streams and the same disconnect lifecycle. Its empty setup is host-pinned: requests cannot change model, participant or port. `connectNonin7500({model,source,openPort,...})` provides a low-level read/diagnostics/close connection. A model string is the host’s selection; the adapter does not authenticate identity from an undocumented header. Neither model supplies PPG through this published ASCII format, so there is no getPpg or fabricated pleth waveform.

`decodeNonin7500Line(model,bytes)` and `createNonin7500Decoder(model,{maxLineBytes})` expose the independent codec. A complete packet is one of:

| Kind      | Typed native output                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------- |
| `reading` | `{model,raw,text,integrity,pulseRate,oxygenSaturation,eventMarker,nominalRecordRateHz:1}`                     |
| `text`    | `{model,raw,text,integrity}`; uninterpreted startup/header/blank text, without inferred identity or date/time |

The reader accepts the documented uppercase SPO2/HR keys in order, preserves exact original ASCII/spacing/CRLF in owned `raw` bytes and keeps each extracted token. Decimal tokens of one to three digits become numbers; zero and values outside the published display ranges remain unchanged. Padding/spacing is accepted without changing the raw line. At-most-three-character nonnumeric/blank tokens remain `interpretation:'uninterpreted-token'` with no `value`. Their spelling is not assigned an undocumented missing-value meaning. Numeric results report `interpretation:'numeric'`, native `%` or `beats/min`, and `inDocumentedRange` against 0..100 or 18..321 respectively. All quantities say `validity:'not-transmitted'`; numeric range does not establish sensor/patient validity. In particular, ASCII 127/511 are **not automatically assigned the OEM binary missing sentinels**. Native averaging, hold behavior and physiological acquisition timestamps are not specified by this ASCII record contract.

`eventMarker` is true only for the native trailing asterisk. `nonin7500Events(batch)` and getEvents use the existing HealthEvent model with code system `nonin:7500:serial` / code `event-marker` and received-line-order sample clock, without sample rate or invented UTC. A live link has no checked EOF, so done is false. Header calendar text remains raw. getEvents waits for a marked reading under the common request deadline/skipped-reading bound. Each getter consumes another line/interval; use `.api.connection().read()` once for a correlated complete native line, marker and both measurements. Header/text lines are available through that native read and are skipped by physiological getters.

One fixed line assembly defaults to 256 bytes including CRLF, configurable 32..4096. Each feed is bounded 1MiB and may pause exactly after a line by returning false from its callback; no decoded-line queue is retained. Restricted ASCII, malformed measurement syntax, overlong tokens/lines, embedded controls and broken CRLF fail visibly and leave the decoder terminal. Unknown short value tokens are retained as uninterpreted values. There is no silent byte repair or checksum claim. A connection joining mid-line can receive an incomplete first text line; raw framing and model identity are not certified by a header match.

The shared session keeps one bounded copied host remainder (default 64KiB, allowed32 bytes–1MiB), one consumer lease and one complete-line deadline. Both ASCII and OEM routes now use the **same owner/abort/deadline/close implementation**, preventing either route from taking an already-leased port. Defaults remain 15s per open/complete native line and 2s close; cancellation/forced-close evidence follows the existing lifecycle below. ASCII diagnostics count all accepted lines under acceptedPackets/acceptedLines and separately readingLines/textLines; these are local counters, not a native sequence or packet-loss certificate. Host receipt of the completing chunk is independent from device acquisition time. No background polling, reconnect, CRC, native loss counter or missed whole-line detection is invented.

The optional [7500-family server registration](../../../../health-codec-node/examples/nonin-7500-devices.mjs) uses the existing built-in TCP port and worker/HTTP host. Select the authorized bridge using HEALTH_CODEC_NONIN_HOST/PORT/OWNER/DEVICE and exact MODEL 7500 or 7500FO. The bridge itself must already present the correctly configured serial byte stream. Browser clients receive the same getters and canonical data/raw wire. No Node/vendor SDK, driver, Python, nVISION installation or network endpoint is automatically installed or selected.

The shared Web Serial helper now accepts explicit dataBits 7|8, stopBits 1|2, parity none/even/odd and flowControl none/hardware, with original 8N1/no-flow defaults. Invalid options reject before native opening. It snapshots settings/read/write buffers, including Buffer-backed host values. These are UART transport choices, not device firmware/output-mode commands. Physical adapter/platform acceptance remains necessary.

## Minimal device setup

The host selects an authorized physical port and configures the actual device to the matching output mode. The documented UART settings are **9600 baud, 8 data bits, no parity, 1 stop bit, no flow control**. This adapter does not write a mode/start/stop command, change firmware or scan for devices.

```js
import { createHealthApi } from 'health-codec/api';
import { noninDevice } from 'health-codec/local/nonin';
import { openSerialBytePort } from 'health-codec/local/serial-port';

// Call the browser chooser in a user gesture. Port permissions stay host-owned.
const native = await navigator.serial.requestPort();
const pulse = createHealthApi({
  pulse: noninDevice(7, {
    source: {
      targetUserId: 'consented-user',
      connectionId: 'clinic-link',
      deviceId: 'configured-oem3',
      transport: 'serial',
    },
    openPort: () => openSerialBytePort(native, { baudRate: 9600 }),
  }),
}).device('pulse');

await pulse.start({}); // Link ready; first getter verifies actual incoming packets.
try {
  const reading = await pulse.getPpg();
  if (reading.status === 'ok') {
    console.log(reading.data.ppg.samples); // Uint16Array; format 2 instead yields Uint8Array.
    console.log(reading.data.ppg.statuses); // Quality for each native sample.
    console.log(reading.raw.packet.raw); // All 125 original bytes.
  }
} finally {
  await pulse.disconnect();
}
```

`getHeartRate()` returns `{standard4, standard8, display4, display8}` for formats 2/7; `getOxygenSaturation()` returns `{standard4, standard8, display4, display8, fast4, beatToBeat}`. Format 1 returns only `standard4` in each family. Every measurement retains `value`, `unit`, `missing` and `inDocumentedRange`. These hints follow the selected format all the way to the typed handle; format 1 has no PPG getter.

Each getter/stream pull consumes the **next** packet. Sequential `getPpg()`, `getHeartRate()` and `getOxygenSaturation()` calls are different packet intervals. For one correlated native packet, read once through `await pulse.api.connection().read()` and inspect `batch.packet`. Native floating fields update within that packet and do not imply one simultaneous measurement timestamp. `pulse.stream('ppg')` uses the common exclusive-reader and backpressure lifecycle. Returning its iterator releases the reader; disconnect closes the link. No independent metric polling is added.

Without the common coordinator:

```js
import { connectNonin } from 'health-codec/local/nonin';

const connection = await connectNonin({ format: 7, source, openPort });

try {
  const batch = await connection.read();
  // batch.packet holds every native reading, sample, flag and raw byte.
} finally {
  console.log(await connection.close());
}
```

The structural `NoninPort` requires only `ready`, `closed`, `read()` → `{bytes, receivedTimeMs}`, and `close()` → `{forced}`. Host adapters can supply Node serial, a native/mobile bridge or an explicitly selected byte tunnel without installing an SDK in the core package. The caller must provide a genuinely bounded, owned source; an arbitrary host callback cannot be forcibly interrupted by JavaScript.

## Threads, HTTP and optional transports

No imports start workers, open ports or download software. The pure decoder and common device are DOM-free and Node-free; a browser module worker can own an already-authorized Web Serial port and the decoder. The chooser remains in a user gesture on the UI thread. A custom host callback can supply Capacitor/native bytes, but **no Nonin-specific Capacitor plugin or physical mobile acceptance is claimed**.

For Node, reuse the optional existing worker server with a trusted registration module. [Runnable registration](../../../../health-codec-node/examples/nonin-devices.mjs) takes host-owned `HEALTH_CODEC_NONIN_HOST`, `HEALTH_CODEC_NONIN_PORT` and `HEALTH_CODEC_NONIN_OWNER` environment values for an already-configured UART-to-TCP bridge. It uses only Node built-ins and `health-codec-node/ports`, with no serial SDK:

```js
import { startHealthDemoWorker } from 'health-codec-node/server';

const host = await startHealthDemoWorker({
  moduleUrl: new URL('./nonin-devices.mjs', import.meta.url),
  ownerId: process.env.HEALTH_CODEC_NONIN_OWNER,
  deviceIds: ['pulse'],
  allowedOrigins: [],
  sockets: false,
});
// Pass host.url and host.token through the application's protected local session.
// The browser uses connectHealthServer(host.url, {token: host.token}).
```

This runs the acquisition/decoder outside the UI and HTTP control thread. The [existing server guide](../../../docs/api/SERVER.md) covers HTTP/socket mounting, authorization, trusted device setup, read cancellation and session cleanup. Remote requests cannot choose an arbitrary IP/port, source identity or wire mode. Raw TCP has no TLS; an appropriate trusted local tunnel/secure host transport is the application's responsibility. No connection or tunnel is supplied automatically.

## Exact native fields and quality

Formats 2/7 consist of 25 five-byte frames. Format 2 is `[0x01, status, pleth8, floating, sum]`; format 7 is `[status, plethMSB, plethLSB, floating, sum]`. The checksum is the low eight bits of the sum of the preceding four bytes. The first status has SYNC set, all remaining statuses clear it. A decoder emits only a completely checked 25-frame packet.

Status bit 7 is set. In formats 2/7, bits 6/5/4/3 mean sensor disconnect, artifact, out-of-track and sensor alarm; bits 2+1 jointly encode unspecified/green/red/yellow perfusion. Bit 0 is SYNC. `statuses` preserves **all 25** raw status bytes and their separate flags. Format 1 has a different map: bits 6/5/4/3/2 are disconnect/out-of-track/low perfusion/marginal perfusion/artifact; bits 1+0 carry pulse high bits. It is decoded separately.

| Floating frame number (1-based) | Rev J interpretation                                                |
| ------------------------------- | ------------------------------------------------------------------- |
| 1–2                             | Standard four-beat pulse high/low                                   |
| 3                               | Standard four-beat SpO2                                             |
| 4                               | Native firmware revision byte                                       |
| 5–8                             | Reserved; preserved without timer/battery/SmartPoint interpretation |
| 9                               | Display four-beat SpO2                                              |
| 10                              | Fast four-beat SpO2, non-slew-limited                               |
| 11                              | Beat-to-beat SpO2, unaveraged and non-slew-limited                  |
| 12–13                           | Reserved                                                            |
| 14–15                           | Standard eight-beat pulse high/low                                  |
| 16                              | Standard eight-beat SpO2                                            |
| 17                              | Display eight-beat SpO2                                             |
| 18–19                           | Reserved                                                            |
| 20–21                           | Display four-beat pulse high/low                                    |
| 22–23                           | Display eight-beat pulse high/low                                   |
| 24–25                           | Reserved                                                            |

The pulse formula is `((high & 3) << 7) | (low & 127)`, **not** a 16-bit concatenation. SpO2 uses `byte & 127`. Missing pulse `511` and SpO2 `127` remain in `value` with `missing: true`; other values are never clamped, replaced with zero or silently dropped. `inDocumentedRange` checks the published pulse display range 18–321 or SpO2 range 0–100, not clinical usability. Unused high bits and every reserved byte remain untouched in `floating` and `raw`.

Standard, display, fast and beat-to-beat values remain separate. In particular, display values can hold previous in-track readings for ten seconds after out-of-track before showing missing. A retained value and a good numeric range do **not** override the packet's quality flags. The adapter does not assert patient validity, smooth a signal, compute HRV, suppress artifacts or turn held values into current observations.

Format 2 samples remain in the vendor's compressed eight-bit representation; no unsupported inverse companding is invented. Format 7 remains unsigned 16-bit native pleth counts. Neither is a calibrated optical channel, volts, percentage modulation or separately identified raw red/infrared sample. The separate OEM III 250Hz digital PPG pin and current HRPO fractional-SpO2 products are outside these UART modes.

## Timing, buffering and cleanup

Formats 2/7 carry a published **nominal 75 samples/s**, grouped into three packets/s. `nominalSampleRateHz` is deliberately source metadata, not a reconstructed hardware clock. The payload contains no native loss counter or per-sample timestamp. `receivedTimeMs` is the host receipt timestamp of the chunk completing a packet, and `receivedPacketIndex` is accepted local packet order only. Checksum and phase checks cannot detect missing whole packets or prove lossless sampling. Do not align these streams to ECG/EEG/LSL from receipt timestamps alone.

`createNoninDecoder(format, {corruption})` retains at most 130 assembly bytes and accepts at most 1MiB per `feed`. It copies completed packets. Its callback may return `false`; the returned consumed-byte count lets the host retain exactly the unconsumed suffix. Initial synchronization may discard a partial packet. The default `fail` policy becomes terminal after synchronization. Explicit `resync` discards an entire incomplete packet and searches for a checked SYNC frame; diagnostics count discarded bytes/packets and checksum/framing errors. No partial PPG packet becomes a reading. Format 1 can validate framing only.

`connectNonin` adds one owned reader and at most one copied host remainder (`maxChunkBytes`, default 64KiB, maximum 1MiB). Opening and each complete packet read have a whole-operation `timeoutMs` (default 15s, maximum 5min), so fragments cannot indefinitely reset the deadline. Hot immediate transport fragments periodically yield while a read is active; there are no per-sample timers or idle polling. Empty/oversized/shared-memory chunks and nonfinite host timestamps fail explicitly. `stats()` reports decoder counters, not inferred packet loss.

Abort, corruption, deadline or transport fault closes the owned link. `close()` is idempotent and bounded by `closeTimeoutMs` (default 2s, maximum 30s); its report includes `forced`, `portClosed`, `partialBytes` and `nativeAcquisitionStopped: false`. Only settled clean I/O releases a port object for reuse; forced/unsettled closes quarantine it. Late-opening owned ports are closed when they arrive. Close cannot prove that a sensor stopped acquiring, and sends no device command.

## Evidence and remaining acceptance

Independent synthetic vectors are generated by the stdlib-only [Python fixture producer](../../../tests/fixtures/nonin-reference.py) from the manufacturer's tables. Focused checks cover all 65,536 unsigned PPG words, all pulse/saturation words and status combinations, every fragmentation boundary, bit corruptions, dropped-byte resynchronization, ownership/abort/deadline/forced-close handling, common getters, Web Serial stream simulation and existing wire round trips. Strict consumer types check the format-specific methods and sample representations. A real loopback TCP producer exercises the decoder in a module worker through authenticated HTTP to the browser-compatible common client.

The separately compiled [OpenICE Nonin source](https://github.com/mdpnp/mdpnp/tree/ea30b5d9ea91292353c36e87852dff84c32a3e23/devices/nonin) is a cross-check for format 7 waveform, checksums and shared status bits only. Its model-specific timer/SmartPoint/battery interpretation, high/low pulse combination and overwritten four-beat SpO2 differ from this OEM Rev J specification; those behaviors are not copied. No upstream source or backend is redistributed or imported at runtime.

The current focused run passes **78 checks**: 34 OEM protocol/lifecycle checks, 13 ASCII/model/ownership checks, 3 explicit-UART/snapshot checks, 26 existing NeuroSky/shared-serial checks and 2 worker/HTTP tests (one test covers both new model hosts). Strict core and Node consumers pass. Synthetic vectors cover all 0..999 ASCII numeric words, unknown tokens, headers, native markers, every split, CRLF/bounds, shared cross-route ownership, Buffer snapshots and 8N2 Web Serial. Actual TCP producers exercise each new model in separate workers through authenticated HTTP, with zero outgoing device bytes. No full 500+suite rerun was performed. [Independent ASCII fixture producer](../../../tests/fixtures/nonin-7500-reference.py).

**Physical OEM III/7500/7500FO, actual UART/cable adapters and firmware acceptance remain pending.** Onyx II 9560, WristOx2 3150,9650, newer OEM III/HRPO, proprietary Nonin BLE GATT/cloud and additional analyzer profiles still require their own audited specifications and acceptance. The [manufacturer’s 3150 BLE feature matrix](https://www.nonin.com/wp-content/uploads/2018/10/M-18-032-01-WristOx2-3150-with-BLE-Key-FABs-Matrix.pdf) distinguishes standard PLX Continuous Measurement from proprietary pleth/PIT characteristics; this serial implementation does not turn either into an unverified BLE device profile. This increment supplies no control/alarm/medical decision system and makes no blanket Nonin model claim.

Fresh offline archives pass 145 public imports and 14 HTTP hosts, including both new model workers and the existing OEM route, with zero optional backends installed. All six archives exclude vendor PDFs/binaries/runtimes/caches; credential and 80 icon hashes pass. The exact evidence path is recorded in [machine coverage](../../../evidence/coverage/nonin-coverage.json).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Heart rate · Serial feed · Core · noninDevice

`health-codec/local/nonin` · [Type declarations](../../../dist/local/nonin.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `noninDevice(format)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof noninDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  format: Parameters<typeof noninDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ format, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof noninDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'heartRate'
  | 'oxygenSaturation'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Heart rate · Serial feed · Core · nonin7500Device</summary>

`health-codec/local/nonin` · [Type declarations](../../../dist/local/nonin.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `nonin7500Device(selectedModel, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  selectedModel: Parameters<typeof nonin7500Device>[0];
  input: Parameters<typeof nonin7500Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ selectedModel, input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof nonin7500Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'heartRate'
  | 'oxygenSaturation'
  | 'events'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

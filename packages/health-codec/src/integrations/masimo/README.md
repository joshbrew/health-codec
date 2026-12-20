# Masimo selected Radical-7 service ASCII1

<!-- generated overview -->

[Driver directory](../README.md#home-health-and-sleep) · [Guide](../../../docs/home-health/MASIMO.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected Radical-7 ASCII1 serial feed and observed HealthKit records**

Independent decoder/readonly owner and reference checks. Consumer BLE/cloud, firmware and hardware acceptance unresolved.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Serial feed · `masimoAscii1Device`

#### Setup

Supply `input` when creating the driver. See the [driver guide](../../../docs/home-health/MASIMO.md) for the accepted values. Pass the [connection or input settings](../../../docs/home-health/MASIMO.md) as `setup`.

`input` uses `{ profile, lineEnding }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { masimoAscii1Device } from 'health-codec/local/masimo';

const sensor = masimoAscii1Device(input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `masimoAscii1Device` |
| --- | --- |
| Read once | `getHeartRate()`, `getOxygenSaturation()` |
| Stream names | `heartRate`, `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate`, `oxygenSaturation` | `validity`, `unit`, `value` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

Integration ID: `masimo`. [Full guide](../../../docs/home-health/MASIMO.md). [Machine-readable routes](integration.json).

| Protocol | Scope | Owned implementation | Import |
| --- | --- | --- | --- |
| Selected Radical-7 service ASCII1 serial | Independent bounded read-only records, native clocks/status and common oxygen/pulse getters; physical acceptance pending | [types](types.ts), [codec](codec.ts), [client](client.ts), [device](device.ts) | `health-codec/local/masimo` |
| MightySat HealthKit | Existing generic platform permission/history workflow for actually published records; exact native publisher chosen by host | [shared platform](../../local/health/index.ts) | `health-codec/local/health` |

MightySat direct BLE/CSV schema, SafetyNet and partner SDK routes need their respective specified contracts. No invented cloud endpoints, SDK installation, waveform/quality inference or blanket brand compatibility. Canonical native tools live on `.api`; no aliases. See [coverage](../../../evidence/coverage/masimo-coverage.json) for access and validation boundaries.

<!-- generated driver guide -->

## Masimo: selected serial records and access boundaries

`health-codec/local/masimo` is an independent read-only adapter for the **Radical-7 service-manual13928/4649A-0307 ASCII1 record**. It is not a MightySat Bluetooth implementation or a SafetyNet cloud client. [Coverage inventory](../../../evidence/coverage/masimo-coverage.json). [Owned sources](README.md).

## Minimal common workflow

```js
import { createHealthApi } from 'health-codec/api';
import { masimoAscii1Device } from 'health-codec/local/masimo';
import { openSerialBytePort } from 'health-codec/local/serial-port';

// Obtain an authorized native port in your UI; no chooser runs during import/setup.
const native = await navigator.serial.requestPort();
const monitor = createHealthApi({
  monitor: masimoAscii1Device({
    profile: 'radical7-service-4649a',
    lineEnding: 'crlf', // Confirm on your host/device capture; never autodetected.
    source: {
      targetUserId: 'patient-a',
      connectionId: 'visit-a',
      deviceId: 'configured-monitor',
      transport: 'serial',
    },
    expectedSerialNumber: '0000070986', // Optional exact comparison, retain zeros.
    openPort: (signal) =>
      openSerialBytePort(native, {
        baudRate: 9600,
        dataBits: 8,
        stopBits: 1,
        parity: 'none',
        flowControl: 'none',
        signal,
      }),
  }),
}).device('monitor');
await monitor.start({});

try {
  const result = await monitor.getOxygenSaturation();
  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation); // {value:number|null, unit:'%', raw, validity}
    console.log(result.raw.packet); // Native fields, status tokens and device calendar.
  }
} finally {
  await monitor.disconnect();
}
```

Configure the supported dock's output mode on the monitor itself. The service manual specifies a docked, AC-powered handheld, straight-through RS-232 cable and9600/8N1/no handshake for this selected service route. Hardware and adapter electrical requirements still apply. The current operator manual confirms that serial/output choices depend on the docking station; **RDS-2 lacks serial output**. Do not infer this record for every Radical-7 firmware/dock combination. The manual prints the record but does not establish terminator bytes; choose `crlf` or `lf` only after host confirmation. Other modes, including ASCII2L/IAP/Data Collection, are separate contracts.

Node/mobile/worker hosts can inject an owned `MasimoPort` instead of Web Serial. Its `ready`, `read()` and acknowledged `close()` contract is structural; there is no automatic Node serial dependency or native binary. Existing explicit `health-codec-node/ports` tunnels may supply the bytes. Choose one decoder owner per native port. The public Masimo import loads no other device backend.

For a trusted, already-configured UART-to-TCP bridge, [the included registration](../../../../health-codec-node/examples/masimo-devices.mjs) reads `HEALTH_CODEC_MASIMO_HOST`, `_PORT`, `_OWNER`, `_DEVICE`, `_LINE_ENDING` and optional `_SERIAL`. Those values belong to the host, never arbitrary browser requests. Run that registration in the existing worker server:

```js
import { startHealthDemoWorker } from 'health-codec-node/server';

const server = await startHealthDemoWorker({
  moduleUrl: new URL('./masimo-devices.mjs', import.meta.url),
  deviceIds: ['monitor'],
  ownerId: process.env.HEALTH_CODEC_MASIMO_OWNER,
  allowedOrigins: [],
  sockets: false,
});
// Supply the returned URL/token to your authorized client;never persist the token in package assets.
```

Use the actual registration file URL relative to your host module. The server adds no vendor backend. HTTP callers use `connectHealthServer(server.url,{token:server.token})`, then `await health.start('monitor')` and the same getters. Its token/origin/owner policies remain the host's responsibility; see [server integration](../../../docs/api/SERVER.md).

## Expected output and native access

`decodeMasimoAscii1(body, options)` decodes one body without its delimiter. `createMasimoAscii1Decoder(options).feed(bytes, emit)` incrementally frames records and returns consumed bytes, stopping immediately when `emit` returns false. Its fixed buffer is512bytes by default;128–4096bytes can be selected. Invalid ASCII, duplicate/missing keys, malformed quantities/calendar or overflow terminates the decoder. There is no permissive resync, silent skipping or format fallback.

The published record keys are preserved under `packet.fields`. Required keys identify this selected subset; additional well-formed keys remain opaque. `packet.raw` owns the exact body bytes, `text` preserves spaces/precision, and `serialNumber` retains leading zeros. Quantities carry both numeric or null values and unchanged native tokens:

| Common/native view | Native key | Output |
| --- | --- | --- |
| `getOxygenSaturation()` | SPO2 | Percent; dash placeholders become null |
| `getHeartRate()` | BPM | Beats/min; dash placeholders become null |
| `.api.connection().read().packet.perfusionIndex` | PI | Native percent quantity |
| `.packet.carboxyhemoglobin` / `.methemoglobin` | SPCO / SPMET | Native percent quantities |
| `.packet.native` | DESAT, PIDELTA, PVI, ALARM, EXC | Exact strings; no invented scaling, mask meanings or alert severity |

Zero is not missing. A numeric value is not a quality assertion. This subset has no checksum, sample counter, authenticated identity or raw red/IR samples. It deliberately exposes no `getPpg()`, `getRespiration()` or synthetic clinical event interpretation. Native mask tokens remain available alongside every common reading. Requested getters consume successive records; to correlate all fields from one record use **one** `.api.connection().read()`. Concurrent readers are rejected, not secretly multiplexed.

`packet.calendar` preserves the printed month/day/two-digit year/time, with `clock:'device-local-unresolved-century'`. No timezone, century, DST, synchronized UTC or inter-device alignment is inferred. February29 in year00 remains century-ambiguous. `receivedTimeMs` is the host receipt time of the chunk finishing the record; `receivedPacketIndex` counts local accepted records, not device samples or verified absence of loss.

## Ownership, bounds and cleanup

Host-pinned `source` and `openPort` cannot be replaced by common setup. SN comparison is optional metadata checking, not hardware attestation. Device/patient assignment and sharing authorization belong to the host. Port factories receive cancellation and must provide an exclusively owned transport, not a borrowed live reader. Source strings are copied/validated at opening.

The canonical shared byte session fences simultaneous Masimo/Nonin acquisition of the same port object. Opening and each whole record read have a15s deadline by default (`timeoutMs:1..300000`), not a renewed deadline per fragment. A read accepts one bounded host chunk at a time (default65536bytes, maximum1048576). No autonomous polling, prefetch, packet queue or timer remains while idle. Tiny immediately resolved reads periodically yield so cancellation can run. No thread is needed for this low-rate scalar text decoder; a host worker can own the port/server when required.

`close()` is idempotent and bounds the caller wait (default2s, `closeTimeoutMs:1..30000`). The receipt contains `forced`, `portClosed`, `partialBytes` and `nativeAcquisitionStopped:false`; common users can inspect `.api.lastCloseResult`. Forced/unacknowledged cleanup keeps the port quarantined. Late opening after cancellation/deadline is closed on arrival. Closing sends no control bytes and cannot establish that the monitor stopped measuring. Transport, framing, serial mismatch or capacity failure terminates acquisition instead of yielding ambiguous readings.

## Consumer and hospital access inventory

| Route | What is established | Implementation boundary |
| --- | --- | --- |
| MightySat Rx app | Manufacturer describes optional Bluetooth, CSV email export and Apple HealthKit integration | Existing platform HealthKit adapter may read records actually published with user permission. No direct radio protocol, guessed export schema, vendor endpoint or waveform claim |
| MightySat CSV | Manufacturer confirms export exists | No public column/clock contract or real export sample located; no fabricated parser |
| SafetyNet / Radius PPG | Manufacturer describes app/sensor/care-provider flow | Native/cloud schema, account authorization, scopes and data access contract needed before an adapter |
| Root MOC9 / MOC-C | Manufacturer describes SDK/partner development | Partner SDK/documentation/rights and target hardware needed; no SDK bundled |
| Radical-7 service ASCII1 | Manufacturer-authored explicit sample and serial settings | Implemented selected record, typed common getters, raw/native fields; synthetic/reference checks only |
| Other monitor output modes | Current manual lists several dock-specific choices | No cross-mode or broader firmware compatibility inference |

For an already authorized Masimo app's Apple Health records, reuse the generic platform workflow rather than inventing a vendor login:

```js
import { createHealthKit } from 'health-codec/local/health';
import { nativeHealthDevice } from 'health-codec/api/sources/native-health';

const device = nativeHealthDevice(
  createHealthKit({
    targetUserId,
    connectionId,
    deviceId,
    bridge,
    originAppIds: [observedNativePublisherId],
  }),
);
// Register device with createHealthApi, request its offered metrics in setup,
// then use getOxygenSaturation/getHeartRate with explicit history time bounds.
```

Use publisher IDs observed from native records; none are guessed here. The bridge must acknowledge origin filtering. Availability depends on installed app/version, native permissions and records actually written. A HealthKit record does not imply raw pleth, PVi or every watch/app measurement is available. See [native health history](../../../docs/health-services/HEALTH-HISTORY.md) for bridge/permission/history contracts. SafetyNet/partner cloud access and direct consumer BLE remain unresolved, so the priority target remains **partial/access-gated**, even though this local serial subset is implemented.

## Sources and validation

- [Masimo-authored service manual mirror](https://manualmachine.com/masimo/radical7/7457007-service-manual/),13928/4649A-0307,section5.12 (printed5-5/5-6): selected sample and service serial parameters. No manufacturer source, manual PDF or recording redistributed.
- [Current Radical-7 operator manual](https://techdocs.masimo.com/globalassets/techdocs/pdf/lab-5475j_master.pdf),device output and serial interface sections: dock/mode restrictions. It does not establish current firmware parity with the older selected sample.
- [MightySat Rx Professional Health](https://www.masimo.com/products/wearables/mightysatrx/professional-health/): app/CSV/HealthKit capabilities; optional features vary by model.
- [SafetyNet support](https://www.mymasimo.com/products/masimo-safetynet/support/) and [Masimo2017 partner announcements](https://www.masimo.com/company/news/news-media/2017/): product/partner context, not wire/API specifications.

21 focused checks cover the published missing-value sample, clearly synthetic populated records, every split boundary, unknown/native fields, malformed input, framing/overflow, demand reads, ownership across public imports and deadline/abort/late-open/forced-close behavior. One additional actual synthetic TCP → separate worker → authenticated HTTP check confirms common/native output, raw byte transport, missing values and no device writes.70 focused and one worker HTTP regression checks cover affected existing routes; strict consumer hints pass. No serial hardware, current firmware, consumer app/account, native mobile bridge or clinical acceptance has been performed. These remain priority1 and the explicit contract follow-ups above.

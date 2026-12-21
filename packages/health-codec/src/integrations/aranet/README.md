# Aranet environmental sensors

<!-- generated overview -->

[All drivers](../README.md) / [Environment and home automation](../README.md#environment-and-home-automation) · [Detailed guide](../../../docs/environment/ARANET.md) · [API reference and types](#api-reference-and-types)

**Read current conditions or stored sensor history.** Pair a supported model and check which measurements and settings it exposes.

**External resources** · [Aranet support](https://forum.aranet.com/aranet-home-devices-aranet4-aranet2-aranet-radiation-aranet-radon/is-there-any-kind-of-developer-specification-available-which-explains-how-to-interact-with-the-aranet4-via-bluetooth/)

<details>
<summary>Supported formats and testing limits</summary>

Selected BLE current/history/settings profiles

Browser/Capacitor/worker and selected v1/v2 software proofs. Wider formats, firmware, cloud/base and physical acceptance remain.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Choose a reading · Bluetooth session · `aranetDevice`

#### Setup

[Find the connection settings and examples](../../../docs/environment/ARANET.md).

| Pass in | Where it comes from |
| --- | --- |
| `model` | The exact model you are using. `AranetModel`. |
| `input` | The data or connection your app gives the driver. Include `targetUserId`, `connectionId`. |
| `setup` | The value passed to the connection function when the driver starts. `AranetSetup`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ model, input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { aranetDevice } from 'health-codec/local/aranet';

export async function runSensor({ model, input, setup, metric, request }) {
  const sensor = aranetDevice(model, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ model, input, setup, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Use the model profile to choose supported observations. Distinguish a current measurement from an indexed history entry and preserve its unit.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `current`, `information`, `history`, `logMetadata`, `settings`, `setBluetoothRange`, `setSmartHomeIntegration`, `close` |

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

[API reference and types for `aranetDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Owned [manifest](integration.json),[wire/source matrix](source.json),[license notice](NOTICE) and [setup/data guide](../../../docs/environment/ARANET.md).

`health-codec/local/aranet` owns five selected Home sensor GATT current contracts. It reuses the canonical command-GATT ownership and pull coordinator;Web Bluetooth or an explicitly injected existing Capacitor transport supplies the radio. No optional backend/cloud dependency is imported. Model/service/format are explicit;common ambient getters coexist with complete `.api.connection().current()` and standard information reads. History,advertisements and settings are pending,not advertised as implemented;physical validation remains priority1,last.

<!-- generated driver guide -->

## Aranet environmental sensors

Priority 10 / Aranet **selected software/source review 3/3 complete**, overall **partial/gated**. Five selected current GATT layouts, v2 history, passive manufacturer codecs, explicit Aranet4/2 v1 notification windows and reviewed setting/readback operations use one isolated native/common lifecycle. Firmware encodings, physical acceptance and separate cloud/base-station/export routes remain explicit follow-ups. Next is Airthings; actual device/accounts remain priority 1, last.

## Quick setup

```ts
import { createHealthApi } from 'health-codec/api';
import { aranetDevice } from 'health-codec/local/aranet';

const room = createHealthApi({
  room: aranetDevice('aranet4', {
    targetUserId: authorizedParticipantId,
    connectionId: crypto.randomUUID(),
  }),
}).device('room');

// Enable Bluetooth and Smart Home Integration in Aranet Home first.
// Start from a user gesture for the browser device chooser.
await room.start({ smartHomeEnabled: true });
const result = await room.getTemperature();
if (result.status === 'ok') {
  consumeAmbientQuantity(result.data.temperature); // raw integer,value or null,unit,valid
  consumeCompleteReading(result.raw); // includes CO2,humidity,pressure,etc
}
await room.disconnect();
```

Without explicit `smartHomeEnabled:true`, setup returns Bluetooth guidance before a chooser or radio operation. This is your confirmation, not device-setting detection. Pair using the displayed PIN if the platform requests it; do not pass PINs or account tokens into this package. For a previously selected device, pass `device` in the factory or setup. Factory-pinned device/adapter selections cannot be retargeted by setup. Unknown fields/accessors/credentials and unsupported model/service/format choices fail before IO.

Select the older service explicitly in `service` for pre1.2.0 Aranet4 firmware. `aranet4Format:'basic'` selects its9-byte current characteristic; default `extended` selects13 bytes. Other models use the current service and their exact tagged layouts. No failed probe triggers a service/model/length fallback. Model selection and a Bluetooth name are host assertions, not authenticated hardware identity. Call `.api.connection().information('model'|'serial'|'firmware'|'hardware'|'manufacturer')` explicitly for standard Device Information bytes/text; their presence and meaning still need actual firmware acceptance.

## Models and typed outputs

| Model selector | Current GATT contract | Common getters |
| --- | --- | --- |
| `aranet4` | CO2 ppm, ambient temperature degC, pressure hPa, humidity %, battery %, status code; extended interval/age seconds | `getProfile`, `getTemperature`, `getPressure` |
| `aranet2` | Ambient temperature, humidity at 0.1%, battery, interval/age, status bits and separate temperature/humidity status codes | `getProfile`, `getTemperature` |
| `radiation` | Current unsigned 32 dose rate in nSv/h; exact unsigned 64 accumulated nSv and accumulation seconds as `bigint`; battery/interval/age/status bits | `getProfile`; all measurements through native API |
| `radon-plus` | Radon Bq/m3, ambient temperature/humidity/pressure, battery/interval/age/status, 24h/7d/30d average records | `getProfile`, `getTemperature`, `getPressure` |
| `radon-one` | Radon/pressure/battery/interval/age/status/averages; no inherited Plus temperature/humidity | `getProfile`, `getPressure` |

The exact generic type propagates from the model literal through `createHealthApi`, all native getters, and `decodeAranetCurrent`. For example, radiation has bigint totals and no temperature getter; Radon One has no Plus channels. Common temperature is **ambient temperature**, pressure is **atmospheric pressure**. They are not body temperature, blood pressure or other physiological quantities. CO2, humidity, radon and radiation retain their full source-specific native API rather than being mislabeled as health metrics.

```ts
const native = room.api.connection();
const full = await native.current(); // AranetReading<'aranet4'>
full.current.co2.value; // number | null,ppm
full.current.raw; // Uint8Array,original GATT value
```

For a standalone session, use `connectAranet({model:'radiation',targetUserId,connectionId,smartHomeEnabled:true})`, then `current()` and `close()`. The full native API is canonical on `.api.connection()` for common handles; there is no second vendor wrapper/alias. `getProfile()` reads no measurements and reports the software contract, including `historyProtocol:'v2'`. This is not a successful physical firmware capability probe.

Quantities preserve the raw integer, unit, value and validity flag. Invalid CO2/pressure/temperature/humidity2/radon encodings become `value:null`, not invented zero or `-1`. Valid zero readings remain zero. Temperature keeps its1/20-degree wire resolution without display rounding; pressure/humidity2 use1/10 scaling. Basic Aranet4 packets omit interval/age rather than inventing them. Unknown status values/bits and radon tail bytes survive in the complete raw packet. Radon averages retain native time seconds and error/progress marker integers; progress is not automatically a percentage or a UTC timestamp. Plus zero temperature/humidity is not treated as absent; One omits unsupported channels because the model was explicitly selected.

The pinned unsigned/invalid-flag reference and other implementations disagree about negative temperature encoding. High-bit temperature words remain raw with `value:null`; the library does not guess signed subzero readings or expose them as large positive temperatures. Exact model/firmware negative-temperature vectors remain a tracked firmware follow-up after selected closeout.

`receivedTimeMs` is a host receipt clock (default `Date.now`); zero from an injected finite clock is preserved. Native `ageSeconds`/`intervalSeconds` remain relative values. We do not synthesize a precise acquisition timestamp, merge readings or claim clock synchronization. Radiation current dose-rate encoding differs from history; uint64 totals/durations never pass through `Number` or implicit JSON serialization. Use the existing typed wire transport when moving these values between processes.

## Demand,callbacks and ownership

No measurement, setting write, notification subscription, background polling or automatic reconnection occurs during construction/setup. Each common getter or stream demand performs one current read. The session serializes its native transaction lease; competing direct/common reads reject as busy. Default `minReadIntervalMs:1000` bounds repeat read demand; set your desired spacing explicitly (0 opts into unthrottled calls). The wait exists only while a consumer requests another reading; no timer, buffer or worker remains polling while idle or while a callback is processing. The device's actual measurement interval can be much slower than the read rate; repeated native measurements are not new acquisitions.

```ts
import { consumeHealthStream } from 'health-codec/api';

await consumeHealthStream(
  room.stream('temperature', { signal }),
  async (result) => {
    if (result.status === 'ok') await consumeCompleteReading(result.raw);
  },
);
await room.disconnect();
```

Awaited callbacks provide demand control. A common stream return ends that consumer; disconnect explicitly to release the owned GATT session. `.api.lastCloseResult` retains `{forced}`; startup errors also carry their owned `closeResult`, which the common coordinator preserves when setup never reaches ready. Per-operation timeout defaults 10s (1–60000 ms); close waits at most 2s or the shorter operation timeout. Timeout/abort/disconnect fences late completions and closes the session. If native IO never settles, the receipt is forced and the shared lease stays quarantined; it cannot be reused merely because a JS promise timed out. A malformed packet fails the whole read and closes; no partial sample or guessed fallback escapes.

## Browser,Capacitor and selected backends

Secure Web Bluetooth is the default browser boundary. It requires browser/platform support and a user-gesture chooser; desktop Node has no built-in Bluetooth radio implementation. Inject an existing structural `DeviceHandle`/`DeviceBluetooth` host when needed. For mobile, select the independent `health-codec/local/capacitor` adapter and supply your explicitly installed `@capacitor-community/bluetooth-le` **BleClient**:

```ts
import { createCapacitorBluetooth } from 'health-codec/local/capacitor';

const bluetooth = createCapacitorBluetooth(BleClient);
await bluetooth.initialize();
// Pass bluetooth to aranetDevice(...) or room.start({bluetooth,smartHomeEnabled:true}).
// After disconnecting all selected devices:
await bluetooth.close();
```

The Aranet entry imports no Capacitor plugin, Python/Bleak, cloud client, other device profile or native backend. It reuses the canonical bounded command-GATT ownership and common pull coordinators. These tiny low-rate scalar reads need no dedicated acquisition worker; the isolated JS entry works in a module worker with a host-supplied bridge, while native chooser/radio operations stay on their required host. No new worker/backend download is triggered.

## Evidence and remaining work

The manufacturer [points DIY BLE users to third-party implementations](https://forum.aranet.com/aranet-home-devices-aranet4-aranet2-aranet-radiation-aranet-radon/is-there-any-kind-of-developer-specification-available-which-explains-how-to-interact-with-the-aranet4-via-bluetooth/). Wire evidence is the [pinned vendor-linked MIT Python project](https://github.com/Anrijs/Aranet4-Python/blob/414079ccb3abc6baf95ce32a919a6be3226d6c39/aranet4/client.py), not an official stable GATT contract. The [manufacturer's current integration guide](https://help.aranet.com/aranet-home-app/aranet-home-app/integrations.md) describes Smart Home Integration and selected Home models. [Source decisions](source.json), [attribution](NOTICE) and [increment audit](../../../evidence/audits/aranet-audit.json) record the exact implemented subset. Synthetic vectors/bridges are software evidence; no physical model, firmware, range, battery, calibration or medical accuracy acceptance is claimed.

The implemented v2, advertisement, selected v1 and setting contracts are described below. Wider v1 radiation/radon formats, signed-temperature encodings and actual firmware acceptance remain partial. No calibration/reset/DFU/arbitrary register command, private radio, CSV archive, PRO/base-station, Aranet Cloud, Home Assistant server or MQTT client is implemented by this Home BLE profile. Those products/paths do not inherit Home BLE compatibility. Hardware/live accounts remain priority 1, last.

## Bounded v2 history

```ts
const native = room.api.connection();
for await (const page of native.history('co2', {
  startIndex: 1,
  endIndex: 100,
  maxRecords: 100,
  signal,
})) {
  await saveNativePage(page); // await your storage/processing;no next read until demand
}
// Same session is still available;disconnect when your workflow ends.
```

The eight parameter contracts are model-specific:

| Parameter | Selected models | Exact history value |
| --- | --- | --- |
| `temperature` | Aranet4, Aranet2, Radon Plus | u16 word /20 degC; invalid/ambiguous high-bit words retained as raw/null |
| `humidity` | Aranet4 | u8 %; no invented sentinel for an unusual byte value |
| `pressure` | Aranet4, Radon Plus, Radon One | u16 /10 hPa, high-bit invalid flag |
| `co2` | Aranet4 | u16 ppm, high-bit invalid flag |
| `humidity2` | Aranet2, Radon Plus | u16 /10 %, high-bit invalid flag |
| `doseRate` | Radiation | u16 word ×10 nSv/h plus one stride padding byte; high-bit invalid flag |
| `doseTotal` | Radiation | exact u64 nSv as `bigint`; high-bit invalid flag retains original bigint with null value |
| `radon` | Radon Plus, Radon One | u32 Bq/m3; native error/no-data codes preserved as raw/null |

There is no inferred pulses/dose channel, Plus channel on One, or automatic parameter substitution. Literal parameters carry exact units/scalar types through `AranetHistoryParameter<M>`, `AranetHistoryValue<P>`, `AranetHistoryFrame<P>` and `AranetHistoryPage<P>`. The pure `decodeAranetHistory(parameter,bytes)` and `aranetHistoryCommand(parameter,startIndex)` use the same implementation as the native session.

Each v2 demand explicitly writes `0x61,parameter,nextStartIndexLE` to the command characteristic, then reads `f0cd2005`. It changes the read cursor, not device measurement settings. The second pinned implementation resets this cursor for every chunk; the library does not assume reads advance it automatically. The 10-byte native header retains parameter, interval seconds, total readings, age seconds, one-based start index and count. Record indices/age are relative device metadata; there is no fabricated UTC acquisition clock, timezone conversion or atomic snapshot. Observed interval/total changes, backward age, gaps and overlaps fail with `snapshot` and close. Unobservable full-ring replacement cannot be ruled out from this header alone.

Each page retains the original complete `frame.raw`, declared `frame.values`, unknown trailing/padding bytes, and host receipt/source metadata. `page.values`/`startIndex`/`count` select the requested range; the final native frame can also contain values beyond the requested end. End indices beyond available native history stop at its actual total. Empty native history yields an explicit zero-count done page. No default-filled fake measurements, combined full-log array or silent truncation is created.

Default bounds are 4096 requested records, 256 native page reads, 1 MiB raw bytes, 20 consecutive empty/stale responses, 100 ms idle backoff and 15s elapsed transfer budget. Maximums are 65535 records, 10000 pages, 64 MiB, 100 empty responses, 10–1000 ms backoff and 120s. Native reads are individually limited to 512 bytes and their existing operation timeout. Every native read, including stale/empty responses, counts against page/byte budgets. An unbounded full-history request exceeding `maxRecords` fails; choose an explicit smaller range or deliberately raise bounds. No silent fallback to notification-v1 is performed.

History is lazy until first demand and holds the one native transaction lease across yielded pages. Current/information/other history transactions reject busy while it is owned. There is no read ahead or deadline timer while a page is yielded; the elapsed budget is checked at next demand and bounds active IO independently of the native timeout. Early iterator return releases the lease and leaves the connection available; the next explicit history request resets its cursor. Abort/error/deadline closes and fences native IO; the existing quarantine/close receipt applies. Always use `for await` or `finally { await iterator.return(); }` when stopping early.

## Passive advertisements

```ts
import { decodeAranetAdvertisement } from 'health-codec/local/aranet';

const view = event.manufacturerData.get(0x0702); // supplied by your selected host scanner
if (view) {
  const packet = decodeAranetAdvertisement('aranet4', {
    manufacturerId: 0x0702,
    data: new Uint8Array(view.buffer, view.byteOffset, view.byteLength),
  });
  if (packet.values) consumeAmbientAdvertisement(packet);
}
```

This is a pure decoder, not a scanner. Supply the company0x0702 manufacturer **payload only**, excluding company-ID bytes and BLE AD envelope. Select the model explicitly; Aranet4 has no type prefix, the other selected layouts check tags1/2/3. Enabled measurements require the selected22-byte Aranet4 or 24-byte other-model layout. Disabled Smart Home Integration exposes parsed flags/raw firmware bytes with `values:null`; it does not expose hidden/stale measurements. No firmware version string is guessed across disagreeing header interpretations. Whole raw payload and metadata remain available.

| Advertised layout | Difference from GATT/history |
| --- | --- |
| Aranet4 | CO2/temperature/pressure/u8 humidity, battery/status, relative interval/age and wrapping u8 counter |
| Aranet2 | Temperature/u16 humidity2, status subfields, relative interval/age and counter |
| Radiation | u32 accumulated nSv/u32 accumulation seconds and u16 nSv/h rate as numbers; not GATT uint64 or history rate ×10 |
| Radon Plus | u16 radon, temperature/humidity/pressure and counter; no GATT average records |
| Radon One | Radon/pressure and counter; no inherited Plus temperature/humidity or GATT averages |

Zero values and native status bits remain unchanged. The counter wraps and does not authenticate continuity; advertisements do not authenticate a physical model/participant. The existing Capacitor facade covers selected-device GATT, not a promised advertisement scanner; choose a host scanner and its explicit platform permissions separately. Browser advertisement APIs vary by platform and may be unavailable. No scan loop, radio, worker or backend is started by decoding.

## Host HTTP/socket commands

Local `.api` stays complete. For remote business logic, use the existing [optional Node server](../../../../health-codec-node/README.md) and explicitly expose bounded application commands. For example, a host registration can wrap its selected device:

```ts
const device = aranetDevice('aranet4', hostOptions);
const registration = {
  setup: { smartHomeEnabled: true },
  commands: ['history'], // explicit remote allowlist
  device: {
    ...device,
    commands: {
      async history(_request: {}, context: { signal: AbortSignal }) {
        const pages = [];
        for await (const page of device.api.connection().history('co2', {
          startIndex: 1,
          endIndex: 100,
          maxRecords: 100,
          maxPages: 100,
          maxBytes: 65536,
          timeoutMs: 5000,
          signal: context.signal,
        }))
          pages.push(page);
        return pages;
      },
    },
  },
};
// Return {room:registration} from your server module's createDevices().
```

Keep model, parameter, owner/device identity, transport and bounds under host policy. The existing authenticated server enforces device/command grants; unlisted commands remain forbidden. A remote caller can use the familiar `start`, `command('history',{})` and `disconnect`; the canonical wire preserves bigint, typed raw bytes, zeros and null. No new transport schema or arbitrary GATT endpoint is added. The HTTP/socket server and radio host are separately selected; the core integration installs neither.

## Native v1 notification windows

```ts
const room = createHealthApi({
  room: aranetDevice('aranet4', {
    targetUserId,
    connectionId,
    notificationHistory: true,
  }),
}).device('room');
await room.start({ smartHomeEnabled: true });
for await (const window of room.api
  .connection()
  .notificationHistory('co2', {
    startIndex: 1,
    endIndex: 100,
    maxRecords: 100,
    windowRecords: 16,
    signal,
  }))
  await saveNativeWindow(window);
await room.disconnect();
```

`notificationHistory:true` is an explicit setup opt-in that discovers `f0cd2003` in the already selected service; it starts no subscription or download during setup. It is available for selected Aranet4/Aranet2 contracts only. Without the opt-in, the native method rejects `unsupported` before IO and leaves the v2 session usable. Radiation/radon do not inherit the v1 decoder, setup flag or method because the available v1 reference uses narrow words without a sufficient wider-format contract. Model-specific editor hints enforce this boundary. There is no service/protocol fallback.

`.notificationHistory` is the native v1 protocol; `.history` is the native v2 protocol. They retain their actual different header/data structures. V1 requests are eight bytes:`0x82,param,zero16,start16,end16` with one-based inclusive indices. The four-byte notification header contains only parameter, start and count. The independent `decodeAranetNotification`/`aranetNotificationCommand` use the same native contract. Humidity is u8, the other selected temperature/pressure/CO2/humidity2 parameters are u16; source scales, invalid words and raw padding remain unchanged.

Each consumer demand reads bounded native log metadata, requests a small window, writes before subscribing as in both pinned primary implementations, collects that window and awaits unsubscribe **before yielding**. `AranetNotificationPage<P>` retains complete native `frames` with four-byte headers and a separate `metadata` snapshot with original total/interval/age characteristic bytes. It never synthesizes v2 headers or UTC acquisition times. Model parameter validation, contiguous requested indices, metadata interval/total/backward-age checks and strict terminal handling reject observable gaps/rollover or partial results. A zero-count terminal packet may follow the requested data; unexpected data/premature termination fails rather than being silently discarded.

Defaults are 16 requested samples/window, 32 buffered packets, 8192 buffered bytes, 4096 total packets, 4096 requested records, 1 MiB total bytes and 15s elapsed budget. Window size is 1–64, buffer count 1–256, buffer bytes 4–131072, total packets1–65535, records1–65535, total bytes 4–64 MiB and timeout1–120000 ms. Original metadata reads count toward total bytes. Notifications cannot await your callback; queue overflow closes visibly. No subscription, buffer backlog or deadline timer remains while a completed window is yielded. Cancellation/error/deadline/unsubscribe failure closes and fences the owned link; normal return releases the reader and leaves it available. The optional Capacitor bridge follows the same subscribed-value/cancellation path without a second protocol implementation.

`logMetadata()` reads the same separate total/interval/age characteristics explicitly for local business logic. Each raw word must be exactly two bytes. These are sequential observations, not an atomic log lock.

## Settings and readback receipts

```ts
const native = room.api.connection();
const before = await native.settings(); // state flags/display preferences + raw interval
const changed = await native.setBluetoothRange('extended');
if (!changed.verified) handleReadbackMismatch(changed.observed);
// Selected Aranet4/2 only:
const interval = await native.setMeasurementInterval(5);
// Explicitly changes advertising integration;never called by setup:
const sharing = await native.setSmartHomeIntegration(false);
```

Sensor-state tagsF1/F2/F3/F4 are checked against the selected model before a setting write. `AranetState<M>` keeps original state/tail bytes, native flag bytes, Bluetooth range, integration/LoRa flags, buzzer state, display units, calibration state/progress and model-specific automatic calibration/warning/pulse-beep/display-unit fields. Unsupported decoded fields remain null; unknown bits remain raw. Display preferences do not rescale acquisition units. `AranetSettings<M>` adds the separately read exact interval word.

Only three reviewed native commands are built:`0x90,minutes` for Aranet4/2 intervals1/2/5/10, `0x91,0|1` for Smart Home Integration, and `0x92,0|1` for normal/extended Bluetooth range. Invalid values fail before IO. Fixed-cadence radon/radiation have no interval setter in either runtime or hints. Range/integration writes read and validate the selected state first, write once, then read back. Interval writes validate state and compare the interval word before/after. The receipt retains `command`, `previous`, `observed`, `requested` and `verified`; mismatch returns `verified:false` without retry or rollback. Verification is observed equality, not a physical behavior acknowledgement. A write may already have applied if subsequent readback fails; the session closes and no automatic retry occurs.

Settings/log/history/current operations share the same exclusive native lease. No settings change occurs implicitly. Local setters are not remote commands by default; the server proof explicitly denies settings when the host grants only history. Hosts may deliberately define their own narrowly bounded allowlisted business commands. No arbitrary command write, calibration, reset, firmware update or raw register endpoint is exposed.

## Closeout and explicit follow-ups

| Reviewed group | Implemented selected route | Remaining boundary |
| --- | --- | --- |
| Aranet4 | Basic/extended current, explicit old/current service, v2, v1 opt-in, passive packets and reviewed readback controls | Actual firmware/service/retention/notification termination/radio acceptance; subzero encoding evidence |
| Aranet2 | Current, v2, humidity2 v1 opt-in, passive packets and reviewed readback controls | Actual firmware/negative-temperature/retention/permissions/rates acceptance |
| Radiation | Exact uint64 GATT/v2 integral, narrower passive fields, state/range/integration controls | Wider v1 acquisition contract and actual firmware; no inherited interval setter |
| Radon Plus / One | Distinct current/averages, v2/passive fields, state/range/integration controls | Wider v1 contract and actual firmware; One has no inherited Plus channels, neither has interval setter |
| PRO/base stations/Cloud/CSV | Separate primary interfaces identified | No adapter or authenticated account/base acceptance in this Home BLE review |

The [manufacturer documents a separate Aranet Cloud API](https://help.aranet.com/aranet-cloud-page/aranet-cloud-landing-page/integrations-and-extensions/cloud-api.md) with workspace API keys and its own versioned JSON/UTC contract. That public interface is a future independent cloud adapter, not a claimed approval-only API or a consequence of BLE support. The [PRO MQTT documentation](https://help.aranet.com/base-stations/base-stations/integrations-and-3rd-party-systems/mqtt/general-mqtt-structure.md) requires a separately configured broker, permissions, topics and chosen payload format. No broker/client or cloud scheduler is installed by this entry. Versioned representative CSV/export samples are still needed before a vendor file schema is claimed. Negative-temperature and firmware-header interpretations remain exact-evidence follow-ups, not guessed compatibility modes.

Current and previous increment audits preserve the tested subsets and source hashes; [the canonical audit](../../../evidence/audits/aranet-audit.json) records the final selected3/3 status.79 focused checks, strict installed/downstream types, real module-worker, explicit Capacitor notification/readback boundary, authenticated bounded v1/v2 HTTP commands and offline core-only installation pass. These use synthetic data/transports; physical/account acceptance remains priority 1, last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Bluetooth session · Core · aranetDevice

`health-codec/local/aranet` · [Type declarations](../../../dist/local/aranet.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `aranetDevice(model, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `AranetSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `current`, `information`, `history`, `logMetadata`, `settings`, `setBluetoothRange`, `setSmartHomeIntegration`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Selection = Parameters<typeof aranetDevice>[0];
type Definition = ReturnType<typeof aranetDevice<Selection>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  model: Parameters<typeof aranetDevice>[0];
  input: Parameters<typeof aranetDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ model, input, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof aranetDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Environment and home automation](../README.md#environment-and-home-automation) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

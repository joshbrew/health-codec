# Sensel Morph independent USB CDC

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/SENSEL.md) · [API reference and types](#api-reference-and-types)

**Read touch positions and pressure across a Morph surface.** Select its serial port and choose contact data or complete force frames.

**External resources** · [Sensel API](https://github.com/sensel/sensel-api/tree/ad66eab0abff1e64cf334f4bf62b87750edf0dd8)

<details>
<summary>Supported formats and testing limits</summary>

Selected Morph CDC serial and native contact/force frames

515 public frames compared with pinned reference. Owned browser/host serial checked. Physical descriptor/platform acceptance pending.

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

### Choose a reading · Serial feed · `senselDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/SENSEL.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `SenselMapping`. |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `detail`, `contentMask`, `contactMask`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { senselDevice } from 'health-codec/local/sensel';

export async function runSensor({ mapping, input, metric, request }) {
  const sensor = senselDevice(mapping, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, input, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose the enabled scan content. Contact records and force grids have different sizes. Preserve the frame header and grid dimensions.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `readRegister`, `stats`, `close` |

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

[API reference and types for `senselDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Owned independent USB CDC request/reply session,frame/contact/pressure-RLE/label decoder and common selected handles. Stable import:`health-codec/local/sensel`. No SDK or optional runtime is downloaded or bundled. Browser Web Serial and host-provided serial links remain explicit.

See [../../../SENSEL.md](../../../docs/motion/SENSEL.md) for native types,SDK-versus-raw units/clocks,compact setup,serial ownership,cleanup receipts,worker/server reuse and physical/other-interface limits. [integration.json](integration.json) points to protocol sources and shared common/serial boundaries.

<!-- generated driver guide -->

## Sensel Morph: independent USB CDC and force-image decoding

`health-codec/local/sensel` provides a browser-safe decoder and an owned synchronous serial session. It uses the public Sensel register/frame layout and separately documented pressure/label compression. No Sensel SDK, decompression DLL, Python package or Node serial backend is imported or downloaded. [Coverage](../../../evidence/coverage/sensel-coverage.json) and the [integration folder](README.md) identify the checked boundary.

## Start a selected device

```ts
import { createHealthApi } from 'health-codec/api';
import { senselDevice } from 'health-codec/local/sensel';
import { openSerialBytePort } from 'health-codec/local/serial-port';

// Run the chooser in a browser user gesture. Keep the granted port explicitly selected.
const port = await navigator.serial.requestPort({
  filters: [{ usbVendorId: 0x2c2f, usbProductId: 0x0003 }],
});
const board = createHealthApi({
  morph: senselDevice(
    {
      force: true,
      accelerometer: true,
      activity: true,
      events: true,
      profile: true,
    },
    {
      profile: 'morph-cdc-v1',
      source: {
        targetUserId: 'owner',
        connectionId: 'morph-session',
        deviceId: 'selected-morph',
        transport: 'sensel-cdc',
      },
      detail: 1,
      contentMask: 0x0f,
      contactMask: 0x0f,
      openPort: (signal) =>
        openSerialBytePort(port, { baudRate: 115200, signal }),
      // serial: savedNativeSerial, // optional exact native serial-register pin
    },
  ),
}).device('morph');

await board.start({});

try {
  const profile = await board.getProfile(); // observed serial,firmware,scales,geometry
  for await (const reading of board.stream('force')) {
    if (reading.status === 'ok') {
      consume(reading.data.force); // image and/or native contacts,with native clock
      saveRaw(reading.raw); // complete native frame,labels,contacts and bytes
    }
  }
} finally {
  await board.disconnect();
}
```

The chooser supplies selection even when no serial pin is configured. The optional `serial` compares the device's native serial register, which can differ from the operating system's USB serial identifier. Metadata returns the observed native string and original padded serial bytes. The adapter verifies magic, protocol1, Morph deviceID3,185×105 sensor dimensions, supported requested content and sane geometry/contact/scales before configuration writes. It rejects a sensor already scanning before setup; it does not stop another application's acquisition. These are protocol/selection checks, not cryptographic hardware authentication.

`detail:0` selects the checked high93×53 compressed grid with 2×2 scale metadata; `detail:1` selects medium47×27 with 4×4 metadata. Both describe the 185×105 sensor. No low-detail/other-device/other-compression profile is claimed. Firmware versions remain in metadata; current physical/platform/firmware acceptance is still required.

| Native content bit | Data | Common access |
| --- | --- | --- |
| `0x01` | Compressed source force grid | `getForce().data.force.image` |
| `0x02` | Compressed categorical label grid | raw frame or activity |
| `0x04` | Contacts with optional geometry/deltas | force, events, raw/activity |
| `0x08` | Signed 16-bit XYZ acceleration counts | accelerometer, raw/activity |

`contentMask` selects the delivered sections. `contactMask` selects ellipse1, deltas2, box4, peak8; all 16 combinations are parsed. A selected common getter must have the corresponding native content enabled: force needs image or contacts, acceleration needs bit8, events need contacts. Label-only acquisition is available through activity. There is no `getPressure()` offering: a force image is not a calibrated pressure map in kPa.

## Expected output and native fidelity

`SenselReading` distinguishes `kind:'frame'` from `kind:'profile'`. Profile reads carry metadata and do not fabricate a sensor frame or advance acquisition. Native `.api.connection().read()` returns `SenselSampleReading` with `frame`, source identity, host receipt time, index, continuity report and a native device clock. Complete frame payload bytes remain in `frame.raw`.

`forceImage` contains the source grid descriptor, `Uint16Array rawCounts`, `Float32Array values`, `forceScale` and `unit:'sdk-grams'`. Values divide native counts by the queried power-of-two force scale, matching the SDK convention. They are force samples, not mass, Newtons or force per unit area. No calibration, pressure conversion, thresholding, clipping, baseline subtraction, cell summation or interpolation is applied. The returned grid is the actual compressed source grid, not the SDK's interpolated185×105 image. This avoids a larger computed image and preserves original spatial samples.

Labels retain their independent `Uint8Array`, source-grid geometry and background255. Other label IDs are preserved without interpolation or a finger/person identity assertion. No raster-derived centroids or ellipses replace firmware contact fields.

Contacts contain every raw integer field and the SDK's fixed-point projections. Centers, axes, deltas and boxes use the queried dimensional scale; force fields use force scale; orientation uses angle scale. Signed angles/deltas remain signed. Contact IDs are recycled native contact identifiers, not stable fingers. Unknown state values remain numeric alongside `stateName:'unknown'`. The public SDK header and user guide disagree on area units, so the scaled value has `areaUnit:'native-unspecified'`. Peak coordinates have another documented discrepancy: the SDK divides by dimensional scale, while empirical firmware captures interpret raw peak X/Y differently. Both raw peak integers and `peak.sdkX/sdkY` are retained with unspecified coordinate units; no rendering convention is imposed.

Acceleration remains an `Int16Array` with `unit:'native-count'`. The SDK exposes signed counts, while other documentation describes g or an empirical counts/g factor. This implementation does not guess a physical conversion from those conflicting descriptions.

Timestamp is the exact unsigned 32 native field. Its clock uses `unit:'native-tick'`; the queried time-shift byte does not establish a UTC epoch or sampling frequency. No time unwrapping or elapsed-seconds conversion occurs. Host `receivedTimeMs` remains separate. Rolling counters retain all 8 bits; first-frame delta is unknown. Subsequent modulo256 deltas and a skipped-frame lower bound are explicit; duplicate delta0 is ambiguous. Counter resets, reordering and multiple wraps cannot be distinguished from these fields alone, so continuity is never guaranteed.

Common getters share one exclusive demand cursor. Separate getter calls consume subsequent frames. Use activity/raw once and fan out locally to process all sensor families from one frame. `getEvents()` projects native contact states at the original frame clock and retains native readings alongside them. Profile reads consume no frames. Native `.api.connection()` provides `metadata()`, `read()`, `readRegister(address,size)`, `stats()`, `close()` and `closed/ready`. Read-only register operations serialize with acquisition; size0 selects variable read. Direct scan-read register access is reserved for `read()` so it cannot bypass frame accounting. Arbitrary register writes, LED animations, calibration/threshold/firmware changes and asynchronous/buffered scan modes are not exposed here.

## Framing,ownership and cleanup

The serial session uses fixed and variable request/reply framing, exact register/size/acknowledgement checks and payload checksums. Payloads are capped by the native 16-bit length; transport chunks are bounded 64 KiB. Frame parsing checks all section lengths, count/mask limits, run lengths and trailing bytes before delivery. Compression metadata is queried and checked before scanning. A frame must fill the declared grid exactly, including the following label section. The decoder rejects mismatched/stale grid metadata instead of trying another grid and silently changing interpretation.

Setup saves and reads back buffer control, detail, content and contact mask, then enables synchronous scanning. Buffer control0 requests one native frame per demand. There is no polling loop while idle, unbounded queue or background drain. A slow consumer can miss hardware scans; the counter report preserves the limited evidence available. Source-grid typed arrays are allocated once per delivered frame; no worker or native process is created per sample.

Default command/open deadline is 5s, max 300s, and applies to an entire reply as well as individual transport calls. Slow byte trickles cannot keep a request alive indefinitely. Default close wait is 2s, max 30s. Concurrent operations fail busy. The adapter leases its supplied port and never closes another Sensel session's borrowed port. Underlying Web Serial independently owns/quarantines the actual native port.

On orderly close or idle abort, the adapter stops its own scan and restores saved settings, checking acknowledgements/readback, before closing the transport. The receipt separately reports `forced`, `portClosed`, `nativeAcquisitionStopped`, `settingsRestored`. A protocol fault, pending/hung operation, late open or cleanup deadline can leave device state unconfirmed. In that case the receipt does not claim successful stop/restoration; the host must check/recover through its operator/vendor workflow before reuse. Leases remain until native closure and outstanding calls settle where the owned port is known. Late returned ports are closed without issuing late setup commands. Code-only diagnostics exclude serial strings and sensor payloads.

The core is DOM-independent and can run in a browser module worker with an explicitly matched previously granted port, or another host-provided `SerialBytePort`. The browser chooser remains a user gesture; this adapter does not call `getPorts()[0]` or bypass permissions. Node needs a host-selected compatible serial provider or serial tunnel; this increment does not install or ship a Node USB driver/serial library. Register the same definitions in the existing acquisition-worker HTTP/socket server. Fixed host setup prevents remote callers from replacing the port, identity pin or acquisition configuration. Existing canonical health wire preserves all typed arrays and unsigned timestamp values. Native register access remains a host-side tool; remote clients receive the common server interface.

## Validation and remaining work

32 new focused checks cover all 16 frame masks, all 16 contact masks, high/medium RLE and labels, signed fields, raw/SDK peak views, truncation/overflow/checksum errors, configuration/identity/borrowed-port fencing, readback/restoration, abort/deadline/late-open behavior, counter wrap/ambiguity and real acquisition-worker HTTP.45 shared API regressions and strict core/Node public type consumers pass. Edge module-worker tests exercise actual Web Streams and the Web Serial adapter against a synthetic CDC device; they do not claim a physical browser USB session.

Against the independent Python decoder pinned at `486b2804ec51c7cab3da2f648e4f40588ac5f1e3`, all 515 frames in its public full-content recording matched2,538,435 raw force cells, 2,538,435 label cells and 937 contacts. Native clocks/counters and checksums also matched. Raw peak coordinates were compared directly; the separately retained SDK-scaled view is intentionally different from that decoder's empirical peak projection. The recording, Python decoder and vendor SDK sources remain research-only and are not redistributed.

Remaining: physical/current firmware/platform/USB/driver and sustained-rate validation; other compression grids/stale-grid transition recovery; optional explicit full-sensor interpolation and calibrated physical acceleration/pressure; LED/control APIs, async/buffered acquisition, raw Bluetooth/HID and an optional Node USB serial provider. The empirical compression reference reports limited hardware validation; it is not an official vendor conformance specification. Other pressure-mat vendors remain separate integrations.

Primary references: [Sensel SDK source](https://github.com/sensel/sensel-api/tree/ad66eab0abff1e64cf334f4bf62b87750edf0dd8), [SDK packed protocol fields](https://github.com/sensel/sensel-api/blob/ad66eab0abff1e64cf334f4bf62b87750edf0dd8/sensel-lib/src/sensel_protocol.h), [official API guide](https://guide.sensel.com/api/), [independent protocol/decoder/captures](https://github.com/CreativeInquiry/Sensel-Morph-Liberation/tree/486b2804ec51c7cab3da2f648e4f40588ac5f1e3), [empirical protocol notes](https://github.com/CreativeInquiry/Sensel-Morph-Liberation/blob/486b2804ec51c7cab3da2f648e4f40588ac5f1e3/docs/communications_protocol.md). Both source projects publish MIT licenses; this is an original implementation with provenance retained in [reference audit](../../../evidence/audits/reference-audit.json).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Serial feed · Core · senselDevice

`health-codec/local/sensel` · [Type declarations](../../../dist/local/sensel.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `senselDevice(mapping, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `readRegister`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof senselDevice>[0];
  input: Parameters<typeof senselDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof senselDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Gaze and motion](../README.md#gaze-and-motion) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

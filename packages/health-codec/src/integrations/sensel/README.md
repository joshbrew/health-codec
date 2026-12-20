# Sensel Morph independent USB CDC

<!-- generated overview -->

[Driver directory](../README.md#gaze-and-motion) · [Guide](../../../docs/motion/SENSEL.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected Morph CDC serial and native contact/force frames**

515 public frames compared with pinned reference. Owned browser/host serial checked. Physical descriptor/platform acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Serial feed · `senselDevice`

#### Setup

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`mapping` uses `SenselMapping`. `input` uses `{ profile, source, detail, contentMask, contactMask }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { senselDevice } from 'health-codec/local/sensel';

const sensor = senselDevice(mapping, input);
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

| While connected | `senselDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `readRegister`, `stats`, `close` |

Choose the enabled scan content. Contact records and force grids have different sizes. Preserve the frame header and grid dimensions. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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

<!-- end overview -->

Owned independent USB CDC request/reply session,frame/contact/pressure-RLE/label decoder and common selected handles. Stable import:`health-codec/local/sensel`. No SDK or optional runtime is downloaded or bundled. Browser Web Serial and host-provided serial links remain explicit.

See [../../../SENSEL.md](../../../docs/motion/SENSEL.md) for native types,SDK-versus-raw units/clocks,compact setup,serial ownership,cleanup receipts,worker/server reuse and physical/other-interface limits. [integration.json](integration.json) points to protocol sources and shared common/serial boundaries.

<!-- generated driver guide -->

## Sensel Morph: independent USB CDC and force-image decoding

`health-codec/local/sensel` provides a browser-safe decoder and an owned synchronous serial session. It uses the public Sensel register/frame layout and separately documented pressure/label compression. No Sensel SDK,decompression DLL,Python package or Node serial backend is imported or downloaded. [Coverage](../../../evidence/coverage/sensel-coverage.json) and the [integration folder](README.md) identify the checked boundary.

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

The chooser supplies selection even when no serial pin is configured. The optional `serial` compares the device's native serial register,which can differ from the operating system's USB serial identifier. Metadata returns the observed native string and original padded serial bytes. The adapter verifies magic,protocol1,Morph deviceID3,185×105 sensor dimensions,supported requested content and sane geometry/contact/scales before configuration writes. It rejects a sensor already scanning before setup; it does not stop another application's acquisition. These are protocol/selection checks,not cryptographic hardware authentication.

`detail:0` selects the checked high93×53 compressed grid with2×2 scale metadata;`detail:1` selects medium47×27 with4×4 metadata. Both describe the185×105 sensor. No low-detail/other-device/other-compression profile is claimed. Firmware versions remain in metadata; current physical/platform/firmware acceptance is still required.

| Native content bit | Data | Common access |
| --- | --- | --- |
| `0x01` | Compressed source force grid | `getForce().data.force.image` |
| `0x02` | Compressed categorical label grid | raw frame or activity |
| `0x04` | Contacts with optional geometry/deltas | force,events,raw/activity |
| `0x08` | Signed16-bit XYZ acceleration counts | accelerometer,raw/activity |

`contentMask` selects the delivered sections. `contactMask` selects ellipse1,deltas2,box4,peak8;all16 combinations are parsed. A selected common getter must have the corresponding native content enabled: force needs image or contacts,acceleration needs bit8,events need contacts. Label-only acquisition is available through activity. There is no `getPressure()` offering: a force image is not a calibrated pressure map in kPa.

## Expected output and native fidelity

`SenselReading` distinguishes `kind:'frame'` from `kind:'profile'`. Profile reads carry metadata and do not fabricate a sensor frame or advance acquisition. Native `.api.connection().read()` returns `SenselSampleReading` with `frame`,source identity,host receipt time,index,continuity report and a native device clock. Complete frame payload bytes remain in `frame.raw`.

`forceImage` contains the source grid descriptor,`Uint16Array rawCounts`,`Float32Array values`,`forceScale` and `unit:'sdk-grams'`. Values divide native counts by the queried power-of-two force scale,matching the SDK convention. They are force samples,not mass,Newtons or force per unit area. No calibration,pressure conversion,thresholding,clipping,baseline subtraction,cell summation or interpolation is applied. The returned grid is the actual compressed source grid,not the SDK's interpolated185×105 image. This avoids a larger computed image and preserves original spatial samples.

Labels retain their independent `Uint8Array`,source-grid geometry and background255. Other label IDs are preserved without interpolation or a finger/person identity assertion. No raster-derived centroids or ellipses replace firmware contact fields.

Contacts contain every raw integer field and the SDK's fixed-point projections. Centers,axes,deltas and boxes use the queried dimensional scale;force fields use force scale;orientation uses angle scale. Signed angles/deltas remain signed. Contact IDs are recycled native contact identifiers,not stable fingers. Unknown state values remain numeric alongside `stateName:'unknown'`. The public SDK header and user guide disagree on area units,so the scaled value has `areaUnit:'native-unspecified'`. Peak coordinates have another documented discrepancy: the SDK divides by dimensional scale,while empirical firmware captures interpret raw peak X/Y differently. Both raw peak integers and `peak.sdkX/sdkY` are retained with unspecified coordinate units;no rendering convention is imposed.

Acceleration remains an `Int16Array` with `unit:'native-count'`. The SDK exposes signed counts,while other documentation describes g or an empirical counts/g factor. This implementation does not guess a physical conversion from those conflicting descriptions.

Timestamp is the exact unsigned32 native field. Its clock uses `unit:'native-tick'`;the queried time-shift byte does not establish a UTC epoch or sampling frequency. No time unwrapping or elapsed-seconds conversion occurs. Host `receivedTimeMs` remains separate. Rolling counters retain all8bits;first-frame delta is unknown. Subsequent modulo256 deltas and a skipped-frame lower bound are explicit;duplicate delta0 is ambiguous. Counter resets,reordering and multiple wraps cannot be distinguished from these fields alone,so continuity is never guaranteed.

Common getters share one exclusive demand cursor. Separate getter calls consume subsequent frames. Use activity/raw once and fan out locally to process all sensor families from one frame. `getEvents()` projects native contact states at the original frame clock and retains native readings alongside them. Profile reads consume no frames. Native `.api.connection()` provides `metadata()`,`read()`,`readRegister(address,size)`,`stats()`,`close()` and `closed/ready`. Read-only register operations serialize with acquisition;size0 selects variable read. Direct scan-read register access is reserved for `read()` so it cannot bypass frame accounting. Arbitrary register writes,LED animations,calibration/threshold/firmware changes and asynchronous/buffered scan modes are not exposed here.

## Framing,ownership and cleanup

The serial session uses fixed and variable request/reply framing,exact register/size/acknowledgement checks and payload checksums. Payloads are capped by the native16-bit length;transport chunks are bounded64KiB. Frame parsing checks all section lengths,count/mask limits,run lengths and trailing bytes before delivery. Compression metadata is queried and checked before scanning. A frame must fill the declared grid exactly,including the following label section. The decoder rejects mismatched/stale grid metadata instead of trying another grid and silently changing interpretation.

Setup saves and reads back buffer control,detail,content and contact mask,then enables synchronous scanning. Buffer control0 requests one native frame per demand. There is no polling loop while idle,unbounded queue or background drain. A slow consumer can miss hardware scans;the counter report preserves the limited evidence available. Source-grid typed arrays are allocated once per delivered frame;no worker or native process is created per sample.

Default command/open deadline is5s,max300s,and applies to an entire reply as well as individual transport calls. Slow byte trickles cannot keep a request alive indefinitely. Default close wait is2s,max30s. Concurrent operations fail busy. The adapter leases its supplied port and never closes another Sensel session's borrowed port. Underlying Web Serial independently owns/quarantines the actual native port.

On orderly close or idle abort,the adapter stops its own scan and restores saved settings,checking acknowledgements/readback,before closing the transport. The receipt separately reports `forced`,`portClosed`,`nativeAcquisitionStopped`,`settingsRestored`. A protocol fault,pending/hung operation,late open or cleanup deadline can leave device state unconfirmed. In that case the receipt does not claim successful stop/restoration;the host must check/recover through its operator/vendor workflow before reuse. Leases remain until native closure and outstanding calls settle where the owned port is known. Late returned ports are closed without issuing late setup commands. Code-only diagnostics exclude serial strings and sensor payloads.

The core is DOM-independent and can run in a browser module worker with an explicitly matched previously granted port,or another host-provided `SerialBytePort`. The browser chooser remains a user gesture;this adapter does not call `getPorts()[0]` or bypass permissions. Node needs a host-selected compatible serial provider or serial tunnel;this increment does not install or ship a Node USB driver/serial library. Register the same definitions in the existing acquisition-worker HTTP/socket server. Fixed host setup prevents remote callers from replacing the port,identity pin or acquisition configuration. Existing canonical health wire preserves all typed arrays and unsigned timestamp values. Native register access remains a host-side tool;remote clients receive the common server interface.

## Validation and remaining work

32 new focused checks cover all16 frame masks,all16 contact masks,high/medium RLE and labels,signed fields,raw/SDK peak views,truncation/overflow/checksum errors,configuration/identity/borrowed-port fencing,readback/restoration,abort/deadline/late-open behavior,counter wrap/ambiguity and real acquisition-worker HTTP.45 shared API regressions and strict core/Node public type consumers pass. Edge module-worker tests exercise actual Web Streams and the Web Serial adapter against a synthetic CDC device;they do not claim a physical browser USB session.

Against the independent Python decoder pinned at `486b2804ec51c7cab3da2f648e4f40588ac5f1e3`,all515 frames in its public full-content recording matched2,538,435 raw force cells,2,538,435 label cells and937 contacts. Native clocks/counters and checksums also matched. Raw peak coordinates were compared directly;the separately retained SDK-scaled view is intentionally different from that decoder's empirical peak projection. The recording,Python decoder and vendor SDK sources remain research-only and are not redistributed.

Remaining: physical/current firmware/platform/USB/driver and sustained-rate validation;other compression grids/stale-grid transition recovery;optional explicit full-sensor interpolation and calibrated physical acceleration/pressure;LED/control APIs,async/buffered acquisition,raw Bluetooth/HID and an optional Node USB serial provider. The empirical compression reference reports limited hardware validation;it is not an official vendor conformance specification. Other pressure-mat vendors remain separate integrations.

Primary references: [Sensel SDK source](https://github.com/sensel/sensel-api/tree/ad66eab0abff1e64cf334f4bf62b87750edf0dd8), [SDK packed protocol fields](https://github.com/sensel/sensel-api/blob/ad66eab0abff1e64cf334f4bf62b87750edf0dd8/sensel-lib/src/sensel_protocol.h), [official API guide](https://guide.sensel.com/api/), [independent protocol/decoder/captures](https://github.com/CreativeInquiry/Sensel-Morph-Liberation/tree/486b2804ec51c7cab3da2f648e4f40588ac5f1e3), [empirical protocol notes](https://github.com/CreativeInquiry/Sensel-Morph-Liberation/blob/486b2804ec51c7cab3da2f648e4f40588ac5f1e3/docs/communications_protocol.md). Both source projects publish MIT licenses;this is an original implementation with provenance retained in [reference audit](../../../evidence/audits/reference-audit.json).

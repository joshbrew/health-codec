# Gazepoint Open Gaze API

<!-- generated overview -->

[Driver directory](../README.md#gaze-and-motion) · [API reference and types](#api-reference-and-types) · [Guide](../../../docs/motion/GAZEPOINT.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Receive gaze points and selected biometric measurements.** Enable the Open Gaze service and select the fields it should send over the network.

<details>
<summary>Supported formats and testing limits</summary>

Open Gaze XML/TCP with selected gaze and biometrics

Synthetic command/ACK, timing and worker/HTTP proof. Licensed runtime, tracker identity and physical acceptance pending.

</details>

## Quick start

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

### Choose a reading · Network feed · `gazepointDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/GAZEPOINT.md).

| Pass in | Where it comes from |
| --- | --- |
| `metrics` | An array of the measurements you want to enable. `readonly GazepointMetric[]`. |
| `input` | The data or connection your app gives the driver. Include `source`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ metrics, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { gazepointDevice } from 'health-codec/local/gazepoint';

export async function runSensor({ metrics, input, metric, request }) {
  const sensor = gazepointDevice(metrics, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ metrics, input, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select the enabled Open Gaze record fields. Keep gaze validity and pupil values separate from heart rate, EDA and events.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `get`, `set`, `stats`, `close` |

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

[API reference and types for `gazepointDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[Route manifest](integration.json) · [Full API/transport guide](../../../docs/motion/GAZEPOINT.md)

- `types.ts`: exact source record/control/calibration I/O types and lifecycle contracts.
- `codec.ts`: bounded UTF-8/CRLF XML boundary and checked native commands/replies.
- `client.ts`: owned demand-driven TCP reader/control writer; interleaved records remain bounded and ordered.
- `events.ts`: existing canonical HealthEventBatch projection,complete native fields under raw.
- `device.ts`: selected common gaze,pupil,heart-rate,skin-resistance/event getters and explicit extra fields with host-pinned setup.

Public import: `health-codec/local/gazepoint`. TCP/browser access uses the existing optional Node port/server worker or an explicit host-owned byte port; no vendor runtime is downloaded. Audited through2021-02-09:66 REC fields/43 GET/36 SET controls,typed UPDATE events and optional active-tracker pin. The existing2013 subset remains usable without enabling newer fields. Physical Control/firmware and later extensions remain separate gates.

[Trusted biometrics server registration](../../../../health-codec-node/examples/gazepoint-biometrics-devices.mjs) reuses the existing optional worker/HTTP host;no vendor software is bundled.

<!-- generated driver guide -->

## Gazepoint Open Gaze API

`health-codec/local/gazepoint` independently implements the manufacturer’s Open Gaze API through revision 2021-02-09 (2.7): all 43 GET IDs, 36 writable IDs, 66 native REC fields, three calibration record kinds and active-tracker UPDATE notices. The module imports no vendor library, Node API or optional backend. Vendor Control software, a licensed/compatible tracker and an authorized source binding remain host requirements. Physical device/firmware acceptance is pending.

The original [2013 manufacturer manual](https://www.gazept.com/dl/Gazepoint_API_v2.0.pdf) remains audited, and the manufacturer-authored [2021 manual on Clemson’s mirror](http://andrewd.ces.clemson.edu/courses/cpsc881/manuals/Gazepoint/Gazepoint%20API.pdf) has now been retrieved and audited in full: 28 PDF pages / 27 numbered pages, SHA256 `75694731bcf1a5b13c4f0f9058d1ae298a57a303a2ba73ce3c8e405bac3f6b1f`. The public mirror was retrieved over HTTP because its HTTPS certificate was expired; this source hash records the reviewed copy, not authenticated vendor provenance. The original 2013 file hash remains in [machine coverage](../../../evidence/coverage/gazepoint-coverage.json). No PDF/vendor runtime is redistributed. API_ID alone is not capability negotiation; native unsupported commands still NACK without automatic fallback.

## A familiar handle

```js
import { createHealthApi } from 'health-codec/api';
import { gazepointDevice } from 'health-codec/local/gazepoint';
import { openTcpPort } from 'health-codec-node/ports';

const eyes = createHealthApi({
  eyes: gazepointDevice(['gaze', 'pupil', 'events'], {
    source: { targetUserId, connectionId, deviceId, transport: 'tcp' },
    openPort: (signal) =>
      openTcpPort({
        host: '127.0.0.1',
        port: 4242,
        signal,
        readTimeoutMs: null,
      }),
  }),
}).device('eyes');
await eyes.start({});

try {
  const reading = await eyes.getGaze();
  if (reading.status === 'ok') {
    consume(reading.data.gaze, reading.raw); // Original normalized values and native flags.
  }
} finally {
  await eyes.disconnect();
}
```

Select only the common families you need: gaze, pupil, heartRate, eda and events. Literal selections retain their specific getter/result hints; unavailable operations return the common `unsupported` result at runtime. `gaze` enables fixation/left/right/best POG; `pupil` enables both image-pupil and 3D-eye families; `events` enables USER tags and receives calibration events. All selections enable CNT, TIME, TIME_TICK, then ENABLE_SEND_DATA. Startup waits for each matching, validated ACK and checks requested state echoes. It does not run calibration, change screen geometry, enable cursor records or open vendor windows. Host-pinned setup is empty and cannot retarget a user/port.

Each getter consumes the next relevant message, with bounded unrelated-message skips. Calling getGaze then getPupil does not promise simultaneous samples. For a correlated native record, consume once through `eyes.api.connection().read()` and inspect that same REC’s data. `stream('gaze')` shares the one-reader lease. Native controls require the common consumer to be stopped/returned first. Additional native field selections use the host-owned `fields` option; existing gaze/pupil selections do not silently enable newer fields or change filters.

The application uses the existing `{data, raw}` envelope. `data.gaze`/`data.pupil` contain native keyed subsets; `raw` is the complete `GazepointBatch`, including native REC/CAL/UPDATE/ACK, all attribute strings and exact UTF-8 bytes with CRLF. No alternate internal format, compatibility alias or JSON storage format is introduced. Use `health-codec/rpc/wire` for transport/persistence, preserving bigint and bytes.

## Native fields and units

Every native scalar is optional because server field selection/availability varies. Absent fields stay absent; zero and validity 0 are retained. Numeric data must be finite; flags must be 0/1. Offscreen coordinates and values reported invalid are retained without clamping, filtering or clinical interpretation. Unknown attributes remain in `message.attributes`, as XML-decoded strings, and exact spelling/escaping remains in `message.raw`.

| Fields                                               | Meaning retained                                                                                                                     |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| CNT                                                  | Native record counter; no undocumented wrap/reset or gap-free inference                                                              |
| TIME                                                 | Seconds since initialization/calibration; can reset; camera image transmission timing, not UTC                                       |
| TIME_TICK                                            | Exact signed 64 CPU ticks as bigint; not Unix time or browser monotonic time                                                         |
| FPOGX, FPOGY, FPOGV                                  | Fixation-filtered screen fractions and validity; top-left(0,0), bottom-right(1,1)                                                    |
| FPOGS, FPOGD, FPOGID                                 | Native fixation start seconds, duration seconds and ID                                                                               |
| LPOGX, LPOGY, LPOGV; RPOGX, RPOGY, RPOGV             | Each eye’s screen fraction and independent validity                                                                                  |
| BPOGX, BPOGY, BPOGV                                  | Vendor-best POG: binocular average when both valid, otherwise a valid eye; no client recomputation                                   |
| LPCX, LPCY, LPD, LPS, LPV; RPCX, RPCY, RPD, RPS, RPV | Pupil centers in camera-image fractions, diameters in pixels, unitless depth scale and validity; scale 1 at calibration depth        |
| LEYEX, LEYEY, LEYEZ; REYEX, REYEY, REYEZ             | Computed eye XYZ meters relative to camera focal point                                                                               |
| LPUPILD, LPUPILV; RPUPILD, RPUPILV                   | Computed pupil diameter meters and validity; distinct from pixel diameters                                                           |
| CX, CY, CS                                           | Cursor screen fractions and integer state; 2021 CS:0 idle,1 left down,2 right down,3 left up,4 right up; integer extensions retained |
| USER                                                 | XML-decoded custom string/marker; not participant authentication or permission metadata                                              |

Host receipt time is carried separately as `receivedTimeMs`; this adapter does not assert that the host timestamp is a synchronized acquisition time. Message indices count this connection’s received messages, including ACKs. TIME_TICK_FREQUENCY stays bigint; applications must explicitly determine synchronization/clock epochs. No preceding gaze timestamp is attached to calibration or tracker-switch events. The 2021 calibration-summary table specifies AVE_ERROR in pixels; the 2013 table omits that unit. Native values are retained without automatic conversion.

## Complete audited native controls

```js
const native = eyes.api.connection();
const product = await native.get('PRODUCT_ID'); // {data:{VALUE:string},raw:exact ACK}
const frequency = await native.get('TIME_TICK_FREQUENCY'); // FREQ:bigint
await native.set('USER_DATA', { VALUE: 'trial-17' });
await native.set('ENABLE_SEND_CURSOR', { STATE: 1 }); // Observe cursor records, not cursor control.
// Explicit user-approved calibration workflow, when appropriate for this application:
await native.set('CALIBRATE_SHOW', { STATE: 1 });
await native.set('CALIBRATE_START', { STATE: 1 });
// Consume native.read()/getEvents to progress the demanded CAL/REC stream.
```

`get(id)` and `set(id, parameters)` are fully keyed by their specific native input/output types. Invalid parameters are rejected before writing or taking a command lease. Replies carry their exact ACK on `raw`; newer attributes remain there. Without an identity pin, the low-level `connectGazepoint(options)` only opens the selected port and sends no commands. An explicit `expectedTrackerId` adds the read-only TRACKER_ID handshake described below. This is the route for applications that own field selection/calibration completely.

| IDs                                                                                                                                                                                                                                | GET output                                                           | SET parameters                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------- |
| ENABLE_SEND_DATA and ENABLE_SEND_COUNTER, TIME, TIME_TICK, POG_FIX, POG_LEFT, POG_RIGHT, POG_BEST, PUPIL_LEFT, PUPIL_RIGHT, EYE_LEFT, EYE_RIGHT, CURSOR, USER_DATA plus POG_AAC, BLINK, PUPILMM, DIAL, GSR, HR, HR_PULSE, TTL, PIX | STATE0/1                                                             | `{STATE:0\|1}`                                                       |
| CALIBRATE_START, CALIBRATE_SHOW, TRACKER_DISPLAY                                                                                                                                                                                   | STATE or VALUE0/1                                                    | `{STATE:0\|1}`                                                       |
| CALIBRATE_TIMEOUT                                                                                                                                                                                                                  | VALUE seconds                                                        | `{VALUE:positiveSeconds}`                                            |
| CALIBRATE_DELAY                                                                                                                                                                                                                    | VALUE animation seconds                                              | `{VALUE:nonnegativeSeconds}`                                         |
| CALIBRATE_RESULT_SUMMARY                                                                                                                                                                                                           | AVE_ERROR, VALID_POINTS;2021 table specifies pixels                  | Read-only                                                            |
| CALIBRATE_CLEAR, CALIBRATE_RESET                                                                                                                                                                                                   | PTS                                                                  | `{}`; explicit mutation only                                         |
| CALIBRATE_ADDPOINT                                                                                                                                                                                                                 | PTS, ordered `{index, X, Y}` points, exact indexed attributes on raw | `{X, Y}` screen fractions                                            |
| USER_DATA                                                                                                                                                                                                                          | VALUE string, optional DUR flag                                      | `{VALUE:string,DUR?:0\|1}`                                           |
| TIME_TICK_FREQUENCY                                                                                                                                                                                                                | FREQ signed 64 positive bigint                                       | Read-only                                                            |
| SCREEN_SIZE                                                                                                                                                                                                                        | X, Y, WIDTH, HEIGHT pixels                                           | Same geometry; positive dimensions, negative monitor origins allowed |
| CAMERA_SIZE                                                                                                                                                                                                                        | WIDTH, HEIGHT pixels                                                 | Read-only                                                            |
| PRODUCT_ID, SERIAL_ID, COMPANY_ID, API_ID                                                                                                                                                                                          | VALUE string (PRODUCT_ID also preserves optional BUS/RATE strings)   | Read-only                                                            |

New native controls include `TRACKER_ID` (SET `{ACTIVE_ID}`; GET `{ACTIVE_ID,MAX_ID,SEARCH}`), `MARKER_PIX` (`{VALUE:positiveMillimeters,STATE:0|1}`) and `AAC_FILTER` (`{VALUE:nonnegativeIntegerWindowLength}`). `USER_DATA` accepts optional `DUR:0|1` (continuous/default or single-record update). `TRACKER_DISPLAY` accepts optional `TRAY:0|1`; optional DUR/TRAY fields are retained if returned, and ACKs need not echo them. A returned ACK is not independent physical verification of an omitted field. SEARCH and MAX_ID are read-only in their parameter tables; the contradictory switching prose does not create a writable SEARCH API. TTL is documented as input/output hardware, but this manual specifies only REC channel reporting: no TTL output command is invented.

The source’s older CALIBRATE_START/SHOW parameter tables say STATE but several examples use VALUE. Outgoing commands use STATE; replies accept either spelling, retain it, and reject contradictory values. Other malformed source examples (missing XML quotes, inconsistent right-eye labels) are not silently repaired. The strict decoder follows the parameter definitions and requires well-formed restricted XML. Real firmware acceptance remains necessary.

## Calibration and the canonical event model

Native CALIB_START_PT/CALIB_RESULT_PT expose PT, CALX, CALY. CALIB_RESULT exposes ordered indexed points with CALX, CALY, LX, LY, LV, RX, RY, RV and each eye’s validity. Sparse indices are preserved; a partially supplied indexed result is rejected. Unknown CAL IDs remain typed extension events with all native attributes. The configured decoder bounds indexed calibration data to 256 points.

`getEvents()` uses the existing `HealthEvent` rows in `data.events`; complete native fields remain on `raw.message`. Codes are scoped to `gazepoint:open-gaze:calibration` or `gazepoint:open-gaze:user`. Calibration and UPDATE lack native timestamps, so their clocks use explicit received-message-order sample index without sample rate. A USER REC uses its own exact CPU ticks, then its own relative TIME if available, otherwise received-message order. `gazepointEvents(batch)` exposes the same `HealthEventBatch` shape for low-level users with `raw:[batch]` and `done:false`. Live socket close is not checked source EOF. Native blink snapshots remain available on raw records; repeated BKID values do not become repeated inferred blink events. No client blink detector, attention, saccade or medical interpretation is added. UPDATE becomes an existing HealthEvent row with code system `gazepoint:open-gaze:tracker`, code `active-tracker-update`, native ACTIVE_ID channel and received-message-order clock.

## Biometrics and newer native records

`gazepointDevice(['heartRate','eda','pupil','events'], options)` gives the same setup/getter/stream/disconnect workflow. Heart rate enables HR; eda enables GSR. Optional extra field selection is explicit and snapshotted:

```js
const body = createHealthApi({
  body: gazepointDevice(['heartRate', 'eda', 'pupil', 'events'], {
    source,
    openPort,
    fields: [
      'PUPILMM',
      'HR_PULSE',
      'DIAL',
      'TTL',
      'BLINK',
      'PIX',
      'POG_AAC',
    ],
    // expectedTrackerId: 1, // host-authorized server tracker index, when needed
  }),
}).device('body');
await body.start({});
const heart = await body.getHeartRate(); // {HR?, HRV?, HRP?}; raw full REC
const skin = await body.getEda(); // {GSR?, GSRV?}; native resistance, ohms
const pupil = await body.getPupil(); // pixels, older meters and newer mm remain distinct
// To consume one correlated complete REC, use body.api.connection().read()
// while no common getter/stream is active.
```

| Native fields          | Type, meaning and limits retained                                                                                                                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| APOGX/APOGY/APOGV      | Native AAC-filtered fixation screen fractions/validity; separate from best/fixation POG. Request POG_AAC explicitly; filter settings are untouched.                                                                                       |
| BKID/BKDUR/BKPMIN      | Integer last-blink ID, preceding blink seconds and integer trailing 60-second count. Repeated last-blink IDs are snapshots, not newly detected events.                                                                                    |
| LPMM/LPMMV; RPMM/RPMMV | Pupil diameters in millimeters and independent flags. Older LPUPILD/RPUPILD remain native meter fields; LPD/RPD remain pixels. The vendor recommends mm fields; no alias/conversion replaces native fields.                               |
| DIAL/DIALV             | Self-report fraction 0..1 and native validity; no engagement score is inferred. The manual’s overview says percent, while its field definition/example use fractions; preserve fractions.                                                 |
| GSR/GSRV               | Integer skin **resistance in ohms**, with native validity. No inversion to conductance/microsiemens. A disconnected block may still report internal resistance; the native flag is not an independent electrode-contact test.             |
| HR/HRV                 | Integer beats/minute and 0/1 validity. **HRV is validity, not heart-rate variability**; no getHrv is offered.                                                                                                                             |
| HRP                    | Integer, unitless native cardiac pulse waveform. No electrical voltage, calibrated ECG/PPG source, sampling rate, interbeat intervals or variability are inferred. Available under the heartRate subset only when supplied by the server. |
| TTL0/TTL1/TTLV         | Integer analog count 0..1023, digital integer 0..1 and cable-validity flag. Native integers outside documented nominal ranges remain inspectable; no output write or inferred edge event.                                                 |
| PIXX/PIXY/PIXS/PIXV    | Marker camera fractions, native mm/pixel scale and validity. Applying scale or enabling/configuring physical marker tracking is explicit host work.                                                                                       |

All 66 native fields remain optional, finite/safe-integer checked by type, with exact native flags. No physiological-range clamping suppresses invalid data. This preserves a native zero separately from an absent field. All fields remain available in each complete raw REC even when the selected common getter returns a smaller typed subset. Dial, blink, TTL and marker records do not acquire fabricated common getters. Neither the data model nor the coordinator adds another internal JSON format. Every byte/message is carried through the existing canonical wire.

The [trusted biometrics registration](../../../../health-codec-node/examples/gazepoint-biometrics-devices.mjs) exposes these selections through the existing worker/server. HEALTH_CODEC_GAZEPOINT_OWNER/DEVICE and optional HOST/PORT select the authorized host resource. Optional HEALTH_CODEC_GAZEPOINT_TRACKER_ID enables a read-only native active-tracker check. No vendor Control software, driver, native SDK or optional backend is installed by importing or registering this route.

## Active-tracker notices and source binding

`expectedTrackerId` is a host-pinned positive integer. When present, connect performs GET TRACKER_ID, requires the requested ACTIVE_ID and SEARCH=NONE, and refuses automatic switching modes. It never writes a tracker selection, calibration or search setting. Mismatching UPDATE notices or later TRACKER_ID ACKs close the connection before they can be delivered under the pinned source. A native SET that would select a different tracker is rejected before writing. Without a pin, UPDATE records remain typed native notifications and canonical received-order events; a server connection/source label is not an authenticated physical serial or participant identity. Authorization remains host policy.

UPDATE parses ACTIVE_ID/MAX_ID and current screen X/Y/WIDTH/HEIGHT. Native numeric contradictions, absent fields and nonpositive dimensions reject. The manual’s section 6 example ends with a bare `>`, contrary to the restricted self-closing XML contract; it is recorded as a source discrepancy and is **not silently repaired**. This implementation accepts well-formed `<UPDATE .../>\r\n`; actual vendor wire framing remains a physical/Control-version acceptance gate. A pin observes only consumed native messages: it is not an always-on watcher, proof against a hostile server, global tracker lock, or assurance that an omitted switch notice could be detected.

## Transport, threading and limits

The restricted self-closing XML codec is browser/worker-compatible. Browsers have no standard arbitrary TCP API; use a host-owned byte transport or the existing optional Node worker/server. The default vendor endpoint is 127.0.0.1:4242; this package does not discover or authenticate that vendor service. The built-in Node port requires an IP literal and does not add TLS to this vendor TCP protocol. Bind the service to a trusted machine/network and expose only authorized source handles through the existing server policy. Product/serial queries and USER tags do not establish a patient identity.

| Budget                                            | Default / permitted range |
| ------------------------------------------------- | ------------------------- |
| One framed message, including CRLF                | 64 KiB /32 bytes–1 MiB    |
| One owned host chunk/remainder                    | 64 KiB /32 bytes–1 MiB    |
| REC/CAL/UPDATE queued while awaiting matching ACK | 64 messages /1–4096       |
| Queued native raw bytes                           | 1 MiB /32 bytes–16 MiB    |
| Whole command/read/open deadline                  | 15 s /1 ms–5 min          |
| Close deadline                                    | 2 s /1 ms–30 s            |

One socket owner, one active operation, one fixed message assembly and one bounded chunk remainder. No idle timer/background drain is installed. Interleaved REC/CAL/UPDATE are queued in exact wire order while waiting for the expected ACK, then delivered before subsequent socket data. Queue limits count raw bytes and messages; unknown attributes additionally have a 4096-per-message bound. Parsed-object overhead is finite but exceeds raw byte counts. The application must consume frequently enough for vendor/socket buffering; no lossless/latency claim is made.

Malformed framing, unexpected ACK IDs, NACK, invalid ACK payloads, timeout, abort and queue overflow fail closed. Fault reply bytes are available on local `GazepointError.reply`; the common server still returns sanitized error codes. Deadlines cover the whole operation, not each fragment. Hot fragmented reads periodically yield. Close is bounded/idempotent; native I/O must settle before a clean port lease is released. Unsettled/forced closes quarantine that port object. Late opens are closed without taking another owner’s active port.

Disconnect sends no global stop/calibration/window commands and makes no claim that the tracker stopped. The close report includes discarded queued/partial bytes/messages and `nativeAcquisitionStopped:false`. Consume or persist needed native data before closing.

## Existing worker and browser server

The trusted registration example is [`gazepoint-devices.mjs`](../../../../health-codec-node/examples/gazepoint-devices.mjs). Set HEALTH_CODEC_GAZEPOINT_OWNER and HEALTH_CODEC_GAZEPOINT_DEVICE; optionally set the explicit HOST/PORT. It selects only built-in TCP and the dependency-free decoder. Pass its module URL to the existing `startHealthDemoWorker` with `deviceIds:['eyes']`, an authorized owner and exact allowed origins; no vendor SDK, serial backend, WebSocket library or Python is installed. Browser clients use `connectHealthServer(url,{token})`, then `start('eyes')` and the same getters. [Server lifecycle and policy](../../../docs/api/SERVER.md).

## Validation and remaining work

44 focused checks pass: 28 existing native lifecycle/protocol checks, 14 new 2021 field/control/pinning/snapshot checks and 2 actual synthetic TCP/worker/HTTP proofs. Strict core and Node consumers pass. Checks cover all 66 native fields and 43 GET/36 SET shapes, every byte split of an independent Python XML fixture, UTF-8/entities,64-bit edges, malformed XML, raw/quality retention, calibration projections, ACK interleaving/refusal, memory budgets, leases, abort/deadline/late-open/close behavior and strict public consumer types. Actual synthetic TCP→module-worker→authenticated HTTP tests exercise control setup, interleaved gaze, paired units, canonical events and exact bigint/raw wire transport. Fresh offline archives pass 145 public imports and 12 HTTP hosts, including both Gazepoint routes and native tracker-pin fencing, with zero optional backends. All six archives are free of vendor binaries/runtimes/caches; credential and 80 icon hash checks pass.

These are synthetic/protocol checks. Physical tracker/firmware, vendor Control versions, global versus per-client setting behavior, real calibration quality, counter wrap/reset, persistent logging/sustained throughput, platform acceptance and actual newer biometric/control/UPDATE framing acceptance remain unvalidated. Vendor binaries/manual PDFs are not included in the package.

The development-only `tests/fixtures/gazepoint-2021-reference.py` uses Python’s standard XML serializer to generate independent synthetic vectors for all 66 native fields and an UPDATE record. No manufacturer code, proprietary recording or participant data is used. Package-installed checks repeat both the original and biometric HTTP routes with no optional backends installed; no full 500+suite rerun is required for this increment.

Reproduce the PDF table audit with `python scripts/audit-gazepoint-reference.py <exact-manual.pdf> <report.json>` using separately available pypdf. It requires the pinned source hash and extracts every REC field/type and all 43 command IDs;compare its output with the public `gazepointRecordFields` and `gazepointCommandIds`. The data/type sets match exactly. The audited PDF and rendered table images remain temporary research material.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Network feed · Core · gazepointDevice

`health-codec/local/gazepoint` · [Type declarations](../../../dist/local/gazepoint.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `gazepointDevice(metrics, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `get`, `set`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  metrics: Parameters<typeof gazepointDevice>[0];
  input: Parameters<typeof gazepointDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ metrics, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof gazepointDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

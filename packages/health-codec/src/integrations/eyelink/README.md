# SR Research EyeLink snapshots and optional owned link

<!-- generated overview -->

[Driver directory](../README.md#gaze-and-motion) · [Guide](../../../docs/motion/EYELINK.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Typed PyLink snapshots and optional isolated SDK link**

Selected synthetic acquisition, recording, controls and worker proof. Licensed SDK, physical tracker and platform acceptance pending.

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

**Choose a route** · App-supplied data · Host session. Expand the other options below for their setup and examples.

### App-supplied data · `eyeLinkSourceDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/motion/EYELINK.md) for the accepted values.

`options` uses `EyeLinkSourceOptions { source, address }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { eyeLinkSourceDevice } from 'health-codec/local/eyelink';

const sensor = eyeLinkSourceDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getGaze();

  if (result.status === 'ok') {
    console.log(result.data.gaze);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `eyeLinkSourceDevice` |
| --- | --- |
| Read once | `getGaze()`, `getPupil()`, `getEvents()`, `getProfile()` |
| Stream names | `gaze`, `pupil`, `events`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `gaze`, `events` | `records`, `clock` |
| `pupil` | `unit`, `records`, `clock` |
| `profile` | `address`, `sdkVersion`, `trackerVersion`, `pupilUnit` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('gaze', (data) => {
  console.log(data?.records, data?.clock);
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
  for await (const reading of device.stream('gaze')) {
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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>eyeLinkDevice · Host session · health-codec-node/eyelink</summary>

### Host session · `eyeLinkDevice`

#### Setup

**Node host** · `health-codec-node` requires the configured EyeLink host and Python with pylink.

Supply `options` when creating the driver. See the [driver guide](../../../docs/motion/EYELINK.md) for the accepted values.

`options` uses `{ source, pythonExecutable, address, recording }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { eyeLinkDevice } from 'health-codec-node/eyelink';

const sensor = eyeLinkDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getGaze();

  if (result.status === 'ok') {
    console.log(result.data.gaze);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `eyeLinkDevice` |
| --- | --- |
| Read once | `getGaze()`, `getPupil()`, `getEvents()`, `getProfile()` |
| Stream names | `gaze`, `pupil`, `events`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `status`, `configure`, `message`, `startRecording`, `stopRecording`, `calibrate`, `driftCorrect`, `openDataFile`, `closeDataFile`, `transferDataFile`, `read`, `stats`, `close`, `metadata` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `gaze`, `events` | `records`, `clock` |
| `pupil` | `unit`, `records`, `clock` |
| `profile` | `address`, `sdkVersion`, `trackerVersion`, `pupilUnit` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('gaze', (data) => {
  console.log(data?.records, data?.clock);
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
  for await (const reading of device.stream('gaze')) {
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

</details>

<!-- end overview -->

Integration ID: `eyelink`. [Guide](../../../docs/motion/EYELINK.md). [Route inventory](integration.json).

[Schema](schema.ts) owns the getter-result shapes and their inferred types;
[codec](codec.ts) admits bounded exact records; [common adapter](device.ts) provides
gaze/pupil/events/profile over one ordered connection. Pure core imports load no SDK.
[Optional client](../../../../health-codec-node/src/integrations/eyelink/client.mjs)
and [isolated helper](../../../../health-codec-node/src/integrations/eyelink/bridge.py)
provide host-granted primary link recording,ordered demand reads and bounded cleanup
through the existing canonical wire process. Only this explicit helper loads the
host-installed licensed PyLink backend. Selected baseline3/3 audited:finite [control types](controls.ts),host grants,manual recording,optional custom-display calibration/drift and owned EDF workflows.50focused checks and offline two-tarball proof;no vendor SDK execution. Separate raw-CR direct contract and actual renderer/platform/hardware acceptance remain explicit. Priority5 RealSense next.

<!-- generated driver guide -->

## SR Research EyeLink

![EyeLink local data](../../../assets/integrations/eyelink.svg)

`health-codec/local/eyelink` is a browser-safe, dependency-free typed adapter for
**host-supplied PyLink getter-result snapshots**. Selected implementation: **3/3**.
`health-codec-node/eyelink` now supplies an optional isolated live acquisition
helper with explicit configuration,calibration and EDF workflows. The
[audit](../../../evidence/audits/eyelink-audit.json) records the selected public SDK baseline and limits.
No SR Research SDK, binary, Python environment or vendor source is bundled,
installed, downloaded or imported by this entry point.

```js
import { createHealthApi } from 'health-codec/api';
import { eyeLinkSourceDevice } from 'health-codec/local/eyelink';

// A host may still supply its own EyeLinkConnection.
// It owns SDK setup, ordered pulls, metadata, cancellation and native cleanup.
const eyes = createHealthApi({
  eyes: eyeLinkSourceDevice({
    source,
    address: '100.1.1.1',
    connect: openOwnedEyeLink,
  }),
}).device('eyes');
await eyes.start({});
const gaze = await eyes.getGaze(); // same handle also offers getPupil/getEvents/getProfile
await eyes.disconnect();
```

`openOwnedEyeLink(signal)` returns an `EyeLinkConnection` with `source`, `closed`,
optional `ready`, `metadata()`, `read()` and `close()`. Extra host methods keep their
precise type at `eyes.api.connection()`. The host must honor the abort signal and
bound outstanding SDK work. This adapter cannot forcibly terminate arbitrary
injected native code. The optional native implementation below supplies a connection
and an explicit owned recording workflow. No calibration renderer is implied.

## Optional native acquisition

```js
import { createHealthApi } from 'health-codec/api';
import { eyeLinkDevice } from 'health-codec-node/eyelink';

const eyes = createHealthApi({
  eyes: eyeLinkDevice({
    pythonExecutable: '/absolute/path/to/python', // Windows absolute paths also supported
    address: '100.1.1.1',
    recording: 'owned-link',
    source: {
      targetUserId: 'participant',
      connectionId: 'session-1',
      deviceId: 'selected-tracker',
      transport: 'native',
    },
  }),
}).device('eyes');
await eyes.start({});
const result = await eyes.getGaze();
await eyes.disconnect();
```

The trusted host separately installs `sr-research-pylink==2.2.596.0`, matching native
EyeLink runtime/driver and an appropriate Python/platform wheel under its vendor
access terms. `python -m pip install sr-research-pylink==2.2.596.0` is a host setup
step; health-codec never runs it. Only the explicit `start()`/`createEyeLink()` call
launches Python. Browser consumers import only the pure core entry and reach a
trusted host through the existing common worker/HTTP/socket service.

The helper uses public `EyeLinkListener().open(address, 1)`: the nonzero busy test
refuses another primary owner. It avoids the `EyeLink(...)` convenience constructor,
which sends default parser/filter configuration. Only exact IPv4 primary connections
reporting normal connection state and idle tracker mode are admitted. No automatic
discovery, fallback, dummy/simulator connection, broadcast/slave mode or reconnect.
The profile address is the host-selected endpoint, not an independently reported
serial-number or participant identity proof.

`recording:'owned-link'` is a required host grant, pinned at registration. Startup
calls `startRecording(0,0,1,1)` for link samples/events without EDF recording. It
does not modify link filters, pixel geometry, pupil selection, calibration or parser
thresholds. The tracker must already have suitable link-data configuration and
calibration. Absent/unselected fields stay native missing values; unavailable
data is not silently synthesized. Message delivery still depends on tracker filters.
The explicit controls below also support idle manual setup. Attaching to an existing recording
or another application's session is outside this primary-owned route.

The main helper thread owns every SDK call. A single daemon reads private requests;
its one-slot mailbox also handles fault-path shutdown, so readers never compete for
the pipe. Data is pulled only on demand via `getNextData()` then `getFloatData()`;
`getNewestSample()` is never used. SDK link buffering continues while idle; there is
no additional helper or JS acquisition ring. The core schema is sent once over the
private pipe to drive zero-argument getter snapshots; no independent Python format
or arbitrary native-command dispatcher is added.

The native route returns sample/eyeEvent/message/button/input/lost records, including
all selected sample/head/ellipse getter values. The core's distinct `raw` optical
shape remains available to injected sources; `getFloatData()` does not supply it,
and this helper does not imply raw-optics access. Unknown parser/block codes reject
with `unsupported` and the original numeric code instead of being discarded.
SDK63 loss markers are delivered in the original batch and counted in
`api.connection().stats().lostMarkers`; this is a marker count, not a lost-sample
estimate or proof of uninterrupted acquisition.

| Native option | Default / hard limits |
| --- | --- |
| `batchRecords` | 16 / 1–32 per demanded pull |
| `maxQueuedRecords` | 4096 / 1–16384; rejects when `getDataCount(1,1)` exceeds it |
| `leaseMs` | 30000 / 1000–60000; idle request lease, no keepalive |
| `timeoutMs` | 10000 / 1–120000 per startup/request |
| `closeTimeoutMs` | 2000 / 1–30000 cleanup grace before helper termination |
| `bridgePath` | Optional absolute trusted host override for testing; never remote setup |

The queue threshold does not cap SDK memory or detect all earlier tracker/network
loss. The canonical health-wire pipe is capped at4MiB,4096 object nodes/depth32;
native time integers are bounded to signed64. Input/getter snapshots retain the
core's field/coordinate/message bounds. Python stdout, CRT descriptor1 and Windows
STD_OUTPUT_HANDLE are redirected before SDK import; the original private pipe is
reserved for health-wire, preventing SDK banners from becoming sensor messages.

On normal close, partial recording startup failure, idle lease or SDK error, the
helper attempts one owned recording stop and connection close. A failed busy open
never issues stop/close against another owner. Cleanup returns `recordingStopped`,
`recordingWasStarted` (successful start return), `connectionClosed`, native
`connectionCloseStatus` (or null), `edfClosed`, `edfCloseStatus`, `graphicsClosed`,
`forced`, `processExited` and observed
failure code/native numeric status. Returned SDK errors and thrown exceptions both
settle; arbitrary exception text is not returned. `close()` is idempotent. A failed
open cannot prove native release and is reported conservatively. Deadlines/abort
can kill only the owned helper; forced termination cannot prove remote recording
has stopped. The local endpoint lease releases on actual helper exit, not just a
close promise. Other processes are guarded by the SDK busy test, not this JS lease.

`api.connection()` exposes typed controls plus `read()`, `metadata()`, `stats()`,
`lastFailure` and `close()`. The native read type excludes raw optical records. Stats count admitted
records/loss markers and bounded pipe state, not a sampling rate or total process
heap. `lastFailure` records failures observed by startup/read; inspect close receipts
and closed/process state for idle expiry without another read.

## Explicit controls,calibration and files

Choose `recording:'manual-link'` to open an idle connection without starting a
recording. `owned-link` retains automatic link-only start; both modes permit later
explicit owned `startRecording()`/`stopRecording()`. These are one implementation,
with no automatic stop/configure/restart hidden inside a read or setter.

```js
const definition = eyeLinkDevice({
  pythonExecutable,
  address: '100.1.1.1',
  source,
  recording: 'manual-link',
  controls: ['configuration', 'calibration', 'messages', 'files'],
  graphicsModulePath: '/absolute/path/to/your_display.py', // optional until calibrate()
  edf: {
    remoteName: 'TRIAL_1.EDF',
    localDirectory: '/existing/owned/results',
    maxBytes: 67108864,
  },
});
const eyes = createHealthApi({ eyes: definition }).device('eyes');
await eyes.start({});
const native = eyes.api.connection();
await native.configure({
  screenPixelCoords: [0, 0, 1919, 1079],
  linkSampleData: [
    'LEFT',
    'RIGHT',
    'GAZE',
    'HREF',
    'PUPIL',
    'AREA',
    'STATUS',
  ],
  linkEventFilter: [
    'LEFT',
    'RIGHT',
    'FIXATION',
    'SACCADE',
    'BLINK',
    'MESSAGE',
  ],
  pupilDiameter: true,
  calibrationType: 'HV9',
});
const calibration = await native.calibrate(); // inspect native result/message before continuing
await native.openDataFile();
await native.startRecording(); // file samples/events enabled only for this session's opened EDF
await native.message('TRIALID 1');
const frame = await eyes.getGaze();
await native.stopRecording();
await native.closeDataFile();
const artifact = await native.transferDataFile(); // local path,bytes,nativeBytes,SHA256
await eyes.disconnect();
```

Always disconnect in application cleanup/finally; an operation's native failure
closes the owned session. `controls` defaults to `[]`,a copied frozen host policy.
Four independent grants are `configuration`, `messages`, `calibration`, `files`.
Remote common setup cannot replace them,load Python code,choose paths or invoke a
native command dispatcher. Business HTTP/socket handlers may deliberately expose
selected typed native methods under their own authorization; they are not exposed
by the demo's generic getters.

| Method | Expected input/output and state |
| --- | --- |
| `status()` | Native mode flags,tracker milliseconds,tracker version code,recording state,last calibration result/message. `modeData` is null until sample/eye-event admission;then exactly `[eye,rate,CRmode,fileFilter,linkFilter]`. No grant needed |
| `configure(options)` | Configuration grant and idle mode. Finite typed screen bounds,link sample fields,event filter/data,pupil diameter and calibration type. Returns ordered `{command,result}` pairs plus last acknowledged pupil-unit selection |
| `message(text)` | Messages grant,printable ASCII1–255 bytes. Returns `{result}` from the actual Python `sendMessage` wrapper;no discarded native status |
| `startRecording()` | Owned idle session;returns native `{result:0}`. Uses `(0,0,1,1)` unless this session opened its EDF,then `(1,1,1,1)` |
| `stopRecording()` | Only an attempted/started owned recording;native void result becomes null. A failed explicit stop is never silently retried during cleanup |
| `calibrate()` | Calibration grant,manual idle state and explicit host display module. Opens custom graphics,runs native setup,returns unchanged last `{result,message}`,then releases hooks/display |
| `driftCorrect({x,y})` | Calibration grant and idle mode;external target already drawn by caller. Uses native `(x,y,0,0)`,so no implicit drawing or setup fallback. Returns operation result and unchanged last calibration result/message |
| `openDataFile()` | Files grant,host-pinned EDF and idle state. One file selection per connection;no per-call remote name/path. SDK may close/replace its current remote EDF;the host grant explicitly authorizes this native behavior |
| `closeDataFile()` | Only the session's owned file,in idle mode. Returns `{result:0}`. Original failed status is retained in the close receipt and never automatically retried |
| `transferDataFile()` | Only after successful owned file close,in idle mode. EDF-only option0;returns `{remoteName,localPath,bytes,nativeBytes,sha256}` with exact file size/native count agreement |

Invalid local input/grants reject before helper I/O. Native idle/ownership/unsupported
precondition rejections leave the valid session open. SDK errors,malformed responses
or partially applied commands fail closed. Commands are applied once,in fixed order;
there is no rollback or retry after partial success. Configuring a pupil selection
does not refresh the initial admitted profile; the configure result records the last
successful requested setting,not an independent readback. Common pupil readings
remain `native-arbitrary` and carry native flags/status.

The optional Python display module has this trusted host contract:

```python
def createDisplay(tracker, sdk):
    # Return your configured subclass/instance of sdk.EyeLinkCustomDisplay.
    # Supply the actual drawing,input,camera/calibration callbacks via a host renderer.
    return your_display

def closeDisplay(display):
    # Release the renderer's windows,input,threads and other owned resources.
    display.close()
```

The module is imported lazily once per helper;no renderer or GUI dependency is
bundled. It must clean up its own partially failed factory construction. After a
display is returned,the helper attempts SDK hook release and host display close
even if SDK hook setup,calibration or result retrieval fails;failed close remains
explicit and is not silently retried. `doTrackerSetup()` is an interactive setup
menu that can calibrate,validate or change tracker settings;the calibration grant
authorizes that menu,not a guaranteed successful calibration. NO_REPLY,27,-1,1 and
other native result codes/messages are preserved without a success score. Long
interactive work needs an explicit suitable operation deadline (hard120s).

EDF names use uppercase1–8-character DOS stems plus `.EDF`;the existing local
directory,filename and post-transfer `maxBytes` (default64MiB,hard1GiB) are pinned.
An SDK transfer writes only to a unique private staging directory. Successful
results must be a regular file,fit the admission limit and match the native byte
count. SHA256 is computed in64KiB blocks on the helper thread. The staged file is
published with an atomic no-replace hard link;an existing destination or publication
race cannot overwrite data. Filesystems without hard-link support fail explicitly.
Normal errors clean private staging. The SDK does not expose a documented hard disk
quota here:the size limit is checked after native completion. Forced termination
may leave private staging;host disk quotas and later host-owned cleanup are separate.
The file stays opaque **EyeLink EDF**,which is not a claim of compatibility with
the generic biomedical EDF/EDF+ parser. No file contents are pushed through a giant
RPC buffer or assigned to a patient from a filename.

## Worker / HTTP / socket use

Return `{ eyes: { device: eyeLinkDevice(hostOptions), setup: {} } }` from an existing
trusted `createDevices()` module. Use `startHealthDemoWorker({moduleUrl,ownerId,
deviceIds:['eyes'],...})` and browser `connectHealthServer(url,{token})` as with other
devices. The worker owns the helper through the shared native session registry.
The server's pinned `setup:{}` ignores remote runtime/address/recording replacements;
the host controls authorization and device/user grants. This bridge opens no network
listener and adds no separate HTTP/backend protocol. The same server socket handles
remain available when the host explicitly installs/enables its optional socket backend.

## One authoritative data format

`read()` yields null when idle or a batch with exactly:

```js
const example = {
  source: { targetUserId, connectionId, deviceId, transport: 'native' },
  clock: { unit: 'ms', epoch: null, domain: 'eyelink-tracker' },
  records: [
    {
      kind: 'message',
      sequence: 0,
      data: { getTime: 42, getType: 24, getText: 'trial 1' },
    },
  ],
};
```

`data` keys name **results of SDK getters**, not remotely callable functions.
The [schema](schema.ts) is the single runtime/type owner;
`EyeLinkRecord` is a discriminated union. Narrow `record.kind` for exact expected
fields. Records are newly snapped at admission. Unknown fields, record kinds,
accessors, sparse arrays and exotic objects reject explicitly. Extending a schema
is an intentional change, never silent truncation of a new SDK payload.

| Kind | Exact selected native payload |
| --- | --- |
| `sample` (200) | Time, type, flags, status, input/buttons, PPD, nullable left/right SampleData, head-data array, target fields, head markers/rotation/position, head-in-space, left/right/cyclopean eye-in-head, resolution and pupil ellipse fields |
| `eyeEvent` (3–9) | Blink/saccade/fixation starts/ends and fixation updates: eye, read/status flags, start/end time, start/end/average gaze/HREF/pupil, velocities and PPD, head rotation/position and head-in-space/eye-in-head start/average/end |
| `raw` | Raw sample time; both eyes' raw pupil and first/second corneal reflection, pupil/CR area and dimensions, window position and pupil-minus-CR coordinates |
| `message` (24) | Time, type, original text |
| `button` (25) | Time, type, coded data and original button/state lists, including SDK `[-1]` sentinel |
| `input` (28) | Time, type, coded input data |
| `lost` (63) | Time and type. A loss marker does not establish the number of lost records |

Each `SampleData` includes `getGaze`, `getHREF`, `getRawPupil` and `getPupilSize`.
Raw SDK spelling `getLeftrRawPupil`/`getRightrRawPupil` is preserved without an alias.
Derived/formatting getters and generic `getGazeData(...)` are omitted; canonical
per-eye gaze comes from `getLeftEye()/getRightEye().getGaze()`.
Parser/block markers (1/2/10/15–18), EDF files, image callbacks and unknown event
objects are outside this selected snapshot scope; hosts must not coerce them to
another supported kind. Raw samples are a distinct payload, not assumed to be in
the ordinary link sample queue. Enabling raw or EyeLink3 fields needs actual
tracker/configuration support; field hints do not grant access or enable them.

## Units, clocks and validity

- `getTime`/raw sample time are tracker milliseconds since activation, with no Unix
  epoch. Safe integers remain numbers; wider Python integers can be bigint.
  Host `sequence` is strictly increasing acquisition order. Event time may precede
  earlier-arriving samples, so timestamps are neither sorted nor repaired.
- Gaze is display pixels as configured by `screen_pixel_coords`. PPD is screen
  pixels per visual degree. HREF uses native angular coordinates, not degrees.
  Raw pupil/CR positions use native camera coordinates. Event velocities are native
  visual degrees/second. Head/ellipse fields retain SDK coordinate/configuration
  semantics; this adapter makes no frame or clinical conversion.
- Pupil size is arbitrary **area or diameter**, not millimetres. The host profile
  declares `area-arbitrary`, `diameter-arbitrary` or `unknown`. The common pupil
  projection deliberately labels `unit:'native-arbitrary'`; query the profile for
  selection. No setting is inferred from magnitude.
- `-32768`, zero, NaN, infinities and signed zero survive. A null eye means no eye
  object, not a zero pupil. Presence does not establish validity. Sample flags,
  status and event read bits remain native; this stage does not interpret every bit.
  No blink duration, validity/confidence score or event duration is fabricated.

## Ownership, boundedness and getters

The four source identity values and exact configured address are checked before
common readiness; every batch is checked again against its owner. Source identity
is assigned by the host, never inferred from tracker bytes. The profile has exactly
`address`, `sdkVersion`, `trackerVersion`, `pupilUnit`; version strings are reported
values, not a compatibility certification or serial-number proof.

One destructive native cursor backs gaze, pupil and events. Getters consume new
records; they are not a replay cache. Mixed batches retain all records in `raw`,
while each common projection selects its matching kinds. Nonmatching-only batches
are skipped with the common adapter's bounded skip policy. Concurrent readers
reject. For lossless mixed acquisition, use a single `api.connection().read()`
consumer (with no active common reader), or consume every delivered `raw` batch.
Do not alternate metric getters expecting each to replay all previously read data.

Bounds: 1–64 records/batch; 64 head-data values; 8 button/state list values; fixed
2D/3D vectors; 4096 UTF-16 message units. No recursive arbitrary payload, retention
queue, background drain or implicit poll exists. Common idle polling backs off
10–250ms and stops while a yielded frame is held. `api.stats()` exposes common pull
counters; `api.lastCloseResult` retains the injected close report. Host `read()`
and `metadata()` outputs must already follow this explicit getter snapshot format.

## Evidence and remaining work

The [official SDK release](https://www.sr-research.com/support/thread-13.html) and
[official standalone PyLink instructions](https://www.sr-research.com/support/thread-48.html)
identify the backend. The public SR Research `sr-research-pylink` Windows CPython3.11
wheel 2.2.596.0 was downloaded for **static AST audit only**, not installed or
executed. [Pinned facts](../../../tests/fixtures/eyelink-sdk-surface.json) record public
method names, inheritance, numeric constants, source/wheel/binary hashes and23
selected native signatures/documentation hashes. No vendor
source or binary is redistributed. Reproduce with:

```text
python scripts/audit-eyelink-sdk.py <sr_research_pylink-2.2.596.0-cp311-cp311-win_amd64.whl> <facts.json>
```

Focused tests check selected zero-argument getters against those independent facts,
record discrimination, scalar/vector limits, missing values, source ownership,
acquisition order, common raw retention, exclusive reading and close reports.
The production isolated helper is exercised with an original simulated SDK,including
Python/CRT/Win32 stdout isolation,partial startup/abort/lease/failure cleanup,unknown
codes,queue guards and authenticated worker HTTP. The vendor SDK itself was not
installed/imported/executed. The final package proof installs only core+Node tarballs
offline and runs acquisition/configuration/custom-display calibration/EDF transfer
with the original simulated SDK;no workspace links or optional backends.

The separate `rawSample` class and `enablePCRSample` toggle exist in the audited
wheel,but its public native signatures/docstrings do not establish the returned raw
stream's delivery/association contract. That toggle remains disabled;full pupil/CR
raw optics require a documented SDK contract before a direct route can be claimed.
Standard sample `getRawPupil()` centre coordinates are already retained. No raw
field is fabricated from gaze or substituted for an unavailable corneal reflection.
Physical trackers and platform/firmware acceptance remain priority1, last.

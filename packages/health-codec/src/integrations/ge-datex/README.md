# GE / Datex native observations and reviewed serial sessions

<!-- generated overview -->

[All drivers](../README.md) / [Clinical and laboratory](../README.md#clinical-and-laboratory) · [Detailed guide](../../../docs/clinical/DATEX-AUDIT.md) · [API reference and types](#api-reference-and-types)

**Read observations and waveform packets from a Datex feed.** Use the supported DRI interface and provide its serial bytes and channel selections.

**External resources** · [GE patient monitoring](https://www.gehealthcare.com/en-us/products/patient-monitoring/patient-monitors/carescape-platform) · [Interface reference](https://documents.cdn.ifixit.com/hjJOlVXkL1qSMdTU.pdf)

<details>
<summary>Supported formats and testing limits</summary>

Selected earlier DRI serial observation/waveform feed

Independent frames and passive/reviewed active session checked. Exact monitor/firmware/site and physical acceptance pending.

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

### Choose a reading · App-supplied data · `datexDevice`

#### Setup

[Find the connection settings and examples](../../../docs/clinical/DATEX-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `DatexMapping`. |
| `input` | The data or connection your app gives the driver. `DatexDeviceOptions`. |
| `setup` | The input needed by your data source. Pass an empty object if the app has already configured the source. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { datexDevice } from 'health-codec/clinical/datex';

export async function runSensor({ mapping, input, setup, metric, request }) {
  const sensor = datexDevice(mapping, input);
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

Select the DRI observation or waveform channel. Interpret numeric fields with their validity codes and retain waveform timing.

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

[API reference and types for `datexDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Public import: `health-codec/clinical/datex`.
Owned modules: `types.ts`, `validation.ts`, `codec.ts`, `framing.ts`,
`physiology-fields.ts`, `physiology-types.ts`, `physiology.ts`, `session.ts`, `device.ts`.
Protocol: binary DRI records and serial framing/authorized byte feeds,with an
explicit host-reviewed active observation request/stop route.

[Setup, native types, source boundaries and remaining coverage](../../../docs/clinical/DATEX.md)
explain the selected reference-based foundation. [integration.json](integration.json)
records the exact route and [NOTICE.md](NOTICE.md) records source attribution.
No Node/Python/serial backend, SDK or live-device startup is pulled in by this import.

[Typed native physiology and common handles](../../../docs/clinical/DATEX-COMMON.md) documents
the selected earlier observational layouts:four separate native classes,
getters/streams and canonical `.api` over shared byte/pull ownership. The host
supplies its explicitly authorized transmitting port;no requests are sent.

[Native request codecs](../../../docs/clinical/DATEX-CONTROL.md) documents `control-types.ts`
and `commands.ts`:pure49/72-byte request encoders,explicit native inspection,
canonical serial formatting and immutable UART settings. Step3 wire part1/3 is
complete. [Active observation sessions](../../../docs/clinical/DATEX-ACTIVE.md) documents
`active-types.ts` and `active.ts`:explicit reviewed plans,declared waveform
budget,accepted native IDs,one demand cursor and bounded startup/stop/cleanup.
All3 baseline steps and all3 step3 parts are implemented. The
[final model/resource audit](../../../docs/clinical/DATEX-AUDIT.md) records native wrap windows,
late-open cleanup,immutable receipts,cross-subject leases and the exact remaining
model/protocol/physical boundaries. Importing the module opens nothing and
installs no backend. See the numbered queue for current bedside work and
[Dräger's separate source/access audit](../../../docs/clinical/DRAEGER.md).

<!-- generated driver guide -->

## GE / Datex selected baseline: final audit

The selected **earlier DRI software baseline is 3/3 complete**: passive wire
decoding, typed common/native access, and explicit reviewed active request/stop
sessions with the final resource audit. This completion describes the library's
selected wire profile, not every GE monitor, firmware, interface or clinical use.
Physical/current-firmware acceptance remains priority 1, last.

Use [DATEX-ACTIVE.md](../../../docs/clinical/DATEX-ACTIVE.md) for active startup and server setup,
[DATEX-COMMON.md](../../../docs/clinical/DATEX-COMMON.md) for passive feeds/getters, and
[DATEX-CONTROL.md](../../../docs/clinical/DATEX-CONTROL.md) for native request shapes. All routes share
`health-codec/clinical/datex`, the canonical `datexDevice` factory and `.api`.
Only the host's selected transport is needed. No SDK, Python runtime, Node
serial driver or optional acquisition backend is installed by this import.

## Model and source disposition

| Family or surface | Audited boundary | Remaining acceptance/access |
| --- | --- | --- |
| Earlier S/5, AS/3, CS/3, Light, Cardiocap/5 | Selected 40-byte DRI envelope, four 278-byte earlier physiology classes, 26 named waveforms, passive serial and reviewed observation requests | Exact firmware, channels, masks, clock meaning, native stop behavior and authorized physical endpoint must be established by the host |
| B40 | Named in the indexed 2013 manufacturer output guide; its cabling exception is retained in the setup guide | No direct hardware or firmware compatibility claim |
| CARESCAPE B450/B650/B850 | Indexed output guide lists a particular USB/serial-adapter route | Connector names do not establish support for another connector, software revision or platform generation |
| Solar/Dash | Distinct big-endian bed-message candidate in the pinned MD PnP source audit | Not decoded by this Datex profile; its earlier guard/field-size conflict remains unresolved |
| CARESCAPE Canvas/ONE, Central/Gateway and newer variants | Separate product/network interfaces; manufacturer platform material describes gateway integration | Obtain the actual approved output contract; do not infer DRI, SDC or an HL7 mapping from product names |
| Newer physiological assignments, auxiliary records and network-only alarm/patient/device records | Raw bytes/unknown fields remain accessible; selected earlier reserved regions stay reserved | Additional exact layouts and permissions are required before adding semantic decoders |

The manufacturer [S/5 Collect manual, 8005016, March 2003](https://documents.cdn.ifixit.com/hjJOlVXkL1qSMdTU.pdf)
was retrieved and selected compatibility/bandwidth sections reviewed. Its old
AS/3/Light releases have waveform limits, and pre-1995 AS/3 is outside that
tool's compatibility list. This is evidence against blanket firmware support,
not a health-codec compatibility certification. The manual distinguishes serial
from network capabilities; a display/export frequency setting does not reduce
the serial acquisition rate. The coordinator checks a host-declared aggregate
of at most 600 samples/s rather than guessing rates from channel IDs.

The modern [GE CARESCAPE platform page](https://www.gehealthcare.com/en-us/products/patient-monitoring/patient-monitors/carescape-platform)
establishes the product/gateway boundary, not a public native wire specification.
The full DRI record specification 8005313 and complete quick-reference guide
DOC1024106 have **not** been obtained. Their previously reviewed indexed portions
remain explicitly limited evidence. Pinned declaration/license hashes and
independent encoding vectors remain in the earlier audits. No reference runtime
or manufacturer manual is bundled.

## Native data and long-window behavior

The sustained synthetic session consumes **65,537 records** with alternating
waveform and physiological payloads. Native 8-bit record numbers wrap 256 times;
unsigned transmission and subrecord clocks cross their 32-bit boundaries. The
test also checks repeated/jumping record numbers and clocks moving backwards.
None is reordered, converted into UTC, declared lost, or used to reset the local
packet index. Host receipt time is kept separately, even when nonmonotonic.

Signed waveform words, native status/reserved bits, all six classified special
words and an unclassified adjacent word survive unchanged. Generic numeric
getters retain their native group/raw references. Apps may add their own
calibration, filtering, alignment and provenance outside this decoder.

The long-window source builds at most 16 frames per host chunk. Every demand
returns one record; only the unread chunk remainder and one bounded partial
frame remain in the owner. Tests confirm exact byte/frame counts, zero partial
frame history after each complete delivery, no idle reads or request retries,
and no extra startup writes. This is a deterministic counter/clock window, not
a 65,537-second physical endurance or heap/RSS benchmark.

Awaited stream callbacks retain backpressure. Returning `false` releases the
common reader while keeping the explicit device connection alive; another
getter resumes the same cursor. Disconnect performs reviewed stop/cleanup.

## Cleanup and supervision changes

Two gaps found during this audit were fixed:

1. A port returned **after** setup cancellation now retains its same-object
   lease until both readiness and native close settle within one cleanup budget.
   A late settlement after that bound never recycles the uncertain lease.
2. Failed native startup with an unconfirmed cleanup receipt now retires the
   server session. It cannot retry setup and overwrite that receipt. Another
   subject's acquisition worker cannot take over the reserved physical endpoint.

Byte-owner and Datex active close receipts are frozen. A consumer cannot change
`forced: true` into a clean report before supervision inspects it. Native cleanup
requires an explicit host result with `forced: false` for confirmation;
missing or malformed reports cannot release an uncertain endpoint. Stop writes
do not overlap unfinished startup I/O; deadlines prevent late continuation of
the stop plan. A read deadline may already have closed the native owner, so
skipped stop writes remain visible rather than being reported as successful.
`nativeRequestAcknowledged` and `nativeAcquisitionStopped` remain false.

Partial cleanup reports count unescaped buffered bytes plus unread host-chunk
bytes; framing flags/escape state are not a second payload byte count. A partial
escape is cleared before reuse. Unread complete frames are reported instead of
being silently drained. A clean reopened session begins at local packet index 0.

Same-object leases apply within the canonical runtime. Set server `resourceKeys`
to the actual physical endpoint across workers/subjects and keep server cleanup
and operation budgets above the adapter's bounds. Cross-subject tests cover
clean handoff, failed stop and failed startup with isolated source identities.
The existing server retains an uncertain resource for its 130-second quarantine;
that expiry does not confirm the hardware stopped. Application/process-wide
ownership and any required recovery remain the host's responsibility.

## Validation and follow-ups

The final focused set passes **166 Datex/shared API/server checks**, plus **142
regressions for other adapters sharing the changed byte owner**. Public core/Node
types, actual browser module workers, simulated Web Serial, acquisition-worker
HTTP and isolated offline core-only/core+Node installations pass. The browser
also verifies a 1,025-record native wrap window. Exhaustive independent wire,
class-layout and request vectors remain checked. No optional backend is needed.
See [datex-final-audit.json](../../../evidence/audits/datex-final-audit.json) for the evidence and limits.

The broader bedside-monitor group remains in progress. The
[Dräger interface audit](../../../docs/clinical/DRAEGER.md) records its access-gated routes; the active
queue has also [reviewed Mindray](../../../docs/clinical/MINDRAY.md) and proceeds to ventilator/anesthesia
source work. GE follow-ups above and physical/live-account
acceptance remain tracked; completing this selected software baseline does not
close them.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · App-supplied data · Core · datexDevice

`health-codec/clinical/datex` · [Type declarations](../../../dist/clinical/datex.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `datexDevice(mapping, input)` | The driver to register as `sensor`. |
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
type Definition = ReturnType<typeof datexDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  mapping: Parameters<typeof datexDevice>[0];
  input: Parameters<typeof datexDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, input, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof datexDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Clinical and laboratory](../README.md#clinical-and-laboratory) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

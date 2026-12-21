# Device API reference

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md)

<details>
<summary>On this page</summary>

- [Read one value](#read-one-value)
- [Choose a method](#choose-a-method)
- [One authoritative data model](#one-authoritative-data-model)
- [Data and streaming](#data-and-streaming)
- [Bounds, failures and authorization](#bounds-failures-and-authorization)
- [Included source bindings](#included-source-bindings)
- [Finite Empatica file handles](#finite-empatica-file-handles)
- [Lifecycle and plug-ins](#lifecycle-and-plug-ins)
- [Terminal native commands](#terminal-native-commands)
- [Output model evidence](#output-model-evidence)

</details>
<!-- end guide navigation -->

[Quick start](../start/QUICKSTART.md) · [Connect a device](DEVICE-ACCESS.md)

In these examples, `strap` is a Bluetooth heart rate strap and `ring` is an Oura account.

## Read one value

~~~js
const result = await strap.getHeartRate();

if (result.status === 'ok') {
  console.log(result.data.heartRate.hr, 'beats per minute');
} else {
  console.log(result.status, result.code);
}
~~~

`strap.read('heartRate')` makes the same request. Use the named method when you know which reading you want. Use `read` when someone picks a reading from a menu.

## Choose a method

| Goal | Call | Result |
| --- | --- | --- |
| Check what this device supports | `strap.capabilities()` | Names in `read`, `stream` and `commands` |
| See every update | `strap.subscribe('heartRate', showPulse)` | A subscription you can stop |
| Collect samples | `strap.record('heartRate')` | A recorder that keeps recent samples in memory |
| Wait for ten samples | `await recording.getBatch(10)` | The next unread group, or `undefined` when finished |
| Handle full messages yourself | `strap.stream('heartRate')` | A stream you can read with `for await` |
| Ask for two readings | `await ring.getData(requests)` | The data and status of each request |
| Run a device command | `await board.command('describe')` | A status and, on success, the board description |
| Close one device | `await strap.disconnect()` | Other devices stay connected |
| Close all devices | `await health.close()` | Releases the sessions opened by this API |

See [callbacks and recording](RECORDING.md) for the full examples. A driver can offer a history query without offering a live stream.

[Result fields](#one-authoritative-data-model) · [Several readings](#data-and-streaming) · [Errors](#bounds-failures-and-authorization) · [Driver imports](#included-source-bindings) · [Custom drivers](#lifecycle-and-plug-ins)

## One authoritative data model

Each successful read has the same outer fields. Open the [driver page](../../src/integrations/README.md) for the fields inside a measurement. The **API reference and types** section on that page includes examples for [TypeScript](https://www.typescriptlang.org/download/).

| Field | Meaning |
| --- | --- |
| `status` | `'ok'` means you can use the data. Otherwise, check the [failure table](#bounds-failures-and-authorization). |
| `data` | Decoded data under the requested name, such as `data.heartRate` or `data.sleep` |
| `raw` | The original response from the driver or client, which may already have removed sensitive fields |
| `source` | The device and connection that supplied the result |
| `receivedTimeMs` | When the API received it. Use the device clock to find when the sample was taken. |
| `standard` | Optional quantities, channels or events with units and clock information |

The API keeps native units and sampling rates. For example, a heart rate summary does not contain the optical signal used to calculate it. Check the driver before using a field for analysis.

<details>
<summary>Shared buffers, timestamps and file annotations</summary>

Local `data` and `raw` can point to the same typed array. Copy an array before changing it or transferring it to a worker if another reader still needs it. Sending a result over the network preserves values but creates new objects.

A `HealthEvent` has a clock, a code with a system and value, and an optional channel. A code can mean different things in AHA and WFDB files. Keep its system with it.

- `data.events` contains the decoded events in a `HealthEventBatch`.
- `raw` retains the native records, including metadata and end markers.
- `done` signals the end of a recording. An end marker is not a new event.

`openWfdbAnnotations()` from `health-codec/files/wfdb` and the Node recording method `readAnnotations()` both return this structure. `standard.events` uses the same event type.

Preserve the clock kind. Device ticks, sample indexes, calendar dates and UTC timestamps have different meanings. Some positions require `bigint`. To save a batch with typed arrays and large integers intact, use `encodeHealthWire(batch)` and `decodeHealthWire(bytes)` from `health-codec/rpc/wire`.

</details>

## Data and streaming

### Ask for two readings

This example uses a [connected Oura client](../../src/integrations/oura/README.md). Each key in the request selects a reading. Pass `undefined` when that method takes no options.

~~~js
const grouped = await ring.getData({
  sleep: { start: '2026-10-01' },
  heartRate: { start: '2026-10-01T00:00:00Z' },
});

if (grouped.results.sleep.status === 'ok') {
  console.log(grouped.data.sleep);
}

if (grouped.results.heartRate.status !== 'ok') {
  console.log(grouped.results.heartRate.status);
}
~~~

`getData` runs the requests in order. The overall status is `complete` or `partial`. Successful data stays available when another request fails. The original responses are under `grouped.raw`.

This is useful for a dashboard. For a chart that needs the same time range from two sensors, use [time windows](RECORDING.md#compare-signals-with-different-sample-rates).

Two keys can trigger two calls to the same provider. For example, WHOOP supplies heart rate and HRV in recovery summaries. Read that summary once through the provider client if you need both fields from one response.

### Read a stream yourself

Use this loop when you want to inspect the whole result or wait for a save to finish before reading again. Here `save` is your storage function.

~~~js
try {
  for await (const reading of strap.stream('heartRate')) {
    if (reading.status !== 'ok') {
      console.error(reading.status);
      break;
    }

    await save(reading.data.heartRate, reading.raw);
  }
} finally {
  await health.close();
}
~~~

The loop asks for one message at a time. A slow save can still let the device’s buffer fill. Check the driver’s dropped sample counters. Leaving the loop releases the reader. Closing the device also ends the session.

## Bounds, failures and authorization

When a read fails, check `status` and `operation`. Some drivers also supply a short `code`. Startup errors are handled [when connecting](DEVICE-ACCESS.md#when-setup-needs-help).

| Status | What to check |
| --- | --- |
| `unsupported` | Look up the available names in `device.capabilities()`. |
| `setup-required` | Start the device and complete the requested setup. |
| `busy` | Wait for the current operation or stop the other reader. |
| `aborted` | Check whether your app canceled the request. |
| `deadline` | Check the connection, time limit and device response. |
| `closed` | Check whether your app has already shut down the session. |
| `source-error` | Inspect the driver’s error code and connection settings. |

<details>
<summary>Request limits, cancellation and host permissions</summary>

| Limit per device | Default | Maximum |
| --- | ---: | ---: |
| Concurrent operations | 4 | 32 |
| Read or command | 30 seconds | 5 minutes |
| Setup or login | 2 minutes | 10 minutes |

The API rejects excess work with `busy`. A timed-out operation occupies its slot until the underlying work ends. Streams allow one pending `next()` and apply the deadline to each pull.

Drivers can listen to `context.signal` and a request’s `signal`. A configured client may use its own timeout. A remote group shares cancellation across its requests. Use separate calls for independent cancellation. A native data field named `signal` stays intact.

A driver can reserve capacity for controls such as `reservedCommands: ['stop']`. These controls have a separate pool of `maxConcurrent` slots and still require authorization. The [server](SERVER.md) exposes only permitted names.

HTTP, socket and worker services default to four requests in each pool, configurable with `maxPending` from 1 to 32. Disconnect uses reserved capacity. Terminal close remains independent.

The host can supply `authorize({ source, operation })` before setup, control, reads and streams. Cleanup still runs if access changes. Registration names and source IDs identify routes. Your host must check the person’s identity and permission to read the data.

Direct local `device.api` calls use the client’s own permissions and bypass shared readiness, authorization and concurrency checks. Remote users can only run commands the host allows.

</details>

## Included source bindings

| Source | Where to start |
| --- | --- |
| Bluetooth, serial or a custom callback | [Local devices](LOCAL-API.md) |
| Polar | [Live Bluetooth and cloud history](../wearables/POLAR.md) use different imports. |
| LSL or BrainFlow | [Native sessions and browser gateways](BRIDGES.md) |
| Cloud accounts | [Sign-in, token storage and polling](CLOUD.md) |
| HealthKit or Health Connect | [Choose a source app](HEALTH-ORIGINS.md) and save the next cursor after each page. |
| Playback | [Recording formats](../files/FILES.md) |

A configured cloud driver uses the client you supply. Starting it does not log in, refresh credentials or schedule polling. Keep those tasks on your server. On phones, completing a permission prompt alone does not establish which records are readable.

<details>
<summary>Examples of fields that depend on the driver</summary>

- [Trigno](../biofeedback/TRIGNO.md) can read independent sockets at the same time. Shared readers usually take turns.
- [NIRS](../optical/NIRS.md) exposes optical quantities and wavelengths through `getNirs()`. [SNIRF](../files/SNIRF.md) also exposes file metadata through `api.connection()`.
- [LPM311](../home-health/viatom/VIATOM-LPM311.md) keeps reported lipid measurements separate from calculated values.
- [Bertec](../motion/BERTEC.md) keeps native force and torque channels, axes, units and counters.
- [Huawei](../wearables/HUAWEI.md) retains its cloud response. Available records depend on approval.
- Withings uses `WithingsRecordOutputs` for archive pages. Garmin Business account controls require separate approval for sensor feeds. Cronometer and MyFitnessPal also have manual file readers.

</details>

## Finite Empatica file handles

[Empatica](../../src/integrations/empatica/README.md) reads E4 files and selected EmbracePlus data. A getter returns the first block. A stream reads through the file and then stops. Both preserve the original clock and native fields.

## Lifecycle and plug-ins

If you are adding a driver, implement only the operations your source supports. `defineHealthDevice` checks their TypeScript return types. The example below assumes you already have a connection function, commands and types named `Optical…` in your app.

```ts
import {
  defineHealthDevice,
  healthReady,
  healthReading,
  type HealthOperationContext,
} from 'health-codec/api';

const optical = defineHealthDevice({
  id: 'my-optical-device',
  transport: 'bluetooth',
  // connectOptical and opticalCommands are your actual device adapter.
  api: opticalCommands,
  async setup(input: OpticalSetupOptions, context: HealthOperationContext) {
    const connection = await connectOptical({
      ...input,
      signal: context.signal,
    });
    return healthReady(connection);
  },
  async getPpg(
    request: OpticalReadOptions,
    context: HealthOperationContext<OpticalConnection>,
  ) {
    const raw = await context.session.readPpg({
      ...request,
      signal: context.signal,
    });
    return healthReading(raw); // exact native fields/typed arrays retained
  },
  streams: {
    async *ppg(
      request: OpticalStreamOptions,
      context: HealthOperationContext<OpticalConnection>,
    ) {
      for await (const raw of context.session.ppg({
        ...request,
        signal: context.signal,
      })) {
        yield healthReading(raw);
      }
    },
  },
  disconnect: (context: HealthOperationContext<OpticalConnection>) =>
    context.session.close(),
});
```

| Driver function | What to return |
| --- | --- |
| `setup` | `healthReady(session)` or `healthAction({ kind })` if the user needs to take a step |
| A getter | `healthReading(raw)` or `healthReading(decoded, raw, standard)` |
| A stream | Yield one reading at a time. |
| `disconnect` | Close the session and finish pending cleanup. |

For login flows, `beginLogin` and `completeLogin` use the same setup outcomes. Actions include `login`, `token`, `bluetooth`, `serial`, `native-permission`, `bridge` and `file`. An action can include a description or authorization URL. `refreshToken` may provide a new ready session.

Functions accept `(request, context)`. If only the context is needed, declare the request as `undefined`. Zero-argument functions also work.

Disconnect cancels outstanding work and releases a ready session once. If setup finishes after cancellation, the driver closes that session too. The host still owns account revocation, storage and any shared cloud scheduler.

## Terminal native commands

Declare `terminalCommands: ['reset']` when a successful command ends the current session. Each name must be unique and match a registered command.

1. The command succeeds and the API closes the session.
2. The caller gets the original command result. A cleanup failure produces a source error.
3. Call `start` again before the next read.

A rejected command leaves the session unchanged. For an example, see [PLUX reset](../biofeedback/PLUX.md). If you reset a connection directly through `.api`, disconnect the shared handle yourself.

## Output model evidence

Every cloud entry re-exports its named expected models where a published schema
or audited example exists. Models are attached to callable read methods, not only
exported as a detached catalog. Generic operation readers retain the selected
operation's request/response type. The source/schema hashes, counts and unresolved
references are in [model-generation-report.json](../../evidence/reports/model-generation-report.json);
[provider-type-coverage.json](../../evidence/coverage/provider-type-coverage.json) records the API-specific
boundaries. Field hints describe native formats, units, clocks, nullable values,
quality/status values and applicable primary references.

The model catalog includes schema operations the package does not implement;
exporting a type never grants access or adds a route. Wahoo, Concept2 and
TrainingPeaks models are example/table-based: fields are optional/nullable and
unknown where the examples do not establish a type. Two Suunto schema references
use an unpublished `ObjectId` spelling; those values remain `unknown`.
Unversioned CSV/recipe columns, server extensions and native SDK metadata remain
explicitly open rather than receiving guessed shapes.

Types document expected output, not full runtime schema validation. Existing
runtime identity/envelope/length/deadline guards still apply. Integer tokens beyond
the safe JavaScript range may be decimal strings; no rounding is hidden by the
declarations. Sparse fields and explicit nulls remain distinct from zero.

Local raw decoders now expose concrete PPG/EEG/IMU packet types and channel hints
for ADS131M08, FreeEEG, Cognixion, MAX3010x, MPU6050, environment packets,
Blueberry, Cyton/Daisy and per-characteristic Muse output. Their native counters,
calibration inputs, raw bytes, nominal rates and optional fields are documented in
the exported types. Other dynamic packet/SDK metadata remains source-defined.

Generation is an explicit maintainer action using previously audited public
snapshots. Builds/imports never fetch schemas or execute source examples. No model
or facade runtime dependency was added. Validation uses synthetic/controlled
responses and compile-time consumers; it does not certify live account, physical
hardware or clinical compatibility.

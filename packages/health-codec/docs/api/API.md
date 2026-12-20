# Typed source handles

[Device setup and customization](DEVICE-ACCESS.md) covers selective backend loading,
native feature access and `consumeHealthStream(stream,onReading)`: an awaited,
typed callback loop with iterator cleanup and no additional queue or sample copy.

## One authoritative data model

health-codec uses one current typed object model and the existing `health-codec/rpc/wire` codec for persistence/transport. We do not maintain parallel internal earlier formats,compatibility aliases or alternate schema versions. Device/cloud/file protocols are boundary adapters;their source formats do not become separate application models.

The common envelope is `data` plus the complete `raw` source response,with optional `standard` projections. Metric contents remain explicitly typed per source when native APIs have different data offerings. We do not invent measurements,coerce units or discard native fields to make unlike data appear equivalent. `.api` remains the sole native-tools property.

Events share `HealthEvent`: `{clock,code:{system,value},channel?}`. `HealthEventBatch<NativeRecord>` uses `{data:{events:[...]},raw:[...],done}`. Native EOF/metadata records stay under `raw`;checked EOF is reflected by `done`,not inserted as an application event. Clock positions may be exact bigint values. UTC,device ticks,sample indices and calendar dates remain distinct clock kinds;milliseconds from a segment's start do not become UTC. Code systems stay explicit,so AHA and WFDB numeric labels cannot be silently mistaken for one another. `HealthStandardProjection.events` uses this same event type.

For example,`openWfdbAnnotations()` in `health-codec/files/wfdb` and a Node recording's `readAnnotations()` return the same batch regardless of whether source bytes were compact WFDB or AHA. External codecs can import/export those formats while applications and saved internal data use the common model. Persist an ordinary batch with `encodeHealthWire(batch)` and restore with `decodeHealthWire(bytes)`;there is no new annotation-specific storage format. Bigint positions,typed arrays and raw data survive that existing codec.


[Trigno](../biofeedback/TRIGNO.md) supports simultaneous getters backed by independent native sockets;shared pull routes can declare `readerKey`,while default routes still share one exclusive reader.

[SNIRF recordings](../files/SNIRF.md) supply finite typed `nirs` handles;native auxiliary/event/extension reads remain on `.api.connection()`.

[NIRS/fNIRS](../optical/NIRS.md) adds the shared `nirs` / `getNirs()` lexicon with literal optical-quantity/wavelength hints and complete native raw data.

[LPM311 lipid panels](../home-health/viatom/VIATOM-LPM311.md) use `lipids` / `getLipids()` with complete reported cholesterol/HDL/triglycerides, separate vendor-calculated LDL/ratios, explicit units, source local dates and raw records. The same selection works through `getData({lipids:{}})` and authorized worker-server routes; unsupported sources keep their own capabilities.

[Huawei common handles](../wearables/HUAWEI.md) retain native cloud envelopes and concrete `.api` methods for health/medical records,with explicit approval and live-validation limits.

For the shortest workflow, see [QUICKSTART.md](../start/QUICKSTART.md): `await health.start(id, setup)` returns the exact local handle, and the remote API uses the same pattern. Typed `command(name, input)` operations preserve source-specific access alongside common getters. Startup challenges use `HealthStartError`; the original explicit `setup()` result/session API remains available.

`health-codec/api` provides the common workflow and vocabulary. Each source is a
plain object that implements its supported functions. Selecting a literal source
key preserves that source's setup arguments, native methods, request types and
response models. Unsupported getters return an explicit `unsupported` result.

`.api` is the sole native-tools property. It preserves the original client object,
method binding and editor hints. Common `getSleep()`/`getEeg()`/`getData()` methods
remain on the device handle; custom source operations using the common lifecycle
go through `command(name, input)`. Remote handles expose only host-approved
commands, while native SDK objects stay on the host.

```ts
import { createHealthApi } from 'health-codec/api';
import { ouraDevice, whoopDevice } from 'health-codec/api/sources';

// These are already configured clients from your authorized host/session.
const health = createHealthApi({
  ring: ouraDevice(ouraClient),
  band: whoopDevice(whoopClient),
});

const ring = await health.start('ring');
const result = await ring.getSleep({ start: '2026-10-01' });
if (result.status === 'ok') {
  result.data.sleep.data; // Oura sleep documents, with native field hints
  result.raw; // the original client response object
}
ring.api.get('sleep', 'document-id'); // Oura-specific methods/types
await (await health.start('band')).getSleep({ limit: 25 }); // WHOOP's own query type
```

The configured-client bindings **activate an existing client**. Their `setup()`
does not perform login, verify identity, acquire extra scopes, start polling or
refresh credentials. Use the existing cloud engine's host-owned OAuth/storage/
scheduling flow, or implement the lifecycle functions below. Client requests keep
their original quota, identity, ownership and transport checks. Calling `api`
directly uses the native client's policy; it bypasses the facade's optional
`authorize` callback, operation limits and readiness check.

## Lifecycle and plug-ins

Implement the functions your source supports; keep a source's native client in
`api`. `defineHealthDevice()` checks expected reader/setup/stream return
shapes and preserves the concrete object's inferred type.

```ts
import {
  createHealthApi,
  defineHealthDevice,
  healthAction,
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

`Optical*` names represent your own adapter's real types, not package exports.
Do not implement this example with invented device methods. Existing BLE/serial,
Capacitor, Bangle, Polar, Wear, LSL and BrainFlow APIs remain available at their
documented subpaths; their actual connection/stream types can be used here.

Setup/login controls use `(request, context)` and return
`healthReady(session)` or `healthAction({kind, description?, authorizationUrl?})`.
Action kinds are `login`, `token`, `bluetooth`, `serial`, `native-permission`,
`bridge` and `file`. Optional `beginLogin`/`completeLogin` use the same outcomes;
`refreshToken` keeps its source-specific return type and may return a new ready
session. No generic provider revoke, sharing grant, credential storage or token
rotation is invented. Zero-argument controls/getters are supported. A context
parameter follows the request; a context-only callback should use an explicit
`undefined` request parameter.

`disconnect()` invalidates the current session, aborts outstanding work and calls
the adapter's close hook once for a ready session. It does not imply cloud
revocation, store purge or shutdown of a shared host engine. A late successful
setup is disposed through the adapter's disconnect hook.

## Data and streaming

Named getters cover sleep, heart rate, HRV, PPG, ECG, EEG, electrical EOG, EMG, accelerometer,
gyroscope, magnetometer, barometric pressure, EDA, steps, activity, nutrition, hydration, glucose, weight,
temperature, oxygen saturation, blood pressure, respiration, events, profile and
devices. `read('sleep', query)` uses exactly the same request/result types as
`getSleep(query)`. These labels do not claim that every source has those sensors.

```ts
const grouped = await ring.getData({
  sleep: { start: '2026-10-01' },
  heartRate: { start: '2026-10-01T00:00:00Z' },
});
grouped.data.sleep; // source-native sleep page, if successful
grouped.data.heartRate; // source-native heart-rate page, if successful
grouped.raw.sleep; // unchanged native client response
grouped.results.sleep; // explicit per-metric success/failure

for await (const result of opticalHandle.stream('ppg', streamRequest)) {
  if (result.status !== 'ok') break;
  consume(result.data.ppg, result.raw);
}
```

A reading is `{status:'ok', source, receivedTimeMs, data:{[metric]:nativeData},
raw, standard?}`. `healthReading(raw)` keeps the same object in data and raw;
`healthReading(projected, raw, standard?)` permits an explicit separate projection.
Objects/typed-array buffers are not cloned or frozen. Outer result/group objects
are readonly. Mutating a native payload therefore affects every shared reference;
copy it explicitly if ownership must transfer to another consumer.

`raw` means the unchanged result returned by the supplied client/SDK. A provider
that already redacts credentials or retains archive wrappers continues to do so.
The facade does not recover removed secrets or promise HTTP text/bytes that the
underlying adapter never exposed. Withings' archive types explicitly distinguish
native records plus metadata from whole-window response snapshots.

The optional `standard` projection supports quantities/channels/events and distinct UTC,
device, sample and calendar clocks. No implicit resampling, filter, stage mapping,
unit conversion, HRV equivalence or wall-clock alignment occurs. Signal processing
and worker APIs remain separate explicit stages.

`getData` reads only requested metrics, sequentially. A result can be `partial`;
inspect each metric's result. It never joins readings from different connection
generations. It does not deduplicate aliases: asking WHOOP for HR and HRV makes
two requested recovery-summary reads. Read `api` once when both fields are
needed from one native response.

## Bounds, failures and authorization

Defaults per source: four active operations (maximum 32), 30-second operation
deadline (maximum300seconds),120-second setup/login deadline (maximum10minutes).
There is no hidden request queue. A timed-out callback retains its capacity slot
until its actual work settles, even if it ignores cancellation. A getter's
`request.signal` and `context.signal` allow the real adapter to stop work; a
preconfigured cloud client may instead expose only its own transport deadline.

A device can declare `reservedCommands: ['stop']` for controls that must remain
admissible while ordinary reads or streams fill this coordinator. These explicit
commands share a separate lane of the same `maxConcurrent` size. Both lanes reject
excess work with `busy`; neither queues it. Reserved calls still authorize, honor
signals and deadlines, and retain capacity until the source promise settles.
Authenticated remote listings include the filtered `reservedCommands` names.
The HTTP/socket clients, socket listener and worker service use the same bounded
RPC admission policy: ordinary and reserved lanes each have four slots by default,
with an independent terminal close. The service can set `maxPending` from 1 to 32
for each lane. Disconnect uses reserved admission. Request flags cannot claim
priority, and authorization still runs for controls. Byte limits and native SDK
blocking remain separate constraints.

Streams are pull-based AsyncIterables: one pending `next()` at a time, a deadline
per pull, and iterator cleanup on return/abort/disconnect. A callback-based device
must supply its own bounded adapter; wrapping a callback in this API does not
retroactively add hardware backpressure. Follow the existing credit/queue/worker
rules for that device. LSL/BrainFlow native execution stays in its bridge/Node
process; this facade does not move those SDKs into the browser.

Failure states are `unsupported`, `setup-required`, `busy`, `aborted`, `deadline`,
`closed` and `source-error`. Diagnostics retain only a bounded machine code;
exception bodies/messages, tokens and native payloads are not logged. An optional
host `authorize({source,operation})` runs before facade setup/control/read/stream
work. Session cleanup always runs, including after host read authorization changes;
the facade does not ask its policy hook to approve releasing an owned resource.
Native clients still enforce their own authorization. Registration keys and
source IDs are routing labels, not authenticated patient identity or sharing rights.

## Included source bindings

When you need one device, copy its import from the [driver directory](../../src/integrations/README.md).
For example, `health-codec/api/sources/oura` loads the Oura adapter and shared helpers.
Use `health-codec/api/local/polar` for live Polar Bluetooth and
`health-codec/api/sources/polar` for the AccessLink account. The combined entry
points below are convenient for apps that register multiple devices.

`health-codec/api/local` adds `bangleDevice`, `heartRateDevice`, `serialDevice`
and `callbackDevice` for owned physical sessions. Their `setup` performs the
native connection, their getters consume one native reading/batch, and their
streams preserve ACK/backpressure and complete a normal stop before releasing
the consumer lease. See [LOCAL-API.md](LOCAL-API.md) for exact capabilities,
setup options, worker/Capacitor injection, buffer bounds and recovery behavior.

`health-codec/api/sources` exports `ouraDevice`, `whoopDevice`,
`polarAccessLinkDevice`, `garminPersonalDevice`, `googleHealthDevice`,
`dexcomDevice`, `myFitnessPalDevice`, `biostrapDevice`, `intervalsDevice`,
`suuntoDevice`, `stravaDevice`, `concept2Device`, `wahooDevice`,
`trainingPeaksDevice`, `nightscoutDevice` and `nativeHealthDevice`.

These are deliberately small adapters around existing clients. Provider-specific
routes/files/admin methods stay on `api`. No PPG capability is inferred from
a provider's heart-rate summaries. WHOOP HR/HRV, Intervals wellness and Suunto
activity aliases return the relevant complete native summary/page; inspect its
typed fields rather than assuming a waveform. MyFitnessPal measurements may
include other measurement types; no undocumented weight-only filter is added.

For HealthKit/Health Connect, `nativeHealthDevice(client).setup({metrics,
requestPermissions})` checks availability and optionally prompts. Prompt completion
does not prove read permission, especially on HealthKit. Getters read one history
page; preserve source attribution, deletion changes and nextCursor. Permission,
anchor-reset and unsupported-platform behavior remains in the native client.

Withings' scheduler-facing `fetchPage` has typed metric/archive overloads through
`WithingsRecordOutputs`. Garmin Business is currently limited to its implemented
account controls; contracted sensor-feed schemas are not fabricated. Cronometer
and MyFitnessPal manual exports retain their separately documented file/worker
APIs. These sources can be registered with `defineHealthDevice` when the host's
actual account/file/stream lifecycle is available.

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

## Finite Empatica file handles

[Empatica file factories](../biofeedback/EMPATICA.md) expose typed getters for supplied E4 files or explicitly selected EmbracePlus biomarkers/raw metrics. Getters replay the first bounded batch; streams replay the complete file and finish normally at EOF. Full native sensor clocks,fields and encoded blocks are retained; the common HTTP/socket wire format preserves bigint epochs. File access is host-authorized and independent from device discovery or approved cloud REST access.

## Terminal native commands

A source can declare `terminalCommands: ['reset']` alongside its typed command tree. After a declared command fulfills,the common coordinator disconnects the current session,invalidates outstanding work and returns the original command result. The handle then reports `setup-required`;the next `start()` performs fresh setup. A rejected command leaves this lifecycle unchanged. Names must exist in the command tree and must be unique. There is no new result format or compatibility alias.

[PLUX reset](../biofeedback/PLUX.md) uses this declaration after its native reset/close receipt. The optional server filters terminal declarations with its explicit command allowlist,so hiding a control also hides its terminal lifecycle entry. Cleanup failure remains a source error. Direct calls through `.api` retain their native lifecycle policy;disconnect the common handle when manually closing/resetting its native connection.

[Bertec force/torque](../motion/BERTEC.md) adds `force/getForce` and `torque/getTorque` to the common vocabulary. Each selected device retains its own typed payload and explicit channel/unit/axis bindings;no force/mass/pressure conversion is inferred. Native channels and UInt64 counters remain alongside the projection.

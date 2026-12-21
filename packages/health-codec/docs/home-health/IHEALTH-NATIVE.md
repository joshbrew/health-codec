# iHealth — selected mobile SDK devices

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal common workflow](#minimal-common-workflow)
- [Model-specific methods and outputs](#model-specific-methods-and-outputs)
- [Setup,measurement,history and observation](#setupmeasurementhistory-and-observation)
- [Native tools and unique SDK APIs](#native-tools-and-unique-sdk-apis)
- [Ownership,backpressure and cleanup](#ownershipbackpressure-and-cleanup)
- [Scope and evidence](#scope-and-evidence)

</details>
<!-- end guide navigation -->

Independent JavaScript orchestration over **host-linked native modules** from the current iHealth React Native v2 SDK. Selected contracts: BP3L, BP5S, HS2 and PO3, reviewed at vendor commit `2bd39df24f0572ba849f53d4f51e47e2a17f1970`. Cloud access remains a separate [OpenAPI V2 entry](IHEALTH.md).

`health-codec/local/ihealth` imports no React Native runtime, vendor JS forwarding wrapper, native binary or Bluetooth backend. The application chooses and links its optional SDK. SDK permissions/license readiness and device selection remain explicit. Import and factory construction perform no discovery, connection or measurement.

## Minimal common workflow

```js
import {
  NativeModules,
  NativeEventEmitter,
  TurboModuleRegistry,
  Platform,
} from 'react-native';
import { createHealthApi } from 'health-codec/api';
import {
  createIHealthSdkRuntime,
  iHealthSdkDevice,
} from 'health-codec/local/ihealth';

const runtime = createIHealthSdkRuntime({
  platform: Platform.OS,
  getModule: (name) => TurboModuleRegistry.get(name) ?? NativeModules[name],
  createEmitter: (nativeModule) => new NativeEventEmitter(nativeModule),
});
const cuff = createHealthApi({
  cuff: iHealthSdkDevice('BP5S', {
    runtime,
    deviceId: selectedDevice.mac,
    authorize: (request) => hostPolicy.authorize(request),
    prepare: (_native, signal) => ensurePermissionsAndSdkReady(signal),
  }),
}).device('cuff');

await cuff.start({
  targetUserId: 'participant-17',
  connectionId: 'visit-42',
});
const result = await cuff.getBloodPressure(); // submits one native measurement
if (result.status === 'ok') {
  show(result.data.bloodPressure.values); // typed systolic/diastolic/pulse/etc.
  persist(result.raw.native); // original copied SDK event
}
await cuff.disconnect();
```

`getModule` must resolve actual native modules, not the vendor's JS forwarding wrappers. The current wrappers contain import-time listener registration, optional no-op calls and some method aliases. This entry binds the reviewed native contracts directly. The runtime helper resolves only the selected device/profile plus the manager when connecting; it creates NativeEventEmitter instances then. It never uses a global DeviceEventEmitter or removes another app's listeners.

`authorize({ targetUserId,deviceId,model,operation })` runs before loading/connecting and each safe command. It must enforce host participant/device ownership and business policy. `prepare(runtime,signal)` is an optional readiness workflow:complete native permission and SDK authentication acknowledgements before resolving. Neither callback is an SDK license bypass. The current vendor quickstart requires Android license authentication; it explicitly says iOS does not require SDK license authentication. Native build/linkage and Bluetooth permissions still apply on both platforms. Nothing installs a license, logs in or downloads a backend automatically.

The selected device ID is pinned at factory construction. Setup accepts only host participant/connection identity; it cannot change the hardware/model. IDs are exact SDK values, without inferred name/MAC aliases. `targetUserId` is host attribution, not a native device user slot or an authentication credential.

## Model-specific methods and outputs

| Model | Common measurement getters/streams | Safe native connection methods beyond shared methods |
| --- | --- | --- |
| `BP3L` | bloodPressure, pressure, heartRate, events | stopMeasurement; no current native history method is invented from older examples |
| `BP5S` | bloodPressure, pressure, heartRate, events | stopMeasurement, requestHistory, getHistoryCount, getFunctionInfo, getHardwareVersion |
| `HS2` | weight, events | requestHistory; explicit native scale unit/device-user arguments required |
| `PO3` | ppg, oxygenSaturation, heartRate, events | requestHistory; no nonexistent stopMeasure wrapper |

Literal models generate concrete definition types and native-module hints. A dynamic model remains a union of actual handles. The common coordinator keeps its general metric vocabulary and returns `unsupported` for absent metrics. `device.capabilities()` reports the selected routes; their presence does not establish physical firmware compatibility.

Every common getter returns the same canonical **packet** under its metric, with the full packet on `raw`:

```ts
const example = {
  model,
  platform,
  source,
  sequence,
  receivedTimeMs,
  kind,
  values,
  records,
  native,
  retainedBytes,
};
```

`native` is an owned, bounded copy of the SDK event, including unknown fields. `values` is a small named projection selected by the actual native profile constants; it does not replace or mutate `native`. `records`, when supplied by a history event, contains `{ values,native }` for each source record. No original record is concatenated into a persistent history buffer by this adapter.

| Family | Expected value hints |
| --- | --- |
| BP | systolic, diastolic, pulseRate, live irregular/hsd, stored historyIrregular/historyHsd/timeRight, pressure, pressureWave, heartbeat, dataId, measurementDate/measurementTime, battery, historyCount, errorCode/errorDescription; angle/hand fields when supplied |
| HS2 | weight, unstableWeight, optional fat/water/muscle/skeleton/visceralFat/dailyCalories, dataId, measurementDate, battery, errorCode/errorDescription |
| PO3 | ppgWave, oxygenSaturation, pulseRate, perfusionIndex, pulseStrength, dataId, measurementDate, battery |

Only supplied fields appear. A profile offering a field symbol does not guarantee every model/firmware produces that value:for example, the reviewed HS2 iOS online implementation emits stable weight rather than inventing a full composition record. Native errors, device capabilities/hardware replies and unknown diagnostic messages remain visible through `events` and `native` even when not projected.

Kinds are result, pressure, wave, live, history, history-complete, history-empty, history-count, battery, device-error or status. An unrecognized action remains status with the native action intact. A device error can be logged through the native/event path; an active common measurement read fails and closes rather than waiting indefinitely for a normal result.

Source time and units remain explicit:

- `receivedTimeMs` is host receipt time. Device dates/SDK-formatted calendar text stay unparsed in values/native. No UTC or acquisition-clock equivalence is inferred.
- Native scalar/batch PPG and cuff waves keep their source numbers. There is no invented sample rate, calibration, HRV statistic or automatic filtering. BP cuff pulse waves are exposed as pressure, not optical PPG.
- PO3's iOS history event uses a literal `measureDate` even though its exported date constant differs; the reviewed platform contract is handled explicitly. Original keys survive on native.
- Stored BP5S IHB/HSD fields are separate from live AHR/HSD fields. Unestablished quality/clinical meanings are not inferred.
- SDK-native numbers are already JavaScript numbers; the bridge cannot recover precision lost inside a native SDK. It does not claim lossless wire decoding or raw firmware packets.

Read a single PO3 packet when correlating oxygen, pulse and PPG. Successive getters consume successive events; they are not three cached views of one sample. One active common consumer owns the source at a time. Connect a processing worker explicitly if desired, and supply a verified rate/scale before interpreting raw waveform values.

## Setup,measurement,history and observation

Setup authorizes and prepares the host, checks the native module contract, subscribes, queries the selected module's connected-device list, then connects and waits for the matching native connection event. It does **not** scan or start measurement. The first measurement getter installs its reader before calling `begin()`, so synchronous native replies can be delivered safely.

A connection selects one workflow:

- **measurement** (default):first measurement getter submits startMeasure, or HS2 measureOnline. Later calls return a repeated submission receipt rather than secretly beginning a second acquisition. Stream the current acquisition or disconnect/restart for a fresh workflow.
- **history**:requires `acknowledgeHistorySideEffects:true`. The first model getter submits the selected history method once and returns history/history-empty packets. Native completion hints are retained; no complete archive, durable transfer or ordered chronology is inferred.
- **observe**:common readers start no measurement. Use safe native commands after installing an event reader when explicitly collecting diagnostics or controlling the selected device.

`getEvents()` / `stream('events')` is passive in every workflow. It exposes native log/status/battery/history events without starting acquisition. A native command receipt is `{ operation,submitted:true,acknowledged:false,repeated }`:returning from a void SDK method is not a device acknowledgement. Do not treat it as proof of measurement success, history completion or clock synchronization.

```js
const scaleDefinition = iHealthSdkDevice('HS2', {
  runtime,
  deviceId,
  authorize,
  scale: { unit: nativeUnitCode, deviceUserId: nativeDeviceSlot },
});
const historyDefinition = iHealthSdkDevice('PO3', {
  runtime,
  deviceId,
  authorize,
  workflow: 'history',
  acknowledgeHistorySideEffects: true,
});
```

HS2 unit/slot values are deliberate native codes; there is no implicit zero/default or host-user mapping. Confirm them against your installed SDK/platform. The reviewed iOS source distinguishes its unit codes; the adapter forwards exactly what you select.

History methods may have SDK/platform side effects. The reviewed PO3 iOS getHistoryData also invokes device-time synchronization. Its iOS getBattery does so too, and therefore requires an explicit `getBattery({ acknowledgeClockSync:true })` through this safe connection. The bridge itself does not dispatch history deletion or speculative time writes. Underlying vendor SDK/firmware behavior is outside the independent JS layer:history acknowledgement does not mean the native backend is read-only.

## Native tools and unique SDK APIs

`device.api.connection()` exposes:

- model, source, workflow, closed and the copied native profile constants;
- startMeasurement, begin, getBattery, getDeviceInfo and close;
- only the additional safe helpers declared for the chosen model in the matrix;
- `.native`:the actual host native device module, with the selected v2 methods and expected signatures/JSDoc.

`getDeviceInfo()` wraps the selected-ID native IDPS callback with host authorization, timeout, copy bounds and serial matching when reported. Native spellings such as protocolstring, accessoryname, firmwareversion, hardwareversion, modenumber, manufacture and platform-specific serialNumber/serialnumber remain unchanged. Reported metadata is not independent hardware attestation. Portraits, cloud credentials or other users are not fetched by this operation.

BP5S native methods include deleteData and enbleOffline; these are available only as explicitly called native tools and are never invoked by the streamlined workflow. Direct `.native` calls bypass safe command serialization, policy and teardown tracking. Keep them under the same host owner and avoid interleaving them with common reads. No `.specific` property or earlier disConnect/startMeasure alias set is added.

## Ownership,backpressure and cleanup

The selected iOS bridges emit some events without mac/type, and connected-list replies have no transaction ID. This baseline intentionally permits **one health-codec session per actual SDK manager object**. It rejects a nonempty selected-module connection preflight rather than adopting/disconnecting another app's device. A foreign tagged event is ignored; an unexpected same-model external connection closes the owned session to protect untagged routing. Do not run external competing acquisitions on that manager. Broader concurrent-device support is a separate platform/model acceptance task.

Closure stops delivery immediately. An unfinished submitted BP measurement receives its native stop command before disconnect. The adapter waits for selected connection-terminal/disconnect acknowledgement, settlement of tracked calls, and a final selected-module connection snapshot. Late connects are disconnected. Cleanup uses at most two final snapshots; it is not a polling loop.

`close()` returns `{ forced:false }` after acknowledged cleanup or `{ forced:true }` when the configured caller wait expires. Forced closure retains the manager lease and cleanup listeners until late operations/acknowledgements settle; it never silently hands an uncertain native session to another user. Missing callbacks can leave that runtime quarantined, requiring the native runtime to be recovered/restarted. The common `disconnect()` awaits cleanup but does not fabricate its own native acknowledgement.

Defaults:15-second operation deadline, 2-second close wait, 16 pending packets including the in-flight callback, 1 MiB pending retained estimate, 256 KiB copied native-event estimate and 1000 history records. Options have explicit finite upper bounds. Copy traversal is bounded by depth 16 and 65536 nodes. Field/action dispatch tables are compiled once per session. Numeric arrays are copied once as part of the native event; projections retain those owned samples without another waveform copy. History projection overhead is included conservatively in retained estimates.

Promises returned from native callbacks are awaited in order. Physical producers cannot be paused by that promise:overflow closes visibly. Common readers add the existing bounded callback bridge and do not retain idle packets (`bufferWhileIdle:false`). Native SDKs may build their own history batch before emitting it; JS bounds do not constrain that vendor allocation. No extra worker or timer is created for processing low-rate scalar fields. Native deadlines/cleanup timers exist only during a selected session.

The mobile native modules belong in their supported React Native runtime. A browser/Node process can consume forwarded common results through an explicit authorized [server/RPC bridge](../api/SERVER.md); this entry does not make mobile binaries loadable in an ordinary browser or desktop Node process. Optional worker hosts may implement the structural binding, with the same event/acknowledgement contract. Keep platform work under the host thread model.

## Scope and evidence

The selected local baseline is implemented, alongside [all documented user cloud reads](IHEALTH.md). SDK v2 BP3L, BP5S, HS2 and PO3 are explicit contracts, not aliases for BP5/BP7/KN550, HS2S/HS4/HS6, PO1, glucose meters, thermometers, trackers or ECG devices. More SDK models and proprietary direct BLE codecs remain follow-ups. Android licensing, actual native builds, real firmware/device behavior, SDK event constants/bonding, throughput and mobile recovery acceptance remain priority 1.

Source:[current vendor SDK repository at the reviewed commit](https://github.com/MyVitals/iHealth-rn-sdk/tree/2bd39df24f0572ba849f53d4f51e47e2a17f1970), [current native SDK quickstart](https://chenxuewei-ihealth.github.io/ihealthlabs-sdk-docs/docs/react-native/quickstart/), [BP3L docs](https://chenxuewei-ihealth.github.io/ihealthlabs-sdk-docs/docs/react-native/blood_pressure/bp3l/), [HS2 docs](https://chenxuewei-ihealth.github.io/ihealthlabs-sdk-docs/docs/react-native/scale/hs2/), [PO3 docs](https://chenxuewei-ihealth.github.io/ihealthlabs-sdk-docs/docs/react-native/blood_oxygen/po3/). Platform bridge source takes precedence over stale/incomplete examples. Reviewed native command spellings, event channels, empty Android snapshots, iOS untagged events and clock side effects are recorded in [coverage](../../evidence/coverage/ihealth-coverage.json). No vendor source/binary, React Native dependency, license or credential is redistributed.

Validation:25 focused native tests and 43 relevant shared checks, plus strict public consumer hints. Tests cover all four model/platform bindings using synthetic native calls, common workflows, raw samples/history/metadata, authorization, ownership, overflow, errors, late connection/submission and forced-close quarantine. They do not load React Native or a vendor SDK, build a phone app, or use physical hardware. The native call/event contract is exercised through the production JS runtime helper; platform/account acceptance remains explicitly unverified.

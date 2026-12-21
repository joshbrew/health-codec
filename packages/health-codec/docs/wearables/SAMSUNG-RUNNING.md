# Samsung running exercise and final audit

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [A small device-specific entry](#a-small-device-specific-entry)
- [Request and response contract](#request-and-response-contract)
- [Replay,finalization and resource ownership](#replayfinalization-and-resource-ownership)
- [Browser,Node and sharing boundaries](#browsernode-and-sharing-boundaries)
- [Evidence and remaining gates](#evidence-and-remaining-gates)

</details>
<!-- end guide navigation -->

Samsung's selected public software scope is audited3/3. The [phone-store source](SAMSUNG-SOURCE.md) and [live profiles](SAMSUNG-LIVE.md) now include a separate, explicit host-fed running workflow. All 12 documented Sensor SDK tracker types have configured software routes. This does not establish proprietary SDK binary compatibility, physical watch acceptance or direct phone Data SDK support. Those remain separate gates.

## A small device-specific entry

```js
import { createHealthApi } from 'health-codec/api';
import {
  createWearClient,
  samsungRunningDevice,
} from 'health-codec/local/samsung/running';

// bridge is the optional phone companion or another explicitly supplied WearBridge.
const watch = createHealthApi({
  watch: samsungRunningDevice(createWearClient(bridge)),
}).device('watch');
await watch.start({
  nodeId,
  source,
  samsungUserProfile: {
    heightCm: 172.5,
    weightKg: 65.25,
    age: 30,
    gender: 0,
  },
});

try {
  await startChosenRunningSource(); // application-owned Health Services/other cadence source
  await watch.command('beginRunning');
  for await (const chunk of watchEpochCadence) {
    await watch.command('feedCadence', chunk);
  }
  await watch.command('finishRunning');
  await stopChosenRunningSource();
  await save(await watch.getActivity({ signal }));
} finally {
  await stopChosenRunningSource(); // host cleanup should be idempotent
  await watch.disconnect();
}
```

The two source functions, iterator, persistence and selected identities above belong to the application. This library does not start/install Health Services, run GPS, manufacture cadence, make a cloud account or upload health data. Choose an advertised/permitted watch tracker, keep the watch companion foreground/armed, and supply the same explicit profile units/enums described in [the live guide](SAMSUNG-LIVE.md). This factory selects only `samsung.sweat-loss`; it rejects an attempted stream override.

During running, serialize feeds/reads through one coordinator and send a feed or explicit native `watch.api.connection().read()` less than five seconds apart to maintain the watch lease. A cadence source may batch or pause:the application must service that lease or deliberately abort. Do not run the common getter's polling loop concurrently with cadence commands. Call `getActivity()` after finishing; it then pulls once per second by default until a final result or the bounded session ends. No timer remains while there is no consumer. Poll intervals remain configurable.

## Request and response contract

| Operation | Input | Output/meaning |
| --- | --- | --- |
| `start(setup)` | Selected `nodeId`, source identity and four explicit profile fields | Attach listener only; no running exercise is silently started |
| `command('beginRunning')` | No measurement data; host has already started its running source | SDK START receipt; not a Health Services startup receipt |
| `command('feedCadence',chunk)` | `{clock:'watch-system-epoch-ms',values:number[],timestampsEpochMs:bigint[]}` | Up to 200 finite nonnegative native float values and exact nondecreasing epoch-ms timestamps; zeros/duplicates retained |
| `command('finishRunning')` | No measurement data | SDK STOP receipt; listener stays attached for the result |
| `getActivity()` / `stream('activity')` | Optional common read/cancellation controls | Typed `WearSweatBatch`:one `sweatLoss` Float64Array channel in mL, original SDK clock/timestamps, STATUS and source/loss counters |
| `command('retryExercise')` | No replacement payload | Replays only the last unresolved immutable request at its original command index |
| `disconnect()` | No replacement setup | Abort/release, not a promise to receive a final result |

Successful common command results contain `data:{commandIndex,phase,watchEpochMs}`. `watchEpochMs` is a bigint wall-clock sample taken on the watch after the SDK call. It is not the exact native start instant, an elapsed-clock conversion or a network synchronization guarantee. The application's cadence source must explicitly map its own timestamps to watch epoch milliseconds. Samsung separately validates exercise timestamps. Earlier-than-start, backwards, oversized or malformed feeds reject without being silently sorted, truncated or interpolated.

`watch.api.connection().exercise` exposes the same typed native `beginRunning`, feed, finish and unresolved-request retry operations. Its phase is prepared, running, finishing, result-ready or closed. Cadence values cross the native boundary as the SDK's float32 inputs; no clipping or interpolation is applied. The generic Wear client exposes exercise tools only on a selected exclusive sweat-loss session. Other profiles retain their own capabilities.

`WearSweatBatch` keeps the original native prediction and STATUS. A nonzero status, including combined positive bit flags, is not converted into a successful zero measurement or discarded. Missing values/status remain explicitly missing. Samsung describes duration, distance/energy, cadence and signal-quality eligibility conditions; inspect the native status using its reference rather than assuming every run produces a valid prediction. This result is not water intake or a replacement for the Health Connect BMR/energy record types.

## Replay,finalization and resource ownership

The watch caches one bounded exercise request/receipt. A lost response can replay that identical request/index without repeating SDK START, cadence or STOP. Changed bodies at an old index, skipped indices, another phone or another session are rejected. JavaScript snapshots cadence arrays before dispatch and never advances its command index after an unvalidated receipt. A pending ambiguous command must be resolved before sending a different one. This is replay protection at this session boundary, not a claim of transactional behavior inside Samsung's SDK.

Confirmed validation rejection leaves the exercise available for a corrected request at the same index. An exception from a dispatched SDK operation fails the owned session and starts cleanup; an ambiguous SDK STOP is not repeatedly issued. The final listener remains alive after successful finish. Read and persist the final batch, then disconnect. Cancellation, disarm, expiry or disconnect aborts and may discard an undelivered final result; there is no hidden result cache or background recorder.

The existing five-second lease and ten-minute foreground ceiling remain. Finishing adds a hard 30-second final-result wait, without extending that overall ceiling. Cadence feeds may refresh the lease; duplicate receipt replay does not extend it. Up to 200 points are passed in one call, with a16 KB phone/watch request bound and 14 KB exercise-body bound. Native callback/queue/returned-batch bounds remain unchanged. No per-point Handler task, JS bridge message or extra DSP pass is introduced.

Failed unsets remain owned by the original phone/session and block restart. Failed service disconnect now retains the original service handle and blocks replacement until an actual disconnect retry succeeds. Stop/disconnect results are explicit; unreachable or failing proprietary services cannot be declared released merely because JavaScript delivery is closed. The host still owns cleanup of its separate running/cadence source.

## Browser,Node and sharing boundaries

The selected browser graph is 29,727 bytes and contains only the Samsung running entry, the Wear client and common API. It includes no phone-store history, other device profile, Capacitor runtime, Samsung binary or Health Services backend. Import the native companion separately only when needed. Native tracking remains on the watch/host; browser workers can handle the bridge data and application processing.

For HTTP/socket hosts, pin the device/source/profile/resource in the server registry and explicitly grant only intended commands, for example `commands:['beginRunning','feedCadence','finishRunning']`. The existing server denies commands by default. A valid token does not authorize an unlisted command; caller-supplied setup must not replace host device selection. The focused server proof checks401 without credentials and a forbidden ungranted retry command before the granted workflow. No sharing permissions or user identity are inferred from a nearby watch or publisher.

## Evidence and remaining gates

Twelve new JavaScript checks and ten new native checks bring the focused affected pass to 110:73 JavaScript and 37 emulator checks. Positive/negative consumers cover setup, commands, bigint input, native milliliter/status output, streams and `.api` hints. Independent structural SDK doubles exercise the actual reflection adapter and queue/serializer; the exported final-result fixture passes a real browser worker, authenticated acquisition-worker HTTP and an isolated offline core-only package. These are synthetic sensor values, not an actual Samsung SDK binary or physical run. See [the final audit](../../evidence/audits/samsung-final-audit.json).

Samsung's proprietary AAR/service/model/firmware/permissions, paired transport/battery/throughput and physical measurements remain priority 1, last. The separate direct phone Data SDK remains approval/runtime gated. Automatic Health Services lifecycle/cadence acquisition is not included; the host-fed interface is explicit and does not force that backend. No Galaxy Ring BLE/raw PPG access is inferred from this Watch workflow. The selected software review is complete; the overall Samsung target remains partial/gated and the queue advances to Zepp/Amazfit/Helio.

Primary contracts: [running workflow and final listener](https://developer.samsung.com/health/sensor/guide/tracking-sweat-loss.html), [native methods and 200-point bound](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/HealthTracker.html), [native cadence enum](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/data/DataType.html), [sweat prediction and original status](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/data/ValueKey.SweatLossSet.html).

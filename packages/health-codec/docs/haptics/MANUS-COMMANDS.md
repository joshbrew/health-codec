# MANUS JavaScript finite commands

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Native host contract](#native-host-contract)
- [Ordering and replay](#ordering-and-replay)
- [Bounds and results](#bounds-and-results)
- [Validation and remaining work](#validation-and-remaining-work)

</details>
<!-- end guide navigation -->

Priority 10, MANUS source stages1–4 are implemented. The common JavaScript data and finite command bridges are implemented; the [optional stock native gateway](MANUS-GATEWAY.md) is implemented. Use the stock process host or an application-specific host. No SDK/addon/server is installed by core imports. Real SDK/model/firmware/platform acceptance remains priority 1, last.

```ts
import { createHealthApi } from 'health-codec/api';
import { manusDevice } from 'health-codec/local/manus';
import type { ManusHost } from 'health-codec/local/manus';

declare const host: ManusHost; // your explicit bridge to the optional native Service
const api = createHealthApi({
  hands: manusDevice({ host, expectedSdkVersion: '3.2.1' }),
});
const hands = await api
  .device('hands')
  .start({ gloves: [{ id: 42, familyType: 9, side: 1 }] });
const cue = await hands.command('output', {
  gloveId: 42,
  holdMs: 120,
  powers: [0.1, 0.2, 0, 0, 0], // thumb,index,middle,ring,pinky
});
const status = await hands.command('outputStatus');
const stopped = await hands.command('stop', { gloveId: 42 });
// Inspect result.status,then native data.accepted/outcome/quarantined.
await api.close();
```

Those IDs are examples; use the exact selected glove identity from your authorized native setup. A read-only host returns unsupported for these commands. Core does not infer permission from a model name or `isHaptics`. See [native policy/timing](MANUS-HAPTICS.md) and [data setup](MANUS-DEVICE.md).

## Native host contract

An output-enabled `ManusHost` supplies `haptics:{output,stop,status}`. `open()` must report the matching `haptics` configuration:

```ts
const example = {
  sessionId: 17, // must equal open().connection.sessionId
  maxHoldMs: 1000,
  maxPower: 0.5,
  gloves: [{ id: 42, familyType: 9, side: 1, dongleID: 7, netDeviceID: 5 }],
};
```

This is the host's immutable native `HapticsPolicy`, not an inferred capability or consent result. Limits and allowlist must match the native owner. The bridge verifies policy/session/selected-glove association during startup. A policy can cover additional endpoint gloves; commands only target the selected authorized intersection. `outputStatus` returns the full configured policy's native status, including unselected policy gloves, without attributing them to the selected data stream.

| Host method | Required native mapping |
| --- | --- |
| `haptics.output(request,context)` | Verify `context.sessionId`; map `context.intent` to `CallOptions.commandIntent`, remaining `context.timeoutMs` to an elapsed-time-adjusted native call deadline, and cancellation to the native call token/owned cleanup. Submit `Service.vibrate` once. |
| `haptics.stop(gloveId,{sessionId,intent})` | Verify the exact context; call `Service.stop(gloveId,intent)` through its reserved lane. No cancelled caller signal is passed to cleanup. |
| `haptics.status(context)` | Verify the context; call `Service.outputStatus` and return its actual checked status. Do not read/filter the sensor queue. |
| `close()` | Call the same native context's reserved terminal lane and retain its `Closed.haptics` receipt. A lost transport/parent must still arrange native cleanup. |

Methods return decoded canonical wire DTOs; the common bridge validates them again. Native session/glove IDs are routing/attribution fields, not authenticated patient identity or physical ownership. Transport authentication, authorization and elapsed transmission/queue time remain host responsibilities. A relative response budget is not an assertion that separate process clocks are synchronized. Neither JavaScript nor an HTTP timeout can preempt a blocked vendor function.

## Ordering and replay

The JavaScript bridge assigns strictly increasing uint64 `intent` values per glove. The native Service compares them **before** queue submission. A stop received first rejects any older output that arrives later; stops also invalidate older already-queued/in-preflight cues. Repeating an identical stop intent returns its retained shared result, including after completion, while it remains that glove's latest intent. An older stop cannot cancel a newer cue. Positive output intents are not automatically replayed.

For local C++ callers, omitting an intent assigns the next native value. A remote/application bridge must forward its explicit intent unchanged. Use one intent authority per glove/lifetime; mixing independent raw-native and common controllers without coordination can produce stale-intent errors. A new wrapper object is not a new SDK lifetime or recovery proof.

Only classify native queue-busy or stale-intent failures with exported `ManusHostCommandError('busy'|'superseded')`. Busy must mean no positive dispatch occurred. Other SDK/source failures reject normally and trigger owned cleanup. Stale-intent errors are nonterminal only when this bridge actually issued a superseding stop; unsolicited supersession is a source/ownership inconsistency. Do not relabel a native write failure as busy to suppress cleanup.

## Bounds and results

`output` requires one selected, authorized haptic glove, a positive integer hold within the host limit, and exactly five finite powers within0..the native limit. Powers are explicitly converted to native float32; all-zero/underflow-to-zero output rejects in favor of the canonical stop command. Receipts must report the same glove and exact dispatched powers, a newer cue ID, and a scoped earlier cue for any replacement. Native expiry remains in its own monotonic clock domain.

At most one output per glove and one status request are pending in JavaScript. Distinct gloves can dispatch concurrently and receive replies out of order. Sensor reads have an independent bounded path. There is no JavaScript actuator timer, control polling loop or unbounded command queue. Stop bypasses pending output/read work and coalesces per glove. Once dispatched, it continues after caller cancellation. A pending stop blocks a new output for that glove until its result is checked.

Response waits use `requestTimeoutMs`; stop/cleanup waits use `closeTimeoutMs`. Monotonic checks run before dispatch and before delivery as well as using timeout callbacks, so a delayed event loop cannot admit already-expired queued microtasks. Invalid/pre-aborted requests are inert. In-flight cancellation, deadline, bad receipts or source failures close the exact context and reject late success; they never replay a positive command.

Each command request also accepts an optional `signal:AbortSignal`. It is combined with coordinator/lifetime cancellation and remains local; the native host gets the combined signal in its context. A pre-aborted stop is inert, while a stop already dispatched continues its cleanup even if the caller later aborts.

`sdk-zero-dispatched` means SDK progress, not physical confirmation. An `unconfirmed` stop remains returned and cached in `.api.lastStopResults`, then ends this context. Quarantined native status likewise remains returned and initiates cleanup. A later cleanup receipt cannot erase reported quarantine:contradictory/missing native haptic cleanup becomes explicitly unconfirmed. `.api.lastCloseResult` retains the final checked cleanup state. Both cached surfaces are bounded source observations, not fresh actuator state probes.

The common command's outer `status:'ok'` means its typed native result was delivered; inspect `data.outcome`/`data.quarantined` as applicable. Native receipts always retain `physicalConfirmation:'not-reported'`. Access to trusted `.api.native` remains available, but native extensions must respect callback/exclusivity/finite-ownership rules and coordinate with this bridge.

## Validation and remaining work

Focused checks cover the common workflow, read-only support, request/policy/identity validation, concurrent reads/gloves, out-of-order responses, coalesced noncancelled stops, reordered ingress, cancellation, deadline checks, uncertain receipts and quarantine. Native tests exercise the actual ingress-intent gate against pinned headers using simulated SDK dispatch. The offline core-only proof runs data and command workflows in direct Node and a real module worker. No vendor runtime/hardware is used.

Stage 3 is implemented, including the [stock native gateway](MANUS-GATEWAY.md). Stage 4 source/ownership/server/browser/package review is complete; wearable source completions are 4/9. Runtime/hardware acceptance remains priority 1, last.

# MANUS native finite haptics

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Explicit host setup](#explicit-host-setup)
- [Identity and finite ownership](#identity-and-finite-ownership)
- [Stops,queues and cancellation](#stopsqueues-and-cancellation)
- [Receipts and uncertainty](#receipts-and-uncertainty)
- [Remaining stage3 work](#remaining-stage3-work)

</details>
<!-- end guide navigation -->

Priority 10, MANUS source stages1–4 are implemented. The **native finite-output owner and typed receipts** are implemented in the separate source-only `health-codec-manus` package. The [JavaScript command bridge](MANUS-COMMANDS.md) is implemented; the [stock native gateway](MANUS-GATEWAY.md) is implemented. No vendor runtime or hardware acceptance is claimed.

The pinned SDK3.2.1 glove call accepts five persistent vibration powers in thumb/index/middle/ring/pinky order. Changing/stopping requires another call; the API supplies no hardware duration argument. This owner pairs each positive dispatch with a native monotonic deadline and scoped zero write. See the [official haptics contract](https://docs.manus-meta.com/3.2.0/Plugins/SDK/C%2B%2B/SDK%20Client/#haptics) and the exact source hashes in the integration's `source.json`.

## Explicit host setup

Add a policy **before** constructing `SdkBackend`. Keep the existing explicit SDK mode, coordinate/version/host setup from [MANUS-NATIVE.md](MANUS-NATIVE.md):

```cpp
HapticsPolicy policy;
policy.exclusiveActuators = true; // host enforces control ownership outside this library
policy.maxHoldMs = 1000;
policy.maxPower = 0.5f;
policy.gloves = {{42, 7, 5, DeviceFamilyType_MetagloveProHaptics, Side_Left}};
// Exact native id,dongleID,netDeviceID,familyType,side from your authorized setup.
options.haptics = policy;

auto backend = std::make_shared<SdkBackend>(linkedSdkApi(), options, records);
Service owner(backend, records);
owner.initialize().get();
owner.connect(chosenHost).get(); // explicit app-selected Remote host;Integrated uses nullopt

auto cue = owner.vibrate({42, 120, {0.1f, 0.2f, 0, 0, 0}}).get();
// Native expiry continues if JavaScript/application callbacks pause.
auto status = owner.outputStatus().get();
auto stopped = owner.stop(42).get(); // optional early stop;has a reserved queue lane
auto cleanup = owner.close().get();
```

These IDs are fixture examples, not discovery or hardware/model promises. SDK IDs, patient attribution and physical actuator ownership remain distinct. `exclusiveSdk` still covers process-wide SDK context ownership; `exclusiveActuators` is a separate host attestation about these outputs. Neither is an OS/distributed lock against another Core client or manual control. Core imports do not install/load this backend, an SDK, an addon or a server. The generic C++ owner builds without SDK headers; only the explicitly selected SDK binding needs the application's authorized headers/library.

No haptic policy means no managed output support. Merely seeing `isHaptics`, subscribing to a stream, initializing the SDK or connecting does not send a positive/zero command. There are 1..32 distinct authorized gloves. Host `maxHoldMs` is 1..10000; each request must be1..that limit. Host `maxPower` must be finite, greater than 0 and at most 1; all five request powers must be finite0..that limit, with at least one positive value. All-zero output requests reject:use `stop` as the one canonical stop operation.

## Identity and finite ownership

Before a positive write, the owner reads `CoreSdk_GetDataForGlove_UsingGloveId` on its SDK-control worker. Native id, family, side, dongle/net-device identity must match the immutable allowlist; the glove must report haptics and not be excluded. Full named fields/strings are validated. The first positive preflight also binds hardware/firmware versions, class, pairing state and native firmware timestamp. Subsequent writes/stops must match that binding; there is no implicit identity replacement/rebinding.

Each cue retains ownership **before** entering the positive SDK call, so a thrown/failing call can still require a scoped rollback stop. Cue IDs are monotonic native uint64 values, currently bounded to 2^53−1; wire/types preserve them as bigint. The successful receipt includes the actual dispatched native float32 powers and monotonic expiry. No physical unit, force measurement or acknowledgment is invented.

Expiry starts at submission to Service, not when a delayed SDK job happens to run, and cannot extend past that call's expiry. A queued/preflight cue that runs out of time sends no positive output. If a blocking native dispatch returns after its deadline, the owner immediately attempts its zero and reports a deadline failure. Replacing a running cue first stops the previous cue; only a checked successful zero permits the new positive dispatch. Multiple authorized gloves may have separate finite holds in the same SDK context.

The worker waits on a condition variable until the earliest active expiry. There is no periodic idle poll or extra watchdog thread. Ordinary initialize/discover/connect/native-extension jobs reject busy while output is active; they cannot be queued ahead of a hold's stop. Managed output/status jobs and the stop lane remain available. SDK callbacks still copy their selected data independently, and the reader waits on its own caller/transport thread.

## Stops,queues and cancellation

`Service.stop(id)` uses a reserved lane with at most 32 pending glove keys, coalescing pending calls for the same glove into one shared result. It does not require ordinary queue capacity. A stop invalidates older queued/in-preflight cues for that glove; those reject `superseded` before entering a new positive write. Later explicitly submitted cues are new requests. Different gloves' pending cues are not invalidated. Reentry on the owner thread rejects busy, including when an equivalent stop is already pending.

Stop is cleanup work and is not cancelled when its caller loses interest. `CallOptions.cancelled` guards pending/in-flight **dispatch**, not a subscription to cancel a cue after its accepted result; call `stop` or `close` to cancel an accepted hold early. The deadline always remains native-owned. Native transports must map caller loss/cancellation to this reserved stop/close lane; dropping an HTTP promise cannot stop hardware by itself.

Only an active cue owned by this context is zeroed. An idle stop returns `idle`, with no SDK call and no claim that somebody else's output stopped. An owned stop verifies current identity again before attempting zero. Unknown/different/reassigned devices are not zeroed through a reused numeric ID. Identity lookup and SDK write are separate vendor operations, so the library cannot make them physically atomic.

Close revokes new work and attempts owned zeros **before** waiting for callback drain. A slow callback collector therefore does not deliberately delay zero by the drain budget. Disconnect/shutdown still require callback draining and preserve their SDK statuses. A blocked vendor function, including the lookup/zero itself, can delay native timers and cleanup; the SDK provides no safe call preemption. These are software deadlines, not certified hard real-time or device TTL guarantees. Process supervision and real SDK/model/OS/firmware acceptance remain application responsibilities.

## Receipts and uncertainty

| Result | Meaning |
| --- | --- |
| accepted native vibration receipt | SDK positive write returned success before the local deadline; native hold is owned. Not physical confirmation. |
| `sdk-zero-dispatched` | Identity lookup and zero call returned SDK success. Not a motor/physical stop observation. |
| `idle` | This context had no active cue for that authorized glove; no zero was sent. |
| `unconfirmed` | Lookup/identity/connection/zero call could not establish the local stop result. Native codes/progress are retained. |

Stop receipts keep glove/cue identity, reason, lookup/zero SDK codes, attempt flags and `physicalConfirmation:'not-reported'`. `outputStatus` contains active cues and at most one last real stop per authorized glove; idle calls do not overwrite that record. A failed stop keeps the unresolved active cue marked uncertain and sets sticky quarantine. New positives are rejected, the session ends, and close does not blindly retry the uncertain write or retarget a different glove. A failed positive dispatch also quarantines the context, even if its best-effort rollback zero returns success.

`Closed.haptics` retains the final status when haptics were configured. Quarantine/unresolved cleanup forces `Closed.forced:true`. A fresh wrapper/process does not constitute recovery evidence; the host's external ownership/recovery gate must resolve uncertainty. No automatic retry, reconnect, global actuator reset, pairing, calibration, firmware/license write or recovery side effect is introduced.

The existing `health-codec/rpc/wire` v1 format carries these receipts. Core exports `ManusVibrationReceipt`, `ManusStopReceipt`, `ManusHapticsStatus` and their `decodeManus...` readers. The close reader checks nested haptic status and rejects clean-cleanup claims with unresolved outputs. All readers are pure, bounded own-data DTO validation; they open no SDK/transport and execute no output. Native clocks/bigints, float values and unknown extensions remain owned source data.

## Remaining stage3 work

- ✅ Selected common JavaScript data/native record bridge.
- ✅ Native finite output, scope/timer/queue/stop ownership and typed receipts.
- ✅ JavaScript output/stop/status command bridge over an app-owned native host.
- ✅ Optional stock native gateway.
- ✅ Stage 4 source/ownership/server/browser/package review.

Validation compiles against pinned real SDK headers with simulated dispatch. It covers finite expiry, replacement, multiple gloves, reserved/coalesced stops under queue pressure, stale/preflight supersession, late SDK returns, identity drift, source loss, callback drain, failed positive/zero calls and quarantine. Actual C++ success/failure receipts are encoded through canonical wire and decoded by the real JavaScript readers. No vendor runtime is linked/executed, no SDK is redistributed, and no real output is used.

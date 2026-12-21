# Android transport and selected source review

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

![Android](../../assets/icons/android-haptics.svg)

Android's six selected source stages are complete. UI feedback, direct vibration
and the motor manager use one private transport implementation with distinct
protocol channels. Import just the client and transport you need. Browser imports
have no Android SDK, native package or automatic backend installer.
Gradle/AAR/APK, Android runtime and physical phone/watch acceptance remain
priority 1, last.

~~~js
import { waitForAndroidActuatorHost } from 'health-codec/local/android-actuator-transport';
import {
  createAndroidVibratorBridge,
  androidVibratorDevice,
} from 'health-codec/local/android-vibrator';
import { createHealthApi } from 'health-codec/api';

// Install before the native page-finished/offer hook.
const host = await waitForAndroidActuatorHost(window, {
  protocol: 'vibrator',
});
const motor = createHealthApi({
  motor: androidVibratorDevice({
    bridge: createAndroidVibratorBridge(host),
  }),
}).device('motor');

try {
  await motor.start({}); // discover/own;does not vibrate
  await motor.command('play', {
    effect: { kind: 'one-shot', durationMs: 20, amplitude: -1 },
  });
} finally {
  await motor.disconnect(); // await native cancel/release acknowledgement
  host.close(); // release the transport separately
}
~~~

For a manager, select protocol vibrator-manager and import
createAndroidVibratorManagerBridge/androidVibratorManagerDevice from
health-codec/local/android-vibrator-manager. Play accepts
{combination:{kind:'all', effect}} or explicit parallel target effects. Existing
SDK/private target gates remain in the client and native session.
UI feedback retains installAndroidViewFeedbackBootstrap and its own
view-feedback channel; it does not acquire a motor or a cancellation API.

Use installAndroidActuatorBootstrap(window,{protocol, onHost, onError}) for a
persistent callback. onHost may be async. A callback failure closes that host,
reports the error and leaves the listener available for a fresh explicit native
offer. Pagehide/abort/close removes the listener and arm slot. Native lifecycle
loss closes the active client; no output is replayed. No idle polling, retry loop
or SDK download.

Concrete injected ports survive through .api.bridge.host.port; protocol literals,
MessagePort methods, native bridge extensions, query shapes and effect families
retain their type hints. Native extensions can still call withVibrator/withManager
on the same owner worker. These callbacks must not block or retain the SDK
target. Caller-injected transports remain supported.

## Wire and resource contract

| Boundary | UI feedback | Direct / manager |
| --- | --- | --- |
| Channel suffix after health-codec.android- | view-feedback | vibrator / vibrator-manager |
| Maximum UTF-16 units per frame | 8192 | 1048576 |
| Maximum JSON values / depth | 512 / 8 | 131072 / 64 |
| Ordinary credits / reserved close | 15 / 1 | 15 / 1 |
| Native heavy parsing | Small scalar input on main | Existing bounded actuator worker |
| Float / long transport | Strict safe JSON numbers | Finite IEEE754 SDK floats; nonfinite markers and unsafe-long decimal strings |

One concrete port is bound to one token and protocol, including its closed
tombstone. Duplicate/unknown reply IDs, wrong bindings, malformed/duplicate-key JSON,
bad Unicode and limit violations tear down that channel. Integer DTO fields
still require safe integers although native float32 values can exceed that
range. Native NaN/Infinity, genuine nulls, ordered frequency queries, omitted
unsupported preset duration, exact Duration nanoseconds and unsafe64-bit decimal
text remain intact.

Native headers use one canonical field order, positive monotonic IDs through
2147483647 and an explicit ready handshake. The native bootstrap arms the trusted
top frame before transferring a port to an exact allowlisted HTTP(S) origin.
No all-frame Java interface, wildcard origin, AndroidX dependency or navigation
delegate replacement is installed. Unexpected transferred ports are closed.
The 10s timer runs only during an armed handoff. Each native session has one
attached binding; detach it before rebinding.

Navigation, detach, focus loss and app-forwarded lifecycle/process loss revoke the
transport generation. A volatile scope is checked on the worker before capture
and before output. Actuator requests decode there; close stays small and eager so
its exact-session generation fence does not wait for a large decoder job.
Main-thread delivery owns WebMessagePort calls and channel state. The native
queue has 15 ordinary credits, one reserved close and one coalesced lifecycle slot.
Worker threads expire when idle.

The lifecycle/admission lock is never held during SDK/Binder output or trusted
SDK callbacks. Revocation therefore does not wait on a blocked SDK call.
An SDK call already entered cannot be forcibly preempted; the check-to-call
boundary is not atomic with Android. Cancellation and its acknowledgement run
after that call on the same worker. Failed cancellation retains the shared
direct/manager lease until successful exact cleanup; stale close cannot release
another owner. A transport close alone never proves motor cancellation,
completion, onset, synchronization or perceived output.

## Native setup and checks

The [native binding guide](../../../health-codec-android-haptics/ACTUATOR-WEBVIEW.md)
includes the app-owned source demo and lifecycle hooks. Compile with SDK37.2;
runtime floors remain26 for direct vibration, 31 for manager, 36 for envelopes and
3700002 for timeline/preset APIs. The library manifest is empty; the host actuator
app declares VIBRATE and supplies its native authorization policy.

Evidence is in [android-final-audit.json](../../evidence/audits/android-final-audit.json).
Focused checks cover real MessageChannel families, desktop Window/iframe
transfers, worker fixtures, strict installed consumer types, SDK37.2/D8 compilation
and core-only offline archive installation. Pure host-JVM preflight/header/
number/lease checks are distinct from actual worker scheduling tests using four
isolated handwritten ABI substitutes. Those never enter production compilation
or DEX. None executes Android or proves physical output. SDK archives, compiled
classes and DEX are excluded from both packages.

Remaining haptics source queue:Windows, Meta/OpenXR, then parent ownership/resource/
server review.

References:[WebMessagePort](https://developer.android.com/reference/android/webkit/WebMessagePort),
[WebView](https://developer.android.com/reference/android/webkit/WebView),
[VibratorManager](https://developer.android.com/reference/android/os/VibratorManager).

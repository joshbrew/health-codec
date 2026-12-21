# Android and Wear haptics

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

**Driver setup** · [Android/Wear Haptics](../../src/integrations/android-haptics/README.md)

**External resources** · [Android vibration API](https://developer.android.com/reference/android/view/HapticFeedbackConstants)
<!-- end guide navigation -->

Priority 10, Android selected source route **complete (6/6 stages)**; platform6/8. UI/frame feedback, direct/manager effects, envelopes/frequency/timelines and the [final shared transport/resource review](ANDROID-FINAL.md) are implemented. Native source and both app examples compile against SDK37.2/D8-min 26. Gradle/AAR/APK, Android runtime and physical output remain priority 1, last.

```js
import { createHealthApi } from 'health-codec/api';
import {
  createAndroidViewFeedbackBridge,
  androidViewFeedbackDevice,
} from 'health-codec/local/android-view-feedback';

// Your app-owned,authenticated native transport forwards to AndroidViewFeedbackSession.request.
// It resolves the native {ok,value}/{ok:false,error} envelope. No global bridge is installed.
const bridge = createAndroidViewFeedbackBridge(nativeTransport);
const view = createHealthApi({
  view: androidViewFeedbackDevice({ bridge }),
}).device('view');
await view.start({}); // owns a session;no cue or user-action authorization probe
const result = await view.command('play', { type: 'CONFIRM' });
if (result.status === 'ok') console.log(result.data.performed); // exact Android boolean
await view.disconnect();
```

`connectAndroidViewFeedback({bridge})` is the direct equivalent, with `.play()`, `.snapshot()`, `.profile()` and `.close()`. Common setup/profile/commands/disconnect match the other native feedback adapters. `.api.bridge` preserves the concrete injected bridge and its extensions. When using the envelope helper, `.api.bridge.host` preserves your concrete transport. `.api.opened` is the unedited native setup response; private session/capability snapshots cannot be redirected by editing that raw object. Registration and queries never dispatch feedback or consume host user-action authorization.

The 21 public `HapticFeedbackConstants` names are typed and SDK-gated. Their original names, integer IDs, minimum API levels and Android's own `KEYBOARD_TAP`/`KEYBOARD_PRESS` alias remain available through `androidViewFeedbackConstants`. `LONG_PRESS` is 0 and `NO_HAPTICS` is-1. Availability in the profile means the constant exists at that SDK level, not that a particular motor or effect is supported. Unsupported API levels fail without substituting another cue. The profile reports `platform:'android'` and the SDK's separate `watchDevice` feature; it does not infer Wear certification or a watch model. The same native View API can be used by a Wear app with a real attached app view.

Cue flags preserve native bits 0..3, including omitted versus explicitly supplied0. Bit1 ignores the View's feedback setting. Bit2 is Android's deprecated global-setting flag; newer Android restricts it to privileged apps. Every cue and flags combination passes a required native app authorization callback; these options neither grant privilege nor guarantee that settings are bypassed. The SDK return `performed:false`, including `NO_HAPTICS`, is valid raw data. It is not converted into an exception, completion, measured output or fabricated hardware-support verdict.

The Java host starts inactive. Wire activity/scene lifecycle with `setActive(true/false)` and invalidate on navigation/process loss/teardown. Output requires an attached, shown, visible, focused view plus host user-action authorization. Native request dispatch is main-thread bounded at 16 outstanding calls; bounded scalar request trees are copied before dispatch. Lifecycle invalidation bypasses those request credits and changes a generation so stale queued setup/play/snapshot work cannot run after resume. Exact session IDs prevent old close requests from releasing a newer owner. Native `withView` retains the full SDK view interface; its app-owned callback must preserve lifecycle and SDK policy.

Cues carry a receiver Unix-ms expiry derived from the request budget, and the host rechecks it immediately before SDK dispatch after app policy. Expired or over 60s future deadlines fail without retry. The optional `clock` defaults to `Date.now`; for a remote transport supply a clock compatible with the receiver explicitly. Setup/snapshot/receipts retain native `System.currentTimeMillis()` observations; snapshot separately exposes `SystemClock.elapsedRealtime()` milliseconds, including deep sleep. Neither is presented as physical cue onset, and no clock correction or UTC conversion is invented.

JavaScript reuses the canonical bounded discrete-cue owner:one outstanding operation, finite setup/request/close budgets, abort handling, late-open cleanup, idempotent close receipts and quarantine while native work or release remains unconfirmed. A dispatched View cue has no public cancellation/completion handle. Disconnect releases session ownership and reports `outputStop:'unsupported'`; there is deliberately no `.stop()` or invented `getEeg()` on this UI-feedback handle. No polling, automatic retries, SDK, AndroidX, Play Services, Capacitor or native backend is downloaded by the core import.

The optional [Java host guide](../../../health-codec-android-haptics/README.md) shows native lifecycle and transport binding. An injected transport remains supported; the optional [stock WebView bootstrap](ANDROID-WEBVIEW.md) now supplies concrete app/frame wiring. No unsafe all-frame `addJavascriptInterface` is automatically installed. Source/protocol/ownership evidence is in [android-haptics-audit.json](../../evidence/audits/android-haptics-audit.json) and [owned source metadata](../../src/integrations/android-haptics/source.json).

Remaining Android/Wear queue:

1. View feedback typed/native source and SDK compilation — implemented.
2. Explicit frame-scoped native transport and bootstrap example — implemented; Android runtime acceptance pending.
3. `Vibrator`:one-shot/waveform/predefined effects, primitive composition, capability/support queries, attributes and cancellation — implemented; see [direct actuator guide](ANDROID-VIBRATOR.md).
4. `VibratorManager`/`CombinedVibration`:reported vibrator IDs and synchronized targets — implemented; see [manager guide](ANDROID-VIBRATOR-MANAGER.md).
5. SDK36 envelopes/frequency and SDK37.2 timeline/preset APIs — implemented; see [envelope guide](ANDROID-ENVELOPES.md).
6. Android/Wear cross-route source/type/resource/package review and actuator frame transport — implemented; see [final contract](ANDROID-FINAL.md).

Primary references:[UI constants](https://developer.android.com/reference/android/view/HapticFeedbackConstants), [haptics API families](https://developer.android.com/develop/ui/views/haptics/haptics-apis), [Vibrator](https://developer.android.com/reference/android/os/Vibrator), [manager](https://developer.android.com/reference/android/os/VibratorManager), [effect APIs](https://developer.android.com/reference/android/os/VibrationEffect), [compile SDK/minor API configuration](https://developer.android.com/build). Follow each actuator route's own permission and background requirements when those routes are implemented; UI-feedback acceptance does not imply actuator/medical-device acceptance.

Current native source requires compile SDK37.2. The existing entries also expose [envelope/frequency and timeline/preset APIs](ANDROID-ENVELOPES.md); runtime gates remain explicit.

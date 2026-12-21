# Ultraleap common device workflow

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

`health-codec-node/ultraleap-haptics/device` provides the canonical `ultraleapHapticsDevice` factory over the optional SDK 4.1.1 Windows x64 HDK-REC192 [native owner](../../../health-codec-node/ULTRALEAP-HAPTICS.md). Registration is inert: it validates and snapshots only this device's configuration. `start()` starts its isolated native process. Python, the trusted compatible SDK library, adjacent dependencies and device access remain explicit external requirements; nothing is installed or downloaded automatically. STRATOS SDK 2 access remains separately gated.

```js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { ultraleapHapticsDevice } from 'health-codec-node/ultraleap-haptics/device';

const bytes = (text) => new TextEncoder().encode(text); // known ASCII identities only
const api = createHealthApi({
  haptics: ultraleapHapticsDevice({
    pythonExecutable: 'C:/Python311/python.exe',
    libraryPath: 'C:/approved-sdk/ulhaptics.dll', // actual compatible DLL path
    profile: 'ultraleap-haptics-4.1.1-windows-x64-hdk-rec192',
    selection: {
      kind: 'device',
      candidateIndex: 0,
      identifier: bytes('EXACT SDK IDENTIFIER'),
      modelName: bytes('HDK-REC192'),
      serialNumber: bytes('YOUR SERIAL'),
    },
    mode: 'nonemitting-monitor',
    historyMode: 'peek',
    historyCapacity: 256,
    onObservation: async (observation, { signal }) => {
      // Optional: await your storage/processing. Observe signal for cancellation.
      // observation.reading preserves the entire original native history response.
    },
  }),
});

try {
  const board = await api.start('haptics');
  const profile = await board.getProfile();
  const result = await board.getActivity();
  if (result.status === 'ok') {
    console.log(result.data.activity.points, result.raw.reading.raw);
  }
  await consumeHealthStream(board.stream('activity'), async (result) => {
    // Await downstream processing; false ends this stream and keeps setup alive.
    return false;
  });
  console.log(await board.command('status'));
  console.log(
    await board.api.connection().api.ulh_device_get_firmware_versions(),
  );
} finally {
  await api.close();
}
```

The candidate index and all three expected identity byte strings are required for physical selection. Identity is available only after opening that candidate and is checked before telemetry. Opaque non-UTF-8 bytes must be supplied directly as `Uint8Array`. There is no open-all search or absent-device fallback. An SDK mock instead requires an explicit `selection: {kind: 'sdk-mock', modelName, serialNumber}` and remains labeled as such. SDK identity checks are not independent physical acceptance.

## Calls, shapes and semantics

| Common call | Result | Native work |
| --- | --- | --- |
| `getActivity()` / `stream('activity')` | `{points: UltraleapHapticsTimedControlPoint[]}` plus the full native history in `raw.reading` | One bounded peek or consume read, as pinned in the factory |
| `getProfile()` | Owned startup metadata: identity/version, firmware, native frequency/maximum and selected history mode/capacity | None; no samples are collected at setup or replayed here |
| `command('status')` | Lifecycle, pinned selection/mode, observation/callback counters, native stats and cleanup snapshot | None; available while callback/stream credit is held and after unsolicited native exit |
| `api.connection()` | Full typed selected native connection, including its 20 `.api` methods | Explicit calls only; direct reads bypass common observers/counters |
| `disconnect()` / `api.close()` | Retires the owner and awaits actual process exit; uncertain cleanup rejects disconnect | Independent SDK inactivity, handle/list/context and process cleanup receipts |

Activity is rendering/mock telemetry, not pressure measurement, ultrasound imaging, sensed motion or physiology. A point contains `cp: {x,y,z,dx,dy,dz,intensity}`, native double `time`, and original 36-byte `raw`. No anatomical coordinate conversion, physiological sample clock, acoustic dose or measured output is inferred. SDK frequency stays uint32, including zero; native history maximum stays `bigint`. Firmware preserves all six records and padding. Other common sensor getters return `unsupported` without calling the SDK.

`data.activity.points` shares the original decoded `raw.reading.points`. Point raw views share one owned batch buffer; NaN payloads, negative zero, native geometry/time and written-count boundaries survive. There is no second normalization format or whole-payload callback copy. Fields are readonly in types; owned byte arrays are mutable, so copy before editing them.

The outer raw observation is `{sequence, metric: 'activity', activity, reading}`. Common `sequence` starts at 1. `reading.sequence` counts all native history calls, including direct `.api` calls, so the counters can differ. Neither is a source clock. The coordinator adds receipt time only.

`historyMode: 'peek'` preserves repeated SDK history. `consume` removes returned history. A successful zero-point native result is delivered as an explicit empty batch, including one observer invocation; it is not hidden behind retry polling, skipped or replaced with stale samples. The requested capacity is pinned at setup and remains independent of the SDK's maximum. Setup/profile/status never read, resize or clear history. Explicit history mutations remain available through the selected native `.api`, with their documented destructive effects.

## Streams, callbacks and ownership

One common reader owns credit through a pending getter, awaited observer or yielded stream result. The adapter does not prefetch, poll while idle, drain history or renew the native idle lease behind a paused consumer. A competing common reader receives `busy`. `consumeHealthStream` awaits its consumer; returning false or returning the iterator releases stream credit while leaving the device usable. Peek streams can repeat data, and fast consumers can repeatedly request empty data; applications should pace their requests/await work according to their own needs.

The optional `onObservation` runs once per requested batch, including empty batches, before delivery. Profile/status/setup and direct native calls invoke no observer. Status counts attempted observations separately from successful callbacks. Throwing or rejecting an observer retires the source, sanitizes application error text and preserves original native cleanup. There is no callback retry or queue.

Observers receive a session cancellation signal. Explicit disconnect, read abort, coordinator deadline, factory lifetime abort or unsolicited native exit cancels pending delivery. A callback that never settles cannot prevent native cleanup, but application tasks should observe the signal to stop their own work. Callbacks are application hooks, not SDK callbacks or a hard real-time emission loop. Native calls remain outside the JS event loop, and actual Node module workers can own the common workflow.

Factory options pin paths, profile, byte identity, explicit mock policy, history mode/capacity and native deadlines. `api.start('haptics', {signal})` adds only a startup signal, detached after readiness. Factory `signal` owns the full session; per-read cancellation retires the owner. Startup input cannot change device selection, history semantics, native paths or output mode.

`board.api.connection().api` preserves all selected native methods and precise response hints. Direct calls bypass common reader/observer credit; do not interleave them with a paused common iterator or callback. No arbitrary pointer/lifecycle, start/stop, JSON, primitive, tracker or emission executor is introduced. Status is the sole common command.

Original startup/read/close/unsolicited-exit receipts remain on `definition.api.lastCloseResult`. They are copied on access so callers cannot edit the saved evidence. SDK-reported inactivity, successful handle close, list-reference release, context exit and actual process exit remain separate facts. `physicalStopAcknowledged` stays false. A killed process or failed native cleanup cannot become successful common disconnect.

## Evidence and queue

35 focused common-workflow tests cover both history modes, explicit empty batches, maximum transfers, raw bytes, idle/no-prefetch behavior, callback/consumer credit, abort/deadlines, startup-only signals, SDK mock labeling, native failures, unsolicited exits and cleanup uncertainty. Two actual Node module workers and strict offline core+Node consumers exercise peek and consume without optional backend installs or workspace links. Tests use an original compiled synthetic C ABI library; no vendor SDK library, physical device or emission has been executed. The [browser-only contract/decoder entry](ULTRALEAP-HAPTICS.md) remains independent.

The [authenticated server workflow](ULTRALEAP-HAPTICS-SERVER.md) completes stage 4/4 for HDK-REC192 monitoring. STRATOS SDK 2 access and managed emission remain gated. Priority 1 tracks physical and vendor runtime acceptance.

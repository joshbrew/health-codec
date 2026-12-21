# Novint Falcon common device handle

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

`health-codec-node/novint-falcon/device` provides the canonical `novintFalconDevice` factory over either optional [native owner](../../../health-codec-node/NOVINT-FALCON.md). Register only this device if it is all your application needs. Registration validates and snapshots configuration without loading a library, spawning a process, reserving hardware or acquiring samples. `start()` performs the selected native setup. Python, compatible native libraries, drivers/permissions and preloaded firmware remain explicit external requirements; no backend or firmware is installed automatically.

```js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { novintFalconDevice } from 'health-codec-node/novint-falcon/device';

const api = createHealthApi({
  arm: novintFalconDevice({
    pythonExecutable: 'C:/Python311/python.exe',
    libraryPath: 'C:/trusted-ftdi/ftd2xx64.dll',
    backend: 'ftd2xx-windows-x64',
    firmware: 'preloaded',
    mode: 'zero-command-monitor',
    selection: { serialNumber: new TextEncoder().encode('YOUR_SERIAL') },
    onObservation: async (observation, { signal }) => {
      // Optional application hook. Await storage/processing and observe signal.
      // observation.reading preserves the selected backend's native data.
    },
  }),
});

try {
  const arm = await api.start('arm');
  const profile = await arm.getProfile();
  const activity = await arm.getActivity();
  if (activity.status === 'ok') {
    for (const frame of activity.data.activity.frames) {
      console.log(
        frame.encoders,
        frame.buttons,
        frame.homingMask,
        frame.raw,
      );
    }
    console.log(activity.raw.reading.raw); // D2XX chunks and native receipts
  }
  await consumeHealthStream(arm.stream('activity'), async (result) => {
    // Await your downstream consumer here. Returning false stops this stream.
    return false;
  });
  console.log(await arm.command('status'));
  console.log(await arm.api.connection().api.FT_GetDeviceInfo());
} finally {
  await api.close();
}
```

For libusb, use the same factory with `backend: 'libusb-1.0'`, an explicit compatible library/interpreter path and this backend's selection:

```js
const selection = {
  busNumber: 2,
  deviceAddress: 7,
  portNumbers: new Uint8Array([3, 1]),
  languageId: 0x0409,
  serialDescriptor: new Uint8Array([8, 3, 78, 0, 73, 0, 70, 0]),
};
```

Those USB values illustrate a test fixture. Use your device's actual physical path, supported LANGID and complete serial string descriptor. It includes length/type and raw UTF-16LE bytes, rather than D2XX's non-NUL serial string. The [native guide](../../../health-codec-node/NOVINT-FALCON.md#libusb-same-lifecycle-original-usb-data) explains selection, platform/library limits, driver ownership, finite timeouts and required endpoints. The backend literal selects precise hints for callbacks, profile, raw transfers, cleanup and native tools; it does not erase those differences into an untyped object.

## Available calls and exact results

| Common call | Result | Native work |
| --- | --- | --- |
| `getActivity()` / `stream('activity')` | `{frames: NovintFalconFrame[]}` | One explicit zero-command exchange; every validated response packet retained |
| `getProfile()` | Owned backend-specific startup metadata | None; includes the original startup liveness exchange |
| `command('status')` | Lifecycle, pinned selection, observation/callback counters, native stats and cleanup snapshot | None; available while read/callback credit is held |
| `api.connection()` | Full selected native connection and its native `.api` | Explicit tools only; direct reads bypass common callbacks/counters |
| `disconnect()` / `api.close()` | Retires the owned session and awaits actual native process exit | Attempts the backend's declared cleanup; uncertainty stays in `definition.api.lastCloseResult` |

Activity frames retain three signed 16-bit encoder counts, reported grip/button/homing bits, original status, opaque byte 14 and all 16 raw bytes. The format and source discrepancies are described in the [packet guide](NOVINT-FALCON.md). Counts are not transformed into Cartesian positions, forces, anatomical axes or calibrated physical units. This route advertises only activity/profile reads and activity streams. Other common getters return `unsupported`. A reported button bit does not create a timestamped event or edge; reported homing bits do not independently establish calibration acceptance.

The outer common result has `data.activity.frames` and `raw: {sequence, metric: 'activity', backend, activity, reading}`. `activity.frames` and `reading.frames` share the original decoded frame objects. The full native reading is retained: FTD2XX exposes original read chunks and native receipts; libusb exposes each USB transfer, FTDI status prefix, payload and signed transfer status. There is no whole-payload callback copy or parallel normalization format. Frame structures are readonly; owned `Uint8Array` buffers remain mutable, so copy before editing callback or raw bytes.

`sequence` counts common observations from 1. Native `exchange` starts at 1 for the mandatory startup exchange; the first common getter normally obtains exchange2. Direct native reads can create gaps in native exchange numbers without changing common callback counters. Neither counter is a hardware sample clock. The coordinator adds receipt time, not a fabricated device acquisition timestamp, sampling rate or sensor clock.

Startup performs exactly the native owner's declared liveness exchange and retains it in `getProfile().data.profile.startup`. The common layer does not replay it as a later reading, run a priming acquisition, invoke an observer for it or poll again when profile/status is requested. `getProfile()` returns an owned snapshot, so editing it cannot change native selection, cached startup evidence or a later setup. Firmware remains caller-preloaded and `firmwareIdentityVerified: false`.

## Callbacks, streams and cancellation

`onObservation` is optional and awaited exactly once per requested common batch, including a batch with multiple frames. Status shows the attempted observation count separately from successfully completed callbacks. The batch is delivered only after the observer succeeds. A thrown/rejected observer is sanitized as a callback failure, retires the native session and retains its cleanup receipt. There is no retry, stale-data success or background callback queue.

One common reader owns the session until its getter finishes or its stream iterator advances/returns. A held stream result or callback causes no prefetch, extra native read, heartbeat or idle polling. A competing common reader receives `busy`. Normal iterator return or `consumeHealthStream` returning false releases reader credit while keeping the native session available. The native idle lease still applies while a stream or callback is paused; the wrapper never extends it behind the consumer's back.

The observer receives a session-lifetime cancellation signal. Read abort, coordinator deadline, explicit disconnect, host-lifetime abort or unsolicited native exit cancels the pending delivery and closes its owner. A callback promise that never settles cannot prevent native cleanup; application work should still observe the signal to stop its own asynchronous tasks. This is an application callback, not a USB or servo-thread callback. Native handle calls remain on the isolated owner process's main thread; JavaScript workers can own the common API.

Factory options pin backend, native paths, identity, firmware/mode and bounded transfer/lifecycle budgets. `api.start('arm', {signal})` can supply a startup-only cancellation signal, which detaches after readiness. `options.signal` owns the whole session. Setup cannot replace native paths, identity or mode. Request/read cancellation is handled by the common coordinator. The sole common command is `status`; arbitrary actuator/control commands are not exposed.

Native tools are available under `arm.api.connection().api`: D2XX's `FT_GetDeviceInfo`/`FT_GetModemStatus`, or libusb's selected descriptor/configuration queries. They keep their original typed outputs. Direct native reads share IPC credit and bypass common observation/consumer credit: use them deliberately and do not interleave them with a paused common iterator or callback. No native writer, firmware loader or actuator loop is added by the common layer.

## Cleanup and validation boundary

The common layer preserves the backend's original cleanup report in `definition.api.lastCloseResult`, including failed startup, malformed replies, native errors, unsolicited lease expiry and watchdog termination. Returned reports are owned snapshots. `command('status')` exposes the last native state even after unsolicited exit. A forced/uncertain cleanup makes common disconnect reject rather than treating process death as a driver acknowledgement.

For D2XX, the report distinguishes the actual `FT_Close` status from zero-write completion. libusb distinguishes interface release from returning from its void close/context-exit functions, with `nativeCloseAcknowledged: false`. Both keep `physicalStopAcknowledged: false`; a completed zero write is not a physical motor-stop acknowledgement. Read the [native guide](../../../health-codec-node/NOVINT-FALCON.md) for all fields and limits. No automatic reconnection or output acceptance is implied.

45 focused common-workflow checks exercise both compiled synthetic native drivers, including setup/profile, every packet, paused consumers, awaited/throwing/unresolved observers, abort/deadline/lease, native APIs, configuration snapshots, failed startup/cleanup and actual Node workers. A strict offline packed core+Node consumer verifies both selected backends without workspace links or optional dependencies. Vendor libraries/drivers, firmware, physical devices, Linux/macOS runtime and throughput remain priority 1 acceptance, last. Authenticated server/resource ownership is now implemented in the selected software monitoring baseline 4/4.

The selected [server/ownership stage 4/4](NOVINT-FALCON-SERVER.md) is now implemented over this common handle:exact audience, pinned setup, mandatory resource aliases and retained uncertain-cleanup quarantine.

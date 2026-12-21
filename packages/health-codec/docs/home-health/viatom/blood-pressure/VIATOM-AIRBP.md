# Wellue/Viatom AirBP

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact common workflow](#compact-common-workflow)
- [Native API and exact output](#native-api-and-exact-output)
- [Framing, ownership and efficiency](#framing-ownership-and-efficiency)
- [Evidence, validation and limits](#evidence-validation-and-limits)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/airbp` implements the selected **plaintext SDK1.3.9 AirBP read-only sensor baseline**. The aggregate `health-codec/local/viatom` re-exports the same factory. [Owned sources](../../../../src/integrations/viatom/airbp/README.md), [remaining vendor queue](../VIATOM-SUPPORT.md).

AirBP shares service UUIDs with some cuffs but uses a different frame envelope and pushes pressure/state/result messages. Its commands04/08 are measurement/test controls; they are **not read-only live-data queries**. This implementation receives their pressure updates and never sends those controls. Setup reads INFO only; a user operates the cuff through its normal physical workflow. No automatic clock sync, measurement start/stop, deflation, configuration changes or background device polling occurs.

## Compact common workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomAirBpDevice } from 'health-codec/local/viatom/airbp';

const cuff = createHealthApi({
  cuff: viatomAirBpDevice(
    {
      pressure: true,
      bloodPressure: true,
      heartRate: true,
      events: true,
      profile: true,
    },
    {
      profile: 'airbp-sdk139',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      source: {
        targetUserId: 'owner',
        connectionId: 'visit',
        deviceId: authorizedDevice.id,
        transport: 'bluetooth',
      },
      expectedInfo: {
        serial: knownSerial,
        branch: knownEightByteBranch,
        firmware: knownFourByteFirmware,
        deviceType: knownDeviceType,
      },
    },
  ),
}).device('cuff');

await cuff.start({}); // Subscribe and verify E1 INFO;no measurement/clock writes.
try {
  // Observe all native measurement messages,including pressure and device state.
  for await (const r of cuff.stream('events')) await consume(r.raw);
} finally {
  await cuff.disconnect();
}
```

Choose exactly one already granted browser/Capacitor-compatible `device` or owned host `openLink(signal,fail)`. No chooser, scan, native install, account login or cloud backend is required by the adapter. The host establishes patient/device ownership; serial, branch, firmware and device-type comparisons verify selected metadata, not hardware attestation or clinical association. Definitions snapshot source and pins before connecting; startup cannot silently retarget another user/device.

`viatomAirBpGatt` exposes service `14839AC4-7D7E-415C-9A42-167340CF2339`, write `8B00ACE7-EB0B-49B0-BBE9-9AEE0A26E1A3`, notify `0734594A-A8E7-4B1A-A6B1-CD5243059A57`. A shared service does not imply decoder compatibility with BP2/BP2W/LP-BP2W.

Only selected common getters appear in type hints. `getPressure()` yields actual cuff pressure updates; `getBloodPressure()` waits for a new result message; `getHeartRate()` yields that result's pulse, not HRV or a continuous pulse trace. `getEvents()`/`stream('events')` exposes every accepted pressure/state/result message. `getProfile()` reads cached checked metadata without a device command. Native methods remain on the single canonical `.api.connection()` property.

All live getters consume one shared FIFO. A BP getter skips/counts pressure/state messages while waiting for a result, bounded to 4096 unrelated messages plus the common operation's cancellation/deadline. Skipped messages are not replayed to a subsequent getter. For correlated data use `.raw` from one returned reading, or consume the event stream and inspect its discriminated `raw.data.kind`. Selecting both BP and HR does not duplicate a result: read pulse from the BP result if both belong to the same measurement. Concurrent common consumers share the existing exclusive reader policy. Idle common reads back off without writing device commands.

## Native API and exact output

`createViatomAirBp(options)` exposes `ready`, `closed`, `metadata()`, `getInfo()`, `getBattery()`, `getConfig()`, `read()`, `stats()` and `close()`. The common handle exposes this same connection on `.api.connection()`, with its final close receipt on `.api.lastCloseResult`.

| Method/message | Audited data and behavior |
| --- | --- |
| `ready` / `getInfo()` | E1 request; 43-byte minimum native prefix, exact fixed 11-byte serial, firmware/type/branch pins and full original payload/extensions |
| `metadata()` | Detached last verified INFO and frame, selected device ID, readonly-push mode, no automatic polling/clock sync, unestablished continuity |
| `getBattery()` | Explicit E4 request; raw state and unclamped percent, native u16 millivolts and explicit `/1000` volt view |
| `getConfig()` | Explicit00 request; complete30-byte configuration layout, native calibration/pressure/tick/sleep/beep fields and all extensions |
| Passive04/08 pressure | Two u16 source words; first is hundredths of mmHg, preserved fractional view plus separate SDK integer-truncated view; second word retained with only its SDK `/100` integer view, unknown meaning/unit |
| Passive06 state | One to four LE bytes; full unsigned value, SDK signed 32 view, documented0–17 state name or null for unknown code |
| Passive07 result | 16-byte prefix: seven civil date bytes, state code, u16 systolic/diastolic/mean/pulse words and any extensions |
| `read()` | One queued typed reading or null immediately; does not send queries, wait for a measurement or return a cached replay |
| `stats()` / `close()` | Received/delivered/queued counts, pending bytes, discarded queue count and acknowledged/forced link cleanup; does not stop hardware acquisition |

Every native reading has `{kind:'airbp-live',source,index,data,frame,clock,clockBasis}`. `data` is a pressure/state/result discriminated union. The full frame contains `{family:'airbp',packet:0,ackRaw,command,status,payload,raw,receivedTimeMs}`. Host receipt clocks timestamp the final frame byte; they do not assert the physical sample time. Result calendars remain device-civil fields with Gregorian validity, no invented UTC offset. Invalid dates, unknown states, unknown flags, unclamped words and extensions remain available. The SDK and README establish pressure-message units; the audited result class does not declare its pressure-word units, so result words explicitly retain `pressureUnit:'native'`. Device result/state codes are preserved without inferring clinical validity or computing diagnoses.

INFO offsets differ from BP2: hardware byte 0, firmware bytes 4..1, bootloader8..5, serial9..19, device type20..21, protocol version 23..22, calendar24..30, communicate/protocol maxima31..34, branch35..42. Exact branch bytes are compared without trimming. Serial removes only trailing NULs and must match printable ASCII pins. The inspected SDK dispatch guard accepts20 bytes even though its constructor reads through42; this implementation requires the complete43-byte prefix before any field access. Original maxima are informative fields, not permission to allocate arbitrary memory or bypass transport limits.

Configuration preserves u32 previous/last calibration zero and calibration slope, u16 slope/stop pressure, u32 sleep/calibration/reset ticks, sleep byte 28 and beep byte 29. Calibration/tick units are not inferred. Beep is true only when byte 29 equals0; all original codes survive. No configuration setter is exposed. Battery states0–3 map to normal/charging/charged/low; unknown states yield null names while retaining the native value. Neither percent nor pressure/result words are clamped.

State codes0–17 preserve the manufacturer's sequence: inflating, stop pumping, measuring, result, pump again, noise failure, weak signal, air leak, air blockage, system error, insufficient pumping, over range, pressure over 300/stop pumping, pump timeout, irregular-heartbeat result, disturbed result, finished/user deflate, finished/over pumped. Unknown codes remain null views. Applications can present the device's status without interpreting unknown codes as success.

## Framing, ownership and efficiency

AirBP frames are `A5 00 ACK CMD LENGTH_LE32 BODY CRC8`. The high length bit is the device error flag; only the lower31 bits are body length. Selected packet byte 1 is 0 and ACK byte 2 is preserved. No changing request counter or acquisition-continuity guarantee is established by the inspected dispatcher. One request is outstanding at a time; matching requires the expected command, and unsolicited traffic is accepted only for the reviewed pressure/state/result commands. Duplicate/unexpected replies fail ownership checks rather than being silently discarded. Device error status, malformed data, CRC failure and queue overflow close the owned link.

`createViatomAirBpDecoder(maxPayloadBytes)` offers the same strict incremental frame decoder independently. It uses one fixed bounded scratch buffer, supports arbitrary fragmentation/coalescing, caps burst output at 256 and rejects corrupted framing without scanning into unrelated bytes. The default payload cap is 8192, hard 65535, checked against the native 31-bit length before allocating the retained frame. SharedArrayBuffer input is rejected to avoid racing a producer. `encodeViatomAirBpRequest()` accepts only 00/E1/E4; it cannot encode measurement/test/clock/reset controls.

The passive queue defaults to 32 frames, hard 256. It fails on overflow rather than dropping/replacing a completed result. Setup and explicit native queries default to 5-second deadlines, hard 300 seconds. Cleanup defaults to 2 seconds, hard 30 seconds; writes remain chunked at the selected transport limit, at most 20 bytes, with an optional explicit bounded pause. No idle native polling timer, automatic retry/reconnect, unbounded history or background drain is added. `read()` consumes the next queued message or returns null immediately. Closing reports discarded complete frames and partial bytes; forced or unsettled cleanup keeps the native link quarantined.

The shared `command-session.ts` owns selected GATT/host opening, identity of the owned link, deadlines, late-open cleanup, exclusive operations and close fencing. The existing strict BP2/ER `request-session.ts` is now a facade over that same engine and retains its command/counter/status/partial-frame rules. AirBP provides its own framing/push policy. CRC8 and the native ownership registry remain canonical. Aggregate and isolated imports share the same lease/error identity. No vendor runtime, cloud package, parallel queue implementation or optional backend is loaded by importing this entry.

Use the same common handles inside an existing browser/Node worker or a `startHealthDemoWorker` device module to keep decoding/HTTP serving off the UI thread. Device permissions/selection remain on the platform-required UI thread; inject or bridge an owned byte-link where the worker cannot access Bluetooth directly. Bound event processing and await downstream work; do not add a second uncontrolled poller. The included separate-worker/authenticated-HTTP fixture demonstrates native raw frames, typed-array pulse values and all selected common outputs. See [server integration](../../../api/SERVER.md).

## Evidence, validation and limits

Primary source: manufacturer [pinned README](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md) and [SDK1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar). Static constructor/reference inspection covers the AirBP dispatcher, frame/request/checksum classes, INFO/config/pressure/result/battery and public output models. Individual class and archive hashes are recorded in `viatom-coverage.json#sourcePins.airbp`. No vendor code executes or is redistributed.

Validation includes22 focused checks, all 65536 source pressure words, all 256 beep/state codes, frame splits/coalescing, native error/length/CRC handling, early/interleaved push, setup/read-only controls, lease/quarantine/deadline/late-open cleanup, structural browser/Capacitor-compatible GATT, strict selected-method hints and an actual separate-worker/authenticated-HTTP round trip.129 affected BP2/BP2W/LP-BP2W/ER regressions passed after the shared lifecycle extraction.

This completes the selected read-only public sensor baseline. No physical/current-firmware/mobile-driver acceptance is claimed. Stored history and file bodies, generic SDK F1/F2/F3/F4 behavior on actual AirBP hardware, controls/config/clock writes, alternate/encrypted firmware and clinical interpretation are not implemented or inferred. The public AirBP README does not document a history retrieval contract; generic SDK base file code is not proof of supported AirBP history. Those boundaries stay explicit. Real-device acceptance remains priority 1, last; the broader Wellue model queue remains active, with ring/overnight variants next.

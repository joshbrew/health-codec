# Direct PC-80B continuous sessions

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Same common factory,explicit native workflow](#same-common-factoryexplicit-native-workflow)
- [Readiness,pins and native acknowledgements](#readinesspins-and-native-acknowledgements)
- [Native controls and explicit clock policy](#native-controls-and-explicit-clock-policy)
- [Bounds,cleanup and diagnostics](#boundscleanup-and-diagnostics)
- [Browser,Capacitor and Node](#browsercapacitor-and-node)
- [Sources and validation](#sources-and-validation)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom` now supports a direct, explicit PC80 native branch in the existing `viatomPc80Device` factory. `createViatomPc80` exposes the underlying native feed/tools. Both reuse the [PC80 frame/payload codecs](VIATOM-PC80.md), selected GATT, shared ownership and existing browser/Node worker infrastructure. No vendor SDK, native driver or new public package entry is required.

This profile covers INFO verification, device-led continuous transfer acceptance, native data acknowledgements, explicit status/clock methods and optional one-second heartbeat. Without explicit recording opt-in, stored transfers receive native REJ. The same client now supports [verified fixed SCP transfers](VIATOM-PC80-RECORDINGS.md). No measurement-start/stop, settings, alarm, reset, scan or reconnect operation is added.

## Same common factory,explicit native workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomPc80Device } from 'health-codec/local/viatom';

const api = createHealthApi({
  ecg: viatomPc80Device(
    { ecg: true, heartRate: true, events: true, profile: true },
    {
      profile: 'pc80b-150hz-v1',
      session: 'native',
      source: selectedSource,
      expectedDeviceId: grantedDevice.id,
      device: grantedDevice,
      expectedInfoBytes: reviewedVersionPayload, // exact6 or8 bytes
      expectedSerialBytes: reviewedSerialBytes, // exact12 bytes from native55
      expectedDeviceType: reviewedDeviceType,
      expectedFilterMode: reviewedFilterMode, // optional0/1
      // heartbeatMs: 1000, // opt-in only;disabled by default
    },
  ),
});
const ecg = api.device('ecg');
await ecg.start({});

try {
  const p = await ecg.getProfile();
  // p.data.profile.nativeAckOwner === "health-codec"
  // p.data.profile.nativeSession.infoVerified / serialVerified
  for await (const result of ecg.stream('ecg')) {
    const nativeCounts = result.data.ecg.values;
    const originalWords = result.data.ecg.rawWords;
  }
} finally {
  await ecg.disconnect();
}
```

Supply exactly one granted `device` or `openLink(signal, fail)` implementing the existing `CommandGattLink` contract. The latter allows a selected Node/mobile backend without installing it in this package. Source/device identity, version/serial/model pins and optional filter pin belong to trusted application setup. Arrays are copied at factory/connection creation, so later caller mutation cannot alter pins.

The native branch's `.api.connection()` includes exact hints for `getInfo()`, `sendHeartbeat()`, `syncTime(calendar)`, `nativeMetadata()` and `nativeStats()`, in addition to the common reader/metadata/stats/close methods. Host-feed mode keeps its provider-owned methods and `nativeAckOwner:"host-provider"`. These are two explicit workflows in one canonical factory, not aliases or duplicate getter implementations.

## Readiness,pins and native acknowledgements

Startup opens the selected transport, subscribes and sends INFO11 with six zero bytes. The exact6/8-byte reply must equal `expectedInfoBytes`. Startup readiness means **INFO verified**, not that a continuous session has already been accepted. It does not send time, heartbeat, version, measurement or transfer commands merely to obtain readiness.

A device-led TRANS_SET55 must then match all 12 serial bytes and `expectedDeviceType`, plus optional filter mode. The serial comes from that native packet, not the reference SDK's fabricated INFO serial. Before both pins pass, continuous/fast data cannot be accepted or acknowledged. Transfer declarations arriving before INFO are rejected; there is no guessed firmware ordering or automatic time/version handshake fallback.

For an allowed continuous declaration, the client retains the exact packet and sends55 payload00. A full AA continuous packet must pass CRC, length and payload checks and fit the bounded native buffer before AA `[sequence,00]` is queued. ACK means validated admission into volatile memory and completed transport write, not disk persistence, application processing, clinical validity or loss-free acquisition. Full native sequence bytes and duplicate packets remain preserved; there is no retry, deduplication or inferred packet-loss model.

A one-byte continuous end packet is retained without an invented AA acknowledgement, matching the audited dispatch. Common streams finish at that native end packet. Fast DD packets preserve the already documented waveform/status/result variants during the verified session.

Without the explicit fixed SCP `recording` option, a recording-mode 55 request from a correctly pinned peer gets55 payload02 (REJ), then the source closes as unsupported. See [recording workflow](VIATOM-PC80-RECORDINGS.md) for opt-in acceptance. Recording bytes are never guessed to be live ECG. Wrong identity/version/filter pins fail without a transfer ACK. Exact behavior for other device/firmware handshakes remains an acceptance/specification gate.

## Native controls and explicit clock policy

```ts
const native = ecg.api.connection();
const info = await native.getInfo(); // refresh and recheck exact INFO pin
const battery = await native.sendHeartbeat(); // explicit FF payload00 request
const stats = native.nativeStats();
```

Control requests reserve their response slot synchronously; overlapping controls return busy rather than replacing each other. ACKs and control writes serialize as complete commands, including links with a smaller write capacity. The wire identifies INFO/status replies by opcode, without a transaction sequence for these requests. The client makes no stronger claim about late unsolicited same-opcode replies, does not retry and closes on deadline failure.

`heartbeatMs:1000` explicitly enables the manufacturer's one-second status heartbeat after the verified continuous transfer ACK completes. It is disabled by default. While another response request is pending, the automatic tick skips rather than overlaps it. The timer is cleared on close; it does not start physical measurement or outlive the owned session. Native battery replies and raw frame data are preserved.

Clock33 is a write with a different layout from the BCD result calendar:

| Byte | Native clock-write field |
| --- | --- |
| 0 | second, binary0..59 |
| 1 | minute, binary0..59 |
| 2 | hour, binary0..23 |
| 3 | day, binary1..31 |
| 4 | month, binary1..12 |
| 5..6 | year, unsigned 16 little-endian |
| 7 | weekday, Sunday1..Saturday7 |

```ts
const receipt = await native.syncTime({
  year: 2026,
  month: 10,
  day: 28,
  hour: 12,
  minute: 34,
  second: 56,
  weekday: 4,
});
// receipt.acknowledgement === "transport-write-only"
```

`encodeViatomPc80Time(calendar)` also exposes the pure eight-byte encoder. It validates year1..9999, field ranges, civil date/leap day and matching weekday. It uses calendar arithmetic only; it never obtains system/local time or assigns a timezone. Do not pass the seven-byte BCD result calendar as a clock payload.

Manual `syncTime` requires both INFO and serial verification. Device-led clock33 requests require an explicitly supplied `timeSync(request, signal)` callback returning the caller's calendar. Without it, or before both pins, the source fails with access-required and sends no clock write. The callback has the normal native deadline and cancellation scope. No duplicate/echo/time-accepted receipt is inferred from a later33 packet; the only established success here is completed transport write. Other clock/version ordering or acknowledgement dialects require their own reviewed contract. No automatic Date.now-based clock sync is provided.

## Bounds,cleanup and diagnostics

Defaults/hard caps:5000/300000 ms per native open/readiness/write/response/callback stage; 2000/30000 ms close; 8/64 retained native frames; 16/64 pending serialized writes. Existing PC80 framing limits still apply. Buffer exhaustion closes before an ACK for the unretained packet. CRC/payload corruption never causes a speculative NAK/retry or resynchronization. A slow or idle consumer can exhaust a continuously sending device's bounded buffer; there is no hidden drain or silent overwrite.

`nativeStats()` retains received/delivered/buffered frame counts, pending bytes/writes, completed transfer/data ACK writes, rejected transfers, heartbeat/time writes and frames/partial bytes discarded on explicit close. `nativeMetadata()` returns copied INFO/transfer verification state, heartbeat state and a sanitized failure code; the captured native handle can inspect that snapshot after close. Counters are transport/protocol diagnostics, not acquisition quality metrics.

Close publishes one stable lifetime promise before native callbacks can reenter it, stops the heartbeat, aborts owned work and fences pending native operations. Native close receipt includes `forced`, `linkClosed` and `nativeAcquisitionStopped:false`. Timeouts/uncertain native close retain ownership; borrowed host links are never closed or stolen. Late providers after cancellation are closed when they resolve. Closing communication does not claim that device measurement stopped or settings were restored.

The native layer validates frames for its ACK policy; the common feed layer uses the same canonical codec again before exposing typed readings. This keeps one byte/payload implementation and the existing shared common API, with bounded validation at both ownership boundaries. It retains no full acquisition history. Actual GATT/native provider buffering and sustained radio behavior remain platform acceptance work.

## Browser,Capacitor and Node

The direct branch uses FFF0 service, FFF2 command andFFF1 notification UUIDs through the shared granted-device GATT implementation. A structural Web Bluetooth/Capacitor-compatible facade is supported; mobile permission prompts and installed radio drivers remain provider-owned. There is no first-device scan, implicit native package installation or background worker launch. Use the existing browser acquisition worker when desired.

The same native factory registers with the existing [Node acquisition worker/HTTP host](../../../api/SERVER.md). Trusted registration owns granted device/host link, user identity, pins, heartbeat and clock callback; remote setup cannot replace them. Common ECG/HR/events/profile getters keep typed arrays, raw frames, source clocks and native verification metadata. Arbitrary native control methods are not exposed by default HTTP RPC; application authorization is still required for any dedicated control route.

## Sources and validation

Uses the pinned [PC80 protocol sources](VIATOM-PC80.md#sourcesevidence-and-remaining-scope), plus the manufacturer [binary time payload](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/data/Pc80TimeData.java), blob `7b890e1e7bb6c1cc73ccfb4c8aafa113b0bba7b7`. Only protocol facts informed original code; no vendor source/SDK/native binary, patient file or diagnostic engine is redistributed or executed.

Nineteen new tests cover INFO/serial/model/filter pins, validated transfer/data ACKs, end behavior, recording refusal, time encoder/explicit policy, heartbeat/native deadlines, serialized fragmented writes/control contention, buffer bounds, common handles, GATT facades, option snapshots, shared ownership, reentrant close and late/forced cleanup. Strict public browser/Node type consumers and actual browser-worker/authenticated HTTP tests use synthetic peers. Ninety independent Python calendar vectors span years1..9999 and leap/weekday boundaries. Previous full Viatom focused total:313 passing checks. Physical radio/firmware/clock acceptance is not established by these proofs.

Remaining:other SCP sizes/sections/compression/lead counts, other PC80 handshake/version/time/ACK/recovery dialects, Checkme routes and physical/platform acceptance. The Wellue/Viatom priority 2 target remains in progress; real-device/account acceptance stays priority 1, last.

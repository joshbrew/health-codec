# Wellue/Viatom BPM-188

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Common live workflow](#common-live-workflow)
- [Native methods and data contracts](#native-methods-and-data-contracts)
- [Complete,selected-user history](#completeselected-user-history)
- [Wire framing,lifecycle and execution](#wire-framinglifecycle-and-execution)
- [Evidence and scope](#evidence-and-scope)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/bpm188` implements the selected **SDK1.3.9 BPM-188 read-only live/history baseline**. The aggregate `health-codec/local/viatom` exports the same factories. [Owned sources](../../../../src/integrations/viatom/bpm188/README.md), [remaining vendor queue](../VIATOM-SUPPORT.md).

BPM-188 uses its own Bluetooth service, framing/checksum and two-user history transfer. It is not a BP2/BP3/AirBP payload alias. INFO exposes firmware bytes, not a serial number; metadata reports `identity:'selected-link-and-firmware-only'`. The host selects and authorizes the device and participant. This adapter does not manufacture unique identity or infer that native user0/1 is an application/Google account.

## Common live workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomBpm188Device } from 'health-codec/local/viatom/bpm188';

const options = {
  profile: 'bpm188-sdk139',
  device: authorizedDevice,
  expectedDeviceId: authorizedDevice.id,
  expectedVersion: knownNativeFirmwareBytes,
  source: {
    targetUserId: 'owner',
    connectionId: 'visit',
    deviceId: authorizedDevice.id,
    transport: 'bluetooth',
  },
  deviceUserId: 1,
};
const cuff = createHealthApi({
  cuff: viatomBpm188Device(
    {
      pressure: true,
      bloodPressure: true,
      heartRate: true,
      events: true,
      profile: true,
    },
    options,
  ),
}).device('cuff');
await cuff.start({}); // Subscribe,request INFO and check firmware;no clock/measurement write.
try {
  for await (const r of cuff.stream('events')) await consume(r.raw);
} finally {
  await cuff.disconnect();
}
```

Provide exactly one already granted browser/Capacitor-compatible `device` or owned host `openLink(signal,fail)`. There is no chooser, scan, SDK installation, account login or automatic polling. Definitions capture source, firmware bytes and selected user bank before connecting. Native INFO checks the two **unsigned** firmware bytes; separate SDK signed-byte views remain available. Metadata matching is not hardware attestation. The application owns patient/device authorization and the active participant association.

`viatomBpm188Gatt` exposes service `000018F0-0000-1000-8000-00805F9B34FB`, write `00002AF1-0000-1000-8000-00805F9B34FB`, notify `00002AF0-0000-1000-8000-00805F9B34FB`. The existing shared GATT owner and browser/Capacitor-compatible selected-device workflow are reused with these exact protocol parameters.

Only selected common getters appear in hints. `getPressure()` selects native cuff-pressure messages; `getBloodPressure()` selects a new result for the chosen device-user bank; `getHeartRate()` yields that result's pulse, not a continuous HR/HRV trace. `getEvents()` exposes pressure, state, result and measurement-error messages with full native raw/source/receipt fields. Profile reads use checked metadata without a device command.

Live getters consume one shared FIFO. They do not replay a cached measurement, duplicate a result across BP/HR calls or start a hardware measurement. Obtain correlated pulse/pressure/date fields from the same returned raw result. Unrelated messages are counted/skipped, up to 4096 per requested reading plus the common operation's deadline/cancellation. Prefer events when monitoring the complete workflow, including device measurement-error codes. Result packets for other native users are filtered before normalized **and raw event/result** delivery. Pressure/state/error messages have no device-user ID; their participant association remains a host responsibility. The native administrative connection still exposes all owned live packets explicitly on `.api.connection()`.

## Native methods and data contracts

`createViatomBpm188(options)` exposes `ready`, `closed`, `metadata()`, `getInfo()`, `getState()`, `readHistory()`, `read()`, `stats()` and `close()`. Native options omit the common `deviceUserId` selector because native tools deliberately retain the complete authorized device response. There is one canonical `.api` property, no parallel native alias.

| Operation/message | Selected contract |
| --- | --- |
| Setup / `getInfo()` | Request03/nativeAB; five-byte minimum body:two firmware bytes and three unnormalized native date fields, plus original extensions |
| `getState()` | Explicit request24/nativeB2; native state byte and known0–6 name or null, original frame/body |
| Passive pressure | Native message byte 4 and following payload byte form one BE16 pressure word; unknown non-control bytes follow this SDK pressure path |
| Passive result | Native 1C, complete14-byte minimum record body, original frame and host receipt time |
| Passive error | Native 3C, error code at body byte 5, known1–8 name or null, all reserved/body bytes retained |
| `readHistory()` | Explicit request23/nativeB1 with four zero request bytes; bounded multi-frame B1/B3 record stream requiring terminal records from both banks0/1 |
| `read()` | One passive live FIFO entry or null immediately; no command or history replay |
| `stats()` / `close()` | Frame/live queue/history/pending-byte diagnostics, bounded native cleanup and discarded live/partial counts; closing does not stop a hardware measurement |

Each native entry has `{kind:'bpm188-data',source,index,data,frame,clock,clockBasis}`. `data` is discriminated as pressure, state, result, measurement-error or history-record. Frame output retains `{family:'bpm188',command,messageCodeRaw,contentBytes,payload,raw,receivedTimeMs}`. `command` is the SDK's logical dispatch kind, not a request sequence. `messageCodeRaw` preserves byte 4; for pressure it is also the high byte of the actual source word. Raw body excludes the transport XOR byte. Full original transport bytes remain in `frame.raw`. Host clocks describe final-byte receipt, not device acquisition time or continuity.

INFO has no unique serial/device-type/branch identity in this selected response. Version bytes are retained unsigned and with signed SDK views; the SDK string can differ for bytes 128–255. Native date bytes remain explicit with Gregorian validity and the SDK signed-year view; they are not normalized with the host Calendar or asserted to be an absolute clock. No SDK automatic time sync is performed.

Record bodies contain BE16 systolic0..1, diastolic2..3, irregular-heart flag4, pulse5, device-user byte 6, BE16 store ID7..8, year-offset 9, month10, day11, hour12, minute13 and any extensions. The SDK treats any nonzero irregular flag as true; the original flag survives. Native pressure units are not established by the inspected record class, so pressure/result words remain explicitly `native`. They are not clamped, converted or interpreted as clinically valid. No mean pressure, waveform or ECG/PPG data is invented.

Dates have minute precision, with no fabricated seconds or timezone. Invalid civil fields remain raw with `valid:false`; the adapter does not use the host clock to repair them. State names0–6 reflect the documented time-setting/history/measuring/pressurizing/deflating-pulse/end/standby sequence. Error names1–8 preserve the SDK's sensor/signal/result/cuff/tube/pressure/calibration categories. Unknown values remain null views alongside original codes; these are device-authored statuses, not new diagnoses.

The inspected SDK has insufficient dispatch length guards and a helper that includes the checksum in its body slice. This implementation excludes XOR from body data and requires complete bodies before parsing:INFO5, state1, error6, result/history14 bytes. Missing fields are never synthesized from a checksum or zero padding. Unreviewed short empty-bank markers remain unsupported rather than being guessed as successful completion.

## Complete,selected-user history

```js
import { viatomBpm188HistoryDevice } from 'health-codec/local/viatom/bpm188';

const history = createHealthApi({
  bp: viatomBpm188HistoryDevice(
    { bloodPressure: true, heartRate: true, profile: true },
    {
      ...options,
      batchRecords: 64,
      history: {
        maxRecords: 4096,
        maxBytes: 4 * 1024 * 1024,
        timeoutMs: 30000,
      },
    },
  ),
}).device('bp');
await history.start({}); // INFO,both native banks,then acknowledged clean link close.
try {
  for await (const r of history.stream('bloodPressure')) {
    await consume(r.data.bloodPressure.records, r.raw);
  }
} finally {
  await history.disconnect();
}
```

One history request owns the native transaction until **both** complete record-shaped B3 markers identify banks0 and 1. Either bank may finish first; interleaved live messages retain their separate bounded FIFO. No idle timeout, first terminal, missing bank or local record count is accepted as success. Data arriving after a bank's terminal, unknown terminal bank, unsolicited history, malformed body/checksum or capacity/deadline/cancellation failure closes the session and rejects the transfer. There is no partial-success history result. Start a new session after a transfer fault.

Terminal packets are parsed as records by the SDK, so their complete record data stays in the download. The adapter does not discard a zero store ID, date or pressure as a guessed empty-bank placeholder. It also does not deduplicate store IDs, reorder records or invent a snapshot/change counter. `completion:'both-native-bank-terminals'` means observed native transfer completion, not proof of whole-history atomicity or clinical validity. `integrity:'frame-xor-only'` states the actual checked integrity boundary.

Native `readHistory()` returns source, original request bytes, all record entries, ordered bank-end entries, cumulative history wire bytes and explicit completion/integrity. This native administrative response contains both users. The finite common factory downloads it, requires clean acknowledged link closure, and then exposes only selected-user BP/pulse records. Missing terminal or forced/unsettled close prevents reader exposure. Per-reading raw blocks are filtered too. Profile contains checked native metadata, selected bank/count and completion facts; it does not embed other-user terminal record bodies. `.acquisition()` exposes request/byte/terminal-bank/cleanup evidence without those record bodies.

`.api.connection().history()` intentionally provides the complete two-user native response to the local owner. Do not forward that method without device-user authorization. Application/Google IDs are not derived from bank numbers. Common BP and HR getters share one finite record cursor; profile reads do not consume records. Pulse batches retain per-record calendars and unknown cadence. Use a finite stream for unknown record counts rather than repeatedly invoking a getter after exhaustion. `readBlock(1..4096)` and detached `profile()`/`history()` remain available on the finite native connection.

## Wire framing,lifecycle and execution

Device frames are `02 40 DD LENGTH CONTENT XOR`; host requests use DC direction. Content length includes the first message/data byte and must be1..127 in this selected signed-positive SDK framing. One fixed 132-byte scratch buffer handles fragmentation/coalescing; burst output is capped256 and host input chunks at 1 MiB. Corrupt header/direction/length/XOR fails rather than scanning into unrelated bytes. SharedArrayBuffer input is rejected. `createViatomBpm188Decoder()` offers the pure incremental decoder; `decodeViatomBpm188Info/Record/Data()` retain bounded detached fields. `encodeViatomBpm188Request()` permits only 3/23/24; time/start/stop controls cannot be encoded through it.

XOR starts with 40 and covers byte 2 through the byte before checksum. This is not the A5 cuff CRC8 and is not cryptographic integrity. Logical dispatch maps AB→INFO, B2→state, B1/B3→history, 1C→result, 3C→error, B0→time reply; other native bytes follow the SDK BE16 pressure path. Unexpected unsolicited INFO/time replies fail ownership checks. No changing request counter or stream continuity guarantee is established.

The passive live queue defaults 32 frames, hard 256; overflow fails instead of silently dropping a measurement. History defaults 4096 records including terminal packets, hard 65536, plus a cumulative4 MiB/default, 64 MiB/hard history-wire budget. Whole history timeout defaults 30 seconds, hard 1 hour. Setup/individual native writes/queries default 5 seconds, hard 300 seconds; cleanup defaults 2 seconds, hard 30 seconds. Finite batches default 64 records, hard 4096. Canceling a history transfer closes the owned link; it does not send a device measurement-stop command. A never-settling native write/close remains quarantined rather than permitting unsafe reuse.

The canonical `command-session.ts` now accepts a facade-pinned GATT protocol and supports bounded send-only requests for multi-frame native transactions. It retains one write/ownership/deadline/late-open/close lifecycle; strict A5 request facades and AirBP pin their original service and matching policy explicitly. History work listens to the shared session's abort signal so failed/canceled multi-frame waits settle before cleanup; it does not leave a hanging history promise that falsely forces close. No second transport owner, automatic retry/reconnect, background native poller, clock write or mandatory SDK/backend is added.

For background decoding or backend request/response handling, instantiate the same factories in an existing worker or `startHealthDemoWorker` module. Device permission/selection remains on the platform-required UI thread; bridge/inject the owned byte-link where workers lack direct Bluetooth. Await downstream processing. If a device emits live data during a bulk history transfer, drain the native live FIFO or choose suitable bounds; overflow remains visible. The separate-worker/authenticated-HTTP fixture exercises live data and selected-user history while retaining native typed arrays/raw frames. See [server integration](../../../api/SERVER.md).

## Evidence and scope

Primary source:manufacturer [pinned README](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md) and [SDK1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar). Static inspection covers the BPM dispatcher, read-only request vectors, XOR/framing, INFO, BE16 record/state/pressure/error constructors and public output models. Hashes and contracts: `viatom-coverage.json#sourcePins.bpm188`. No vendor class executes or ships with the package.

Validation includes23 focused checks, literal request bytes, all 63744 non-reserved BE16 pressure words, all 256 state/error codes, fragmentation/corruption/burst limits, identity limits, complete/missing/reversed-bank history, budgets, aborts/CRC faults/clean close, selected-user normalized/raw results, structural browser/Capacitor-compatible GATT and strict method hints. One new actual worker/authenticated-HTTP check, 141 affected cuff/ECG regressions and two worker/HTTP regressions passed after the shared lifecycle changes. Physical/current-firmware/mobile-driver acceptance remains unverified.

The selected public read-only sensor/history baseline is implemented. Time synchronization, start/stop/calibration/reset/config writes, unique serial attestation, undocumented short empty-bank/alternate history dialects, other firmware/encryption and physical recovery/acceptance remain outside this baseline. The broader Wellue target remains in progress; PC60 selected live data is implemented; PC66 selected live data is implemented; PC68 selected live/query/stored data is implemented; PF/POD selected data-access baseline is implemented; OxySmart selected live data is implemented; SP20 selected sensor/query data is implemented; ring/overnight variants are next.

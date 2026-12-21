# Pulsebit / HHM4 native files

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact setup](#compact-setup)
- [Native connection and expected I/O](#native-connection-and-expected-io)
- [Identity, framing and filename rules](#identity-framing-and-filename-rules)
- [Bounds, workers and cleanup](#bounds-workers-and-cleanup)
- [Evidence, validation and scope](#evidence-validation-and-scope)

</details>
<!-- end guide navigation -->

Import `health-codec/local/viatom/pulsebit`. The selected `pulsebit-classic-sdk139` contract adds native readonly INFO, listing, opaque downloads, validated recording downloads and compact common acquisition for Pulsebit (9) and HHM4 (76). It uses the **existing** classic AA/55/CRC/session/file/ownership engine; no SDK, Node backend, cloud account, scan or runtime download is required by import. A browser/Capacitor-compatible granted device or an injected owned host link supplies transport.

This is a selected protocol implementation with synthetic/type/reference validation. Other firmware/auth/radio/startup editions and physical acceptance remain separate. Group 13 still has the remaining ECG/monitor model and extra-data audit; this increment completes its selected Pulsebit/HHM4 native-file branch.

## Compact setup

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomPulsebitRecordingDevice } from 'health-codec/local/viatom/pulsebit';

// device is already granted; reviewedInfo contains independently known
// SN/Model/SoftwareVer/FileVer/SPCPVer/BranchCode string pins for this device.
const board = createHealthApi({
  board: viatomPulsebitRecordingDevice(
    { ecg: true, heartRate: true, profile: true },
    {
      profile: 'pulsebit-sdk139-ecg44',
      model: 'Pulsebit',
      checksum: 'preserve',
      source: {
        transport: 'ble',
        targetUserId: userId,
        connectionId,
        deviceId: device.id,
      },
      native: {
        profile: 'pulsebit-classic-sdk139',
        model: 'Pulsebit',
        device,
        expectedDeviceId: device.id,
        expectedInfo: reviewedInfo,
        responseCounter: 'preserve',
        sizeReplyBytes: 4,
        fileName: knownRecordingName,
      },
    },
  ),
}).device('board');
await board.start({}); // INFO -> complete download -> END -> clean owned close
const ecg = await board.getEcg();
const heartRate = await board.getHeartRate();
const receipt = board.api.connection().acquisition();
await board.disconnect();
```

The body model and native model must agree in types and at runtime. Inline `bytes`, `open(signal)` and `native` are mutually exclusive ways to acquire the same recording. Native `download` options can lower the byte/chunk/time budgets and supply an awaited chunk callback. The outer file byte cap is always forwarded as an upper bound. All pins, file name, download controls, source and decode policies are captured before setup; runtime caller mutation cannot retarget acquisition.

The common handle is a **finite file reader** after setup. Its native tools include `metadata()`, `bytes()`, `readBlock()`, `readHeartRateBlock()` and `acquisition()`. The last method returns typed native INFO/model/source metadata, raw start/END download receipts (without another body copy) and the owned close receipt. END failure, forced/uncertain close, abort or identity failure prevents successful setup and reader exposure. Common ECG and HR keep independent finite cursors and their original clock/validity policies, detailed in the [recorded-file guide](VIATOM-PULSEBIT-FILES.md).

## Native connection and expected I/O

For listing or multiple explicit downloads, use `createViatomPulsebit(options)` directly, with the same native fields plus `source` and optional `signal`. Await `.ready`; close in `finally`.

```ts
const client = createViatomPulsebit({ ...nativeOptions, source });

try {
  await client.ready;
  const index = await client.listFiles();
  // index.files preserves every civil date,device user slot and duplicate row.
  // Select a known authorized recording explicitly;do not assume the first row.
  const recording = await client.readRecording(knownRecordingName);
  // recording.bytes is the complete original body;metadata validates its layout.
} finally {
  await client.close();
}
```

| Native API | Result and effects |
| --- | --- |
| `ready` | Subscribe to the selected link and request INFO14 only. No automatic time sync or measurement control |
| `metadata()` | Literal native profile/model/SDK ID, selected source/device ID, pinned typed INFO, full raw INFO frame, counter policy, file state and startup provenance |
| `getInfo()` | Typed `ViatomPulsebitInfo`; repeats all six pins. Full original JSON/raw bytes survive, including unknown JSON properties |
| `listFiles(options?)` | Download exact native `1dlc.dat` through 03/04/05; return complete bytes/start/END/source receipts, typed index metadata and `files` as full17-byte index records |
| `readFile(name, options?)` | Bounded opaque native file bytes with declared size, chunks, start/END frames, `complete:true` and unverified file integrity |
| `readRecording(name, options?)` | Same native transfer, then existing strict44-byte body validation and concrete recording metadata. Optional `recording` supplies the existing source/display/calibration/index/limit policy |
| `syncTime(calendar)` | Explicit manual write0x16 of `{SetTIME:'YYYY-MM-DD,HH:mm:ss'}` only when called; Gregorian civil validation and raw status-zero acknowledgement. No clock read, timezone inference or implicit write |
| `stats()` | Frames, requests, chunks, downloads and discarded partial bytes from the shared engine |
| `closed`, `close()` | Idempotent bounded lifetime; receipt includes forced/link/file-close state and `nativeAcquisitionStopped:false`. Closing transport does not stop a measurement |

Pulsebit has no invented `read()`/live getter: the inspected SDK's realtime/reset/resume helpers are no-ops. A recording is not an unsolicited stream. Files stay opaque unless an explicit body reader/policy validates them. `readRecording` does not decode a whole waveform history just to return metadata.

## Identity, framing and filename rules

`expectedInfo` requires exact **string** `SN`, `Model`, `SoftwareVer`, `FileVer`, `SPCPVer` and `BranchCode`. Pins must be nonempty printable ASCII, at most 128 characters; there is no string/number coercion or field-name fallback. Stable pins are checked at startup and every explicit INFO refresh. Optional INFO strings include `HardwareVer`, `Region`, `LanguageVer`, `CurLanguage` and `Application`; the original JSON and payload retain other fields. The SDK selector is caller-declared model policy, not an inferred on-wire model ID or person identity.

The selected route uses service `14839AC4-7D7E-415C-9A42-167340CF2339`, write `8B00ACE7-EB0B-49B0-BBE9-9AEE0A26E1A3` and notify `0734594A-A8E7-4B1A-A6B1-CD5243059A57`. Exactly one `device` or `openLink(signal, fail)` is required, tied to `expectedDeviceId`. The host supplies grants/drivers and link ownership. There is no advertised-name scan, first-device match or alternate-service fallback.

Classic requests are AA/command/complement/u16 counter/u16 length/payload/CRC8; replies use55/status/complement/u16 counter/u16 length/payload/CRC8. Reply status must be zero. Raw frame `family:'oxy'` identifies this shared classic framing, not an oximeter product or permission to apply oximetry payload decoders.

`responseCounter` is explicit: `preserve` retains the source counter and associates a reply only with the sole pending request; it does not claim counter-based correlation. `echo-request` additionally requires exact u16 equality. No runtime fallback switches policies. INFO/start/END use counter0; content04 requests use complete packet indices0..65535. The selected start reply is exactly four LE bytes (`sizeReplyBytes:4`); other size dialects reject.

The public source declares07/08/09 list commands but its actual Pulsebit workflow downloads `1dlc.dat` using03/04/05; this implementation follows the latter. Recording names are sent exactly with one NUL terminator, at most 64 ASCII letters/digits/underscore/dot/hyphen, with no separators, insertion, truncation or resume offset. `.` and `..` reject. App user IDs and device user slots are not prepended. Civil recording names are available from valid index rows; duplicate names or an invalid/null name require an application decision, never an implicit owner association.

## Bounds, workers and cleanup

Listing defaults to 4096 rows, hard 100000. Its17-byte row cap is forwarded to the native declared-size check **before** content allocation. Native file defaults are 4 MiB/8192 chunks/120 seconds; hard caps64 MiB/65536 chunks/3600 seconds. Commands/open/subscription/write/chunk callbacks default to 5 seconds, hard 300 seconds; close defaults 2 seconds, hard 30 seconds. Payload default 8192, hard 65535 bytes. Requests, callbacks and operations share one exclusive lease. A callback is awaited before another content request and receives independent snapshots. No auto retry, recovery scan, background polling or whole-file chunk concatenation loop is introduced.

One canonical classic session and acquisition helper own CRC/fragmentation, INFO pinning, counters, native file allocation/END, cancellation, late providers, borrowed-link protection and honest forced-close receipts. Checkme LE/Pod/Pro use those same primitives with their own profiles. Product wrappers retain Pulsebit metadata without duplicating a backend. A failed or uncertain close retains the ownership guard as appropriate.

The same compact definition runs in optional `health-codec-node/server` acquisition workers with authenticated HTTP/socket callers. Configure explicit owner/device allowlists in the host. Typed arrays, original recording blocks, model metadata and `source.targetUserId` survive RPC; native acquisition receipts remain available to the host through `.api.connection().acquisition()`. Account sharing policy, source-to-person association and recording selection remain application responsibilities. No Node/vendor library is bundled into the browser entry.

## Evidence, validation and scope

Numeric commands and native workflow are pinned to manufacturer [PulsebitBleCmd.java](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/cmd/PulsebitBleCmd.java) (blob `4670043ac62f770eeba890ab174fb918940957c1`) and [PulsebitBleInterface.kt](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/PulsebitBleInterface.kt) (blob `1ee3c1a792186ef6b831527e5e2b3a3090036d40`). The SDK1.3.9 archive used for readonly structural/INFO/model/GATT/file inspection remains SHA-256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`; its optimized command holder is not treated as independent numeric-command evidence. Complete pins are in `viatom-coverage.json#sourcePins.pulsebitNative`. No SDK execution/install/private-key inspection or vendor source/binary redistribution.

17 new native checks plus 100 affected stored/LE/Pro/Pod regressions pass; one two-source native authenticated worker HTTP check plus three existing worker regressions; strict positive/negative native/common consumer hints. Ten independent Python command/counter/CRC vectors agree with the shared encoder, including 255/256/65535 continuation counters. A pre-existing ownership regression fixture now omits incompatible Checkme INFO pins when constructing its other-family client, so it reaches the ownership check it is intended to test.

Selected Pulsebit/HHM4 native-file and stored-reader baseline is implemented. Other firmware/size/counter/auth/radio/clock-before-INFO/resume/control or body/integrity editions are not inferred. Physical hardware/current firmware/mobile permissions/recovery acceptance stays priority 1, last. The remaining group 13 ECG/monitor audit, groups14/15 and the wider priority plan remain open.

# Wellue / Viatom ER1 and ER2 ECG

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact setup and familiar handles](#compact-setup-and-familiar-handles)
- [Exact realtime data](#exact-realtime-data)
- [Metadata and native configuration](#metadata-and-native-configuration)
- [Native stored-session downloads](#native-stored-session-downloads)
- [Browser,Capacitor and Node hosting](#browsercapacitor-and-node-hosting)
- [Sources,evidence and remaining scope](#sourcesevidence-and-remaining-scope)

</details>
<!-- end guide navigation -->

[Concrete ECG/monitor model bindings](VIATOM-ECG-MODELS.md) add required serial/branch/firmware identity pins and literal17-model native/common hints over this same canonical engine. Group 13 remains in progress for Pulsebit/HHM4 and the remaining audit.

`viatomEcgDevice` and `createViatomEcg` from `health-codec/local/viatom` implement explicit ER1 and ER2 read-only demand profiles. They share the existing Viatom A5/complement/CRC8 envelope, selected GATT ownership, native filename/list rules, bounded common pull API and typed worker/server wire format. There is no new SDK, backend, runtime dependency, account requirement or implicit download.

Manufacturer documentation groups ER1 with VisualBeat/VBeat, HHM1 and several ER1 variants, and ER2 with DuoEK/HHM2/HHM3 variants. This implementation selects the **wire profile**, not a marketing-name lookup. Current hardware/firmware and each branded variant require separate acceptance. It does not automatically select ER3, M12, Lepod, Checkme, PC-80B, multilead, encrypted or USB ECG profiles. The existing O2Ring-S HID adapter is an oximeter profile and must not be assumed to support an ECG recorder.

## Compact setup and familiar handles

```js
import { createHealthApi } from 'health-codec/api';
import { viatomEcgDevice, viatomEcgGatt } from 'health-codec/local/viatom';

// Call the chooser from a user gesture with a filter for your intended device.
const device = await navigator.bluetooth.requestDevice({
  filters: [{ namePrefix: deviceNamePrefix }],
  optionalServices: [viatomEcgGatt.service],
});
const ecg = createHealthApi({
  ecg: viatomEcgDevice(
    { ecg: true, heartRate: true, profile: true },
    {
      family: 'er1', // choose the exact known ER1 or ER2 protocol
      device,
      expectedDeviceId: device.id,
      source: {
        targetUserId: 'user-123',
        connectionId: 'ecg-1',
        transport: 'web-bluetooth',
      },
      calibration: 'native-counts', // default;calibrated output is explicitly opt-in
      // expectedSerial, expectedBranch, expectedFirmware can pin independently known identity.
    },
  ),
}).device('ecg');

await ecg.start({}); // connect,subscribe,INFO only;no waveform poll or clock write
try {
  const profile = await ecg.getProfile(); // metadata does not poll ECG
  const reading = await ecg.getEcg();
  if (reading.status === 'ok') {
    const counts = reading.data.ecg.values; // Int16Array,exact signed native samples
    const invalid = reading.data.ecg.invalid; // Uint8Array,1 for native0x7fff
    const frame = reading.raw.frame; // original reply payload and full envelope
  }
  const heartRate = await ecg.getHeartRate(); // a new demand poll,not cached/replayed ECG
} finally {
  await ecg.disconnect();
  const close = ecg.api.lastCloseResult;
}
```

Select only the getters your application needs. `ecg`, `heartRate`, `profile` and `activity` are supported; `activity` exposes the complete native status reading, not inferred body motion. Getters share one exclusive cursor. Concurrent native reads fail `busy`; a common stream holds the same lease. No polling, decoding thread, timer or duplicate sample history runs while the consumer is idle or between yielded stream pulls. Acquisition-worker/server hosting moves this same work off the application thread; no thread is created per packet.

`.api.connection()` exposes the typed native session: `read`, `getInfo`, `getConfig`, `listFiles`, `readFile`, `metadata`, `stats`, `ready`, `closed` and `close`. A selected `family:'er1'` or `'er2'` remains reflected in metadata/live/file result hints. No aliases, factory reset, alarm configuration, clock synchronization, flash writes or measurement-start/stop commands are exposed by this route.

## Exact realtime data

The selected service is `14839ac4-7d7e-415c-9a42-167340cf2339`, command characteristic `8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3`, notify characteristic `0734594a-a8e7-4b1a-a6b1-cd5243059a57`. ER1/ER2 use A5 envelopes, unlike the classic Oxy AA/55 envelope despite sharing this service. Writes are split to at most 20 bytes or the smaller host limit. Notifications and native replies use the existing fixed-capacity decoder.

| Profile | Demand request | Parameter interpretation | File sequence |
| --- | --- | --- | --- |
| `er1` | command 03, one byte 7D | 20-byte parameters; duration available only when run-status bit1 is set; lead-on follows low3-bit native rule | normal0..254 sequence |
| `er2` | command 03, empty body | 20-byte parameters; duration exposed directly; system flag bit0=R flag, bit2=poor signal, top2 bits=battery state | F2/F3/F4 explicitly use sequence0; other commands increment |

Realtime payload is exactly 20 parameter bytes, 16-bit little-endian sample count, and that many signed 16-bit little-endian samples. Truncated/extra bytes and count mismatches fail; the SDK's permissive count repair is not reproduced. Native 125 Hz is the declared nominal rate, not an observed rate. The older ER1 request's source comment disagrees with its actual byte; this implementation sends the source's literal7D at the documented125 Hz profile and does not invent a62.5 Hz mode.

`parameters` preserves the full20 raw bytes, unsigned 16-bit heart rate, system flags, battery percent, unsigned 32-bit recording-time word, run status, current/last status nibbles and profile-specific interpretations. ER1-only `leadOn` is null for ER2; ER2 flag interpretations are null for ER1. No status transition is inferred from successive polls. Generic heart-rate validity flags only native 0/65535; values outside typical physiology are not clamped or rewritten. These are native status flags, not a diagnosis or device-accuracy guarantee.

`wave.values` always contains the exact signed counts, including 32767. `wave.invalid` marks0x7fff, which the reference rendering code replaces with zero. This API preserves it. No filtering, interpolation, baseline correction, deduplication or report/arrhythmia analysis runs implicitly.

Calibration is explicit:

| `calibration` | `scaleMillivoltsPerCount` | `millivolts` |
| --- | --- | --- |
| `native-counts` (default) | null | null |
| `documented-0.002467` | 0.002467 from the current manufacturer guide | Float64Array |
| `sdk-analog-ratio` | `(1.0035*1800)/(4096*178.74)` from the older public implementation | Float64Array |

The two scales differ. Neither is silently promoted to a verified calibration for every product. Invalid scaled samples are NaN and the native invalid mask/counts remain available. Full `.raw` payload, parameter bytes, waveform bytes and original `.frame` survive alongside the common data. Typed arrays and NaN survive the existing worker/HTTP wire encoding.

Clock is the final host callback receipt in UTC milliseconds. There is no native continuous sample counter or acquisition timestamp in this profile; recording duration does not supply one. No cross-poll continuity, missing-sample estimate, start date, uniformly spaced UTC timestamps or synchronization accuracy is fabricated. Preserve the nominal rate and raw recording-time/status words separately when combining streams.

## Metadata and native configuration

INFO uses the declared shared binary layout:hardware byte, firmware/bootloader tuples in displayed byte order, branch9..16, file-version byte 17, reserved18..19, device type20..21, protocol22..23, raw local calendar24..30, max-packet-length 31..32, and serial length 37/ASCII serial38 onward. This is labeled `headerProfile:'lepu-info-maxlen31-serial38'`. The older ER1 source contains a conflicting max-length offset and older ER2 source contains arithmetic/formatting errors; these are not copied. Original INFO bytes and all reserved fields remain available. Calendar fields do not assert UTC. No guessed INFO variant is selected from a product name.

Optional exact serial, branch and firmware pins are checked on initial INFO and every explicit `getInfo`. Firmware options are snapshotted before asynchronous setup. Metadata returns independent copies of INFO and the full INFO response. `getConfig()` sends command 00 and returns its original typed frame; cross-version vibration/reminder field layouts are not inferred from an undocumented byte array. No configuration write occurs.

## Native stored-session downloads

```js
const native = ecg.api.connection();
const listing = await native.listFiles();
if (listing.files.length) {
  const file = await native.readFile(listing.files[0].name, {
    maxBytes: 4 * 1024 * 1024,
    onChunk(chunk) {
      /* chunk.offset,total,block,done and original chunk.raw */
    },
  });
  // file.bytes is the complete opaque native recording,not an oximetry file or PDF.
  // Return/write/parse it only through your application's explicit storage policy.
}
```

F1 is count plus exact16-byte name slots. F2 sends a strict1..16-byte ASCII native name padded to 16 plus zero32-bit offset; its reply supplies the unsigned 32-bit total length. F3 requests absolute32-bit offsets. F4 must acknowledge before a successful full file is returned. Native names/order/duplicates/raw slots survive; there is no filename extension, date, size inference, path write, truncation or whitespace repair. The existing OxyII filename/list helpers implement this identical structural dialect without treating the ECG file contents as oximetry.

Defaults:4 MiB file, 8192 chunks, 120s total; hard caps64 MiB, 65536 chunks, 3600s. Per-command deadlines and fixed native payload capacity also apply. Zero/oversized files, chunks beyond the declared end, missing/empty chunks and count/deadline exhaustion fail. No speculative retries, prefetch, padded-tail discard or second complete chunk history. Chunk callbacks are awaited; consumer mutations cannot change file bytes already copied. Native errors are sanitized.

On a locally detected error while the link is usable, the codec attempts END for its own opened file. Abort, transport/protocol/deadline faults close the session and may prevent acknowledgement. `close().fileReadClosed` is null when no open was attempted, true only after END acknowledgement, and false when uncertain. `linkClosed`/`forced` include pending native-work fencing. Closing the data link never claims measurement stopped or unknown settings restored. Close returns one stable lifetime promise, including reentrant native abort callbacks; host-link ownership is shared across ECG and oximetry.

ER2's native file sequence0 cannot distinguish a delayed duplicate reply with the same opcode during a later same-opcode request. This implementation has no retry/reconnect pipeline and does not claim a stronger transaction identity than the wire provides. Sustained transport, recovery and actual device buffering remain acceptance work.

Native downloads remain opaque. For the separately audited10-byte-header/20-byte-trailer ER1/ER2 format, use the explicit [recording reader](VIATOM-ECG-RECORDINGS.md), which requires version/magic pins and checksum preservation. Explicit [ER1/VBeat HR and ER2 analysis logs](VIATOM-ECG-LOGS.md) are also supported; other native/monitor/USB recording dialects remain open; no filename/header/compression guess is made.

## Browser,Capacitor and Node hosting

A granted structural Web Bluetooth/Capacitor facade uses `device`; a host Node/mobile provider supplies `openLink(signal,fail)`. Exactly one is allowed. The host provider must implement the existing `CommandGattLink` ownership, notification, write and close contract. No native radio/serial/USB backend is added. Actual MTU/PHY negotiation and mobile permission workflows remain provider-owned; the codec does not claim physical transport negotiation or permission acceptance.

Trusted Node acquisition-worker registration uses the same factory:

```js
export function createDevices() {
  return {
    ecg: {
      device: viatomEcgDevice(
        { ecg: true, heartRate: true, profile: true },
        trustedDeviceOptions,
      ),
      setup: {},
    },
  };
}
```

See [SERVER.md](../../../api/SERVER.md) for the existing worker/HTTP host and application authorization. Device/user identity, transport and pins belong to trusted registration. Remote consumers use the selected common getters; RPC does not expose arbitrary `.api.connection()` methods. Expose file operations only through your application's explicitly authorized host route/command, with its own ownership and response-size policy. Local/browser native methods already retain full file and chunk data without forcing a server backend.

## Sources,evidence and remaining scope

Manufacturer guide:[LepuDemo pinned ER1/ER2 sections](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md). Public implementation facts:[ER1 response layout](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/cmd/Er1BleResponse.kt), [ER1 commands](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/cmd/Er1BleCmd.java), [ER2 commands](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/cmd/Er2BleCmd.java), [ER2 realtime](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/cmd/Er2RtData.java). The audited public source tree has no license; only protocol facts informed this original implementation. No SDK, third-party source, patient recording, AAR or diagnostic engine is redistributed or executed.

Nineteen focused ECG checks cover framing at every split, signed samples/status/scaling, strict lengths, identity, readonly setup, common handles, opaque file lifecycle, Capacitor-compatible/GATT facades, backpressure, errors, abort/deadlines, shared ownership, late native providers and reentrant close. Independent Python reconstruction checks all 65536 signed values in both profiles, 64 payload vectors and 14 request vectors. Actual browser module-worker proof covers both profiles, selected GATT facades and opaque downloads. Authenticated acquisition-worker HTTP covers native signed arrays, raw frames, host identity pinning and explicit calibrated Float64/NaN data. Synthetic peers do not prove hardware/firmware or mobile/native permissions.

Remaining:current hardware and per-model firmware/protocol acceptance, additional INFO/config layouts, other stored ECG dialects and established file CRC contracts, additional modern monitor profiles, Checkme/other ECG families, encrypted/push/USB variants and actual transport/calibration/recovery acceptance. The Wellue/Viatom priority 2 target remains in progress. Physical/live-account/platform acceptance stays priority 1, last.

Modern ER3/Lepod [direct sessions](../monitors/VIATOM-MONITOR.md) now use the same canonical factories with exact family-specific hints. They require branch/firmware pins and expose getMode/config09/known-name files instead of ER1/ER2 listing/config00. Their native multi-lane wave and optional vital getters are described separately; [pure codecs](../monitors/VIATOM-MONITOR-CODECS.md) remain independently usable.

The internal A5 session now lives in canonical `request-session.ts`, shared with [BP2](../blood-pressure/VIATOM-BP2-NATIVE.md). ER1/ER2 commands/pins/file counters and public native/common API remain family-specific; transport ownership/deadlines/cancellation/cleanup have one implementation. Duplicate/partial extra replies fail closed before delivery, forced cleanup retains ownership.

The F2/F3/F4 download loop now delegates to canonical `file-transfer.ts`, shared with BP2. ER size-prefix and ER2 fixed file-counter policies remain explicit; existing bounded callbacks/END/close/public types are preserved.

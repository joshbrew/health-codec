# ER3 / Lepod direct monitor sessions

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal common handle](#minimal-common-handle)
- [Explicit waveform interpretation](#explicit-waveform-interpretation)
- [Native commands and downloads](#native-commands-and-downloads)
- [Browser, mobile and server](#browser-mobile-and-server)
- [Evidence and remaining scope](#evidence-and-remaining-scope)

</details>
<!-- end guide navigation -->

[Concrete ECG/monitor model bindings](../ecg/VIATOM-ECG-MODELS.md) add required serial/branch/firmware identity pins and literal17-model native/common hints over this same canonical engine. Group 13 remains in progress for Pulsebit/HHM4 and the remaining audit.

`health-codec/local/viatom` supports explicitly selected modern ER3/M12 and Lepod profiles through the same `viatomEcgDevice` / `createViatomEcg` used for [ER1/ER2](../ecg/VIATOM-ECG.md). No new factory, backend or SDK dependency is required. A granted Web Bluetooth/Capacitor-compatible facade or a trusted host byte-link supplies the transport. Marketing names never select a packet layout.

## Minimal common handle

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomEcgDevice } from 'health-codec/local/viatom';

const api = createHealthApi({
  monitor: viatomEcgDevice(
    {
      ecg: true,
      heartRate: true,
      oxygenSaturation: true,
      temperature: true,
      respiration: true,
      profile: true,
    },
    {
      family: 'lepod',
      device: grantedDevice,
      expectedDeviceId: grantedDevice.id,
      expectedBranch: reviewedBranch,
      expectedFirmware: reviewedFirmwareTuple, // readonly [major, minor, patch, build]
      source: { transport: 'web-bluetooth', targetUserId: selectedUserId },
      // Omit decode to preserve compressed waveform bytes without interpreting them.
    },
  ),
});
const monitor = api.device('monitor');
await monitor.start({});

try {
  const result = await monitor.getEcg();
  // result.data.ecg: ViatomMonitorWave, including compressed/raw bytes.
  // result.raw: full ViatomEcgReading<"lepod">, native parameters/frame and receipt clock.
  const temp = await monitor.getTemperature(); // Float64Array Celsius + raw Uint16Array
  const profile = await monitor.getProfile(); // reads cached INFO, never polls acquisition
} finally {
  await monitor.disconnect();
}
```

`family` produces exact native `.api.connection()` and common getter hints. The selected mapping controls which common getters are exposed. Both monitors support `ecg`, `heartRate`, `oxygenSaturation`, `temperature`, `respiration`, `activity`, and `profile`; ER1/ER2 retain their narrower offers. Common getters/streams share one exclusive demand cursor. Each getter polls once; sequential vital getters do not pretend to be one simultaneous snapshot. Use `monitor.api.connection().read()` to obtain all native parameters and waveform from a single reply.

The native readings retain pulse rate, perfusion index, battery fields, lead-off state, native status/flags, local calendar, reserved bytes, waveform indices and sampling/compression codes where the selected family supplies them. See the complete [parameter and wave layout](VIATOM-MONITOR-CODECS.md). `activity` returns the complete native reading; it does not invent accelerometer channels. No sensor is automatically enabled and there are no implicit measurement, time-sync, settings, alarm or reset writes.

## Explicit waveform interpretation

The safe default is `decode: { wave: "preserve" }`: status and compressed bytes remain available even with unknown leads/compression. For a reviewed firmware contract, pass this option when defining the device or native connection:

```ts
const decode = {
  wave: {
    codec: 'delta8-mask16-v1',
    expectedCompressionType: reviewedCompressionNibble, // required only for Lepod, 0..15
    calibration: 'native-counts',
    maxFrames: 4096,
  },
};
```

For ER3, omit `expectedCompressionType`; ER3 rejects that field. Lepod rejects a missing or mismatched nibble rather than guessing the codec. A declaration selects the reviewed contract; it is not automatic discovery of firmware compatibility. Unknown lead types reject explicit decoding but survive preservation. The policy and firmware tuple are copied at device definition/connection creation, before I/O; mutating the caller's original object cannot change a later session.

`wave.decoded` is null in preservation mode. Explicit decoding returns interleaved `Int16Array` native counts, `Uint8Array` invalid masks and native channel labels. `0x7fff` remains the original sentinel. Optional `documented-0.00244` or `sdk-0.00244140625` calibration produces separately tagged `Float64Array` millivolts; invalid/uncalibrated lanes become NaN. Four-lane auxiliary channels have no inferred ECG gain. There is no derived-lead expansion, smoothing or diagnostic interpretation.

The documented nominal rate is 250 Hz. Metadata `sampleRateHz` is null: Lepod's raw rate code has no inferred mapping and neither native index nor host receipt proves an acquisition clock. Raw indices, length words and sampling codes remain unchanged. Live outer timestamps are host receipt, never fabricated sensor UTC. Temperature retains source insertion state/raw hundredths; SpO2 retains native sensor status; respiration retains native unsigned rate. No physiological clamping or inferred validity is applied. Heart rate's common mask only marks native 0/65535, matching the existing family convention.

## Native commands and downloads

```ts
const native = monitor.api.connection();
const snapshot = await native.read(); // all parameters + wave from one reply
const mode = await native.getMode(); // { family, mode, raw }
const configuration = await native.getConfig(); // full raw frame
const file = await native.readFile(knownNativeFilename, { signal });
// file.bytes is the complete opaque Uint8Array; it is not decoded ECG.
```

| Operation | Modern ER3 | Lepod |
| --- | --- | --- |
| Setup/refresh INFO | E1 | E1 |
| One demand realtime poll | 06, empty body | 03, empty body |
| Read mode | 00 | 00 |
| Read configuration | 09 | 09 |
| Known-name file start/data/end | F2 / F3 / F4 | F2 / F3 / F4 |

Startup subscribes and requests INFO only. The declared shared INFO layout uses packet length at 31..32, serial length at 37 and serial bytes at 38, plus branch/firmware pins. Every explicit `getInfo()` refresh rechecks identity/pins. There is no older-layout fallback, serial-tail repair or cross-family autodetection. Mode accepts 1..4 bytes as one unsigned little-endian integer and retains the full frame; unknown numeric modes remain visible. Configuration remains raw because its stable field schema has not been established. Requests use normal modulo255 sequences starting at 0; ER2's special fixed file sequence0 does not apply here.

There is deliberately **no `listFiles()` on monitor handles**. The audited SDK contains an ER3 F1 response parser, but its file-list method does nothing and no supported request workflow is established. Supply an exact filename obtained from an authorized, documented source. Do not guess filenames or enumerate a device.

F2 sends the strict native ASCII name (1..16 bytes, padded to 16) plus zero u32 offset; its reply declares file length. F3 requests absolute u32 offsets and retains exact response bytes. F4 acknowledgement is required before returning a successful completed download. Shared defaults are 4 MiB, 8192 chunks and 120s, with hard limits64 MiB, 65536 chunks and 3600s. Awaited `onChunk` callbacks provide backpressure, native offsets and full frames; file storage does not retain a redundant chunk history. No padding removal, recording-header interpretation or decompression is inferred.

Known usable-link failures attempt END for the owned transfer. Transport errors, abort or deadlines can prevent acknowledgement. `close().fileReadClosed` is null without a file attempt, true only after acknowledged END and false when uncertain. Cleanup uses the existing cross-family ownership and stable reentrant close lifecycle. Closing the data connection does not claim that physical measurement stopped. The [ER1/ER2 file/lifecycle guide](../ecg/VIATOM-ECG.md) describes the shared bounds and cleanup semantics.

## Browser, mobile and server

Supply exactly one of granted `device` or `openLink(signal, fail)`; the latter implements the existing `CommandGattLink` contract. This uses the existing selected GATT UUIDs and can run in the normal browser acquisition worker or trusted Node worker. Native permissions, transport negotiation, sustained radio buffering and platform drivers remain provider responsibilities. No backend is downloaded at import or setup.

Register the same `viatomEcgDevice(mapping, trustedOptions)` in `createDevices()` for the existing [worker/HTTP host](../../../api/SERVER.md). Pin identity, firmware, decode policy and target user in trusted registration; remote setup cannot override them. Typed arrays, NaN, compressed bytes and raw frames use the existing wire format. RPC exposes selected common getters, not arbitrary `.api.connection()` methods. File operations need an explicitly authorized application host route with size/ownership policy. The HTTP proof's profile-based download route is test-only and does not constitute a production recording decoder.

## Evidence and remaining scope

Protocol facts were checked against the pinned [manufacturer demo and SDK archive](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c), including ER3/Lepod request builders, response dispatch and shared INFO parser. SDK1.3.9 SHA256: `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. Bytecode was inspected with javap only in the excluded development folder. No SDK/vendor source or bytecode is installed, executed or redistributed.

Fifteen new session tests cover commands, exact pins before acquisition, raw mode/config, common getters, preserved unknown waveform profiles, GATT facades, known-name file/END, policy snapshots, shared ownership, malformed replies and cancellation. Strict browser/Node type consumers, actual browser-module workers and authenticated acquisition-worker HTTP use synthetic peers. The codec's separate independent full-range signed 16 vectors remain recorded in [coverage](../../../../evidence/coverage/viatom-coverage.json). These checks do not establish physical model/firmware, calibration, mobile permissions, native driver or sustained recovery acceptance.

Remaining: additional exact firmware/layouts and configuration fields, monitor file-list specifications, modern monitor/other ECG recording dialects, Checkme/PC-80B/other ECG routes, and physical/platform acceptance. Explicit [ER1/ER2 recording decoding](../ecg/VIATOM-ECG-RECORDINGS.md) is separate from these modern monitor profiles. The Wellue/Viatom target remains in progress in priority 2; real-device/account acceptance stays priority 1, last.

ER3/Lepod now delegate A5 request/lifecycle to canonical `request-session.ts`, shared with ER1/ER2/BP2; monitor payload/INFO/compression/file policies remain here. Focused monitor/session/browser/HTTP regressions passed after extraction.

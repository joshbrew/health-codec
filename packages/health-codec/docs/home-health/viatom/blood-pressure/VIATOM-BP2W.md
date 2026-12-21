# Wellue/Viatom BP2W

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Common live workflow](#common-live-workflow)
- [Native API and expected output](#native-api-and-expected-output)
- [Stored recordings and compact native acquisition](#stored-recordings-and-compact-native-acquisition)
- [Efficiency,ownership and validation limits](#efficiencyownership-and-validation-limits)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/bp2w` is an isolated, independent **selected plaintext SDK1.3.9 BP2W** route. It is also re-exported by `health-codec/local/viatom`. [LP-BP2W](VIATOM-LP-BP2W.md) has a separate selected data implementation. [Vendor support queue](../VIATOM-SUPPORT.md). [Owned sources](../../../../src/integrations/viatom/bp2w/README.md).

## Common live workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomBp2wDevice } from 'health-codec/local/viatom/bp2w';

const bp = createHealthApi({
  bp: viatomBp2wDevice(
    { ecg: true, heartRate: true, bloodPressure: true, profile: true },
    {
      profile: 'bp2w-sdk139-rt',
      device: authorizedDevice,
      source: {
        targetUserId: 'owner',
        connectionId: 'visit',
        deviceId: authorizedDevice.id,
        transport: 'bluetooth',
      },
      expectedDeviceId: authorizedDevice.id,
      expectedInfo: {
        serial: knownSerial,
        branch: knownEightByteBranch,
        firmware: knownFourByteFirmware,
        deviceType: knownDeviceType,
      },
      responseStatus: 1,
      responseCounter: 'echo-request', // Use values established for your selected branch.
    },
  ),
}).device('bp');
await bp.start({}); // Subscribe and verify INFO only;no time/config/measurement write.
try {
  const r = await bp.getEcg();
  if (r.status === 'ok') console.log(r.data.ecg.values, r.raw);
  const config = await bp.api.connection().getConfig();
  console.log(config.data.averageMode, config.data.raw);
} finally {
  await bp.disconnect();
}
```

Use a selected granted browser/Capacitor-compatible device or `openLink(signal,fail)` for an owned host link, exactly one. The host binds patient/device ownership; INFO comparison checks metadata, not hardware attestation. Serial/branch/firmware/device-type pins are explicit and snapshotted before connecting. SDK model labels, product names and shared service UUIDs do not select an arbitrary compatible decoder. This is the familiar workflow already used by [BP2](VIATOM-BP2-NATIVE.md).

The published GATT route is service14839AC4-7D7E-415C-9A42-167340CF2339, write8B00ACE7-EB0B-49B0-BBE9-9AEE0A26E1A3, notify0734594A-A8E7-4B1A-A6B1-CD5243059A57. `viatomBp2wGatt` exposes it. No chooser, SDK dependency, automatic polling or background measurement starts during import/setup. `responseStatus` and `responseCounter` are caller-reviewed branch policies; do not treat the example's values as universal firmware facts.

## Native API and expected output

`createViatomBp2w(options)` returns a native connection with `ready`, `metadata()`, `getInfo()`, `read()`, `getStatus()`, `getConfig()`, `listFiles()`, `readFile(name,options)`, `stats()` and `close()`. The common handle exposes that same connection under `.api.connection()` and retains the native close receipt under `.api.lastCloseResult`. There is one canonical native property, no aliases.

| Operation | Selected native command / output |
| --- | --- |
| Setup / `getInfo()` | E1; checked38-byte INFO prefix plus declared serial, full raw/extension bytes and reserved fields |
| `read()` / common live getters | 08; 9-byte status, parameter type, 20-byte parameters, u16 declared waveform size and signed 16 tail |
| `getStatus()` | 06; device/battery states, unclamped percent/voltage words, average count/wait tick and raw bytes |
| `getConfig()` | 00; full raw config frame plus sound/averaging views |
| `listFiles()` | F1; count≤127 and exact16-byte native filename slots; no automatic selection/download |
| `readFile()` | F2 start/name/offset and 4-byte size reply, F3 bounded absolute offsets, F4 acknowledged END; original file bytes and transfer receipts |

The native status and live results carry the full `ViatomFrame`, source identity, host final-byte receipt clock and distinct `bp2w-live`/`bp2w-status` tags. The raw live payload contains no established absolute acquisition timestamp or continuity counter. `getInfo()` rechecks identity on every explicit request; `metadata()` returns detached last-verified INFO without sending a command.

Common selection is typed:only requested ECG, heart-rate, blood-pressure, event/profile methods are offered in hints. BP getters wait for native type1 results; ECG getters require nonempty type2/3 waveform data; unrelated records are visibly counted/skipped with the existing bounded common policy. Heart rate identifies ECG versus pulse origin from the actual parameter type. Each live getter consumes the next demand reply; read one native batch to correlate all families. Concurrent live reads are rejected rather than secretly multiplexed.

Realtime ECG retains all signed 16 words, including 32767. The SDK display replacement is exposed as a separate marker array, never applied to source samples. Optional `calibration:'sdk-0.003098'` adds explicit decimal-scaled arrays; default is native counts. The documented ECG rate is 250 Hz for ECG parameter branches; none is inferred for unknown/BP tails. Parameter output is a discriminated union for BP measuring/result, ECG measuring/result or opaque unknown types, with raw/reserved bytes preserved. Native unsigned/signed numeric views and source diagnostics are retained without new clinical interpretation.

Configuration exposes `{raw,soundFlagsRaw,soundOn,averageModeRaw,averageMode,averageIntervalSeconds}`. Sound is byte 24 bit0; other bits remain raw. Mode 0 is single measurement, 1–4 are three-reading average with 30/60/90/120-second intervals; unknown modes yield null views while preserving the byte. The inspected SDK config constructor reads through byte 35 despite an insufficient27-byte dispatch guard. This adapter therefore requires the complete36-byte prefix and preserves extensions. It does not write clock/configuration, reset hardware, start/stop measurement, provision Wi-Fi or silently select an encrypted branch.

## Stored recordings and compact native acquisition

```js
import { viatomBp2wRecordingDevice } from 'health-codec/local/viatom/bp2w';

const stored = createHealthApi({
  stored: viatomBp2wRecordingDevice(
    { ecg: true, heartRate: true, profile: true },
    {
      profile: 'bp2w-sdk139-stored',
      kind: 'ecg',
      expectedVersion: reviewedFileVersion,
      checksum: 'preserve',
      source,
      batchSamples: 256,
      native: { ...nativeOptions, fileName: explicitNativeName },
    },
  ),
}).device('stored');
await stored.start({}); // INFO,download,END and acknowledged link close before exposing data.
try {
  for await (const r of stored.stream('ecg')) await consume(r);
} finally {
  await stored.disconnect();
}
```

`nativeOptions` contains the selected live profile, device/link, identity pins and reply policy; source/signal are owned by this workflow. Optional `native.download` retains transfer budgets/awaited progress observers. Alternatively provide `bytes:authorizedRecordingBytes` with no `native` property. No file loader/backend is forced. Source parameters are pinned at definition time; common setup cannot retarget the user, device or filename. A byte-backed recording is snapshotted by the parser at startup.

`openViatomBp2wRecording(bytes,options)` is the pure bounded reader. The BP2W SDK constructors explicitly use the same underlying BP19 and ECG48 classes as BP2, so the independent binary decoder/cursor is shared once. The public profile/metadata remain BP2W-specific; this is not an assumed marketing alias. Exact file version/type and preserve-only integrity policy are required.

BP output includes original pressure/pulse/result/average/native flags and retains any bytes after its audited19-byte prefix. ECG output retains its48-byte header, 125 Hz signed waveform, original summary HR/diagnostic words, cable flag and reserved bytes. Device-local u32 measurement seconds are never adjusted using the host timezone. Diagnostic flags/sentinels are manufacturer-authored values, not computed diagnoses. Unknown bits remain present and file integrity remains unverified even when transport CRC and END succeed.

Finite getters use bounded waveform batches1..4096 (default 256). Summary HR is a single independent record with unknown cadence, not a reconstructed heart-rate trace. Profile streams end after one metadata result. `.api.connection().bytes()/metadata()/readBlock()/readHeartRateBlock()` retain native tools; `.acquisition()` returns source/transfer/cleanup receipts for native acquisition or null for supplied bytes. Native receipts omit a duplicate full-file body. Failed END or unacknowledged link cleanup prevents exposure of a reader.

## Efficiency,ownership and validation limits

BP2W shares the existing A5 framing/CRC/demand session, file-transfer engine, byte decoding and native ownership machinery. There are no new SDK imports, threads, idle timers, retries or hidden native installs. Individual operations, link cleanup, file allocation/chunk count/whole transfer time and awaited chunk observers keep their existing documented bounds. Forced/unsettled close quarantines the native link. The isolated import and aggregate entry share one error class and one lease registry, so they cannot steal each other's link.

SDK source/bytecode is inspected only; no vendor code executes or ships with this package. Reference:manufacturer [pinned SDK example](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c), its BP2W README/Activity and bundled1.3.9 class contracts. Binary/readable-file hashes and explicit shared-class evidence are recorded in `viatom-coverage.json#sourcePins.bp2w`. Synthetic native frames, stored files, common getters, ownership/cleanup, Capacitor-style facade and worker/HTTP checks substantiate code behavior. No real BP2W, current firmware, encrypted hardware or mobile driver acceptance is claimed; physical acceptance remains priority 1.

The selected plaintext sensor/config-read/file baseline is implemented. Wi-Fi/cloud provisioning, encrypted branches, measurement/configuration/reset writes and additional firmware/recording editions remain explicitly unsupported. The broader Wellue target is **still in progress**:LP-BP2W selected data is implemented separately; AirBP selected sensors are implemented; BP3 selected data is implemented; BPM188 selected live/history is implemented; PC60 selected live data is implemented; PC66 selected live data is implemented; PC68 selected live/query/stored data is implemented; PF/POD is next, followed by the relevant cuff/oximeter groups tracked in the numbered queue.

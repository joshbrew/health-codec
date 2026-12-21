# Muse S Athena: EEG, motion and optical acquisition

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal workflow](#minimal-workflow)
- [Exact native offerings](#exact-native-offerings)
- [Timing, native tools and delivery](#timing-native-tools-and-delivery)
- [Validation and remaining gates](#validation-and-remaining-gates)

</details>
<!-- end guide navigation -->

`brainFlowProfileDevice('muse-s-athena')` adds the Athena-specific native
driver, independent of the older Muse Bluetooth decoder. It requires an
official BrainFlow 5.22–5.23 native library matching the host OS/architecture.
No native binary or BrainFlow JS wrapper is bundled. Acquisition runs in the
existing isolated native host, with bounded reads, worker delivery and cleanup.

## Minimal workflow

```js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const head = createHealthApi({
  head: brainFlowProfileDevice('muse-s-athena', {
    metrics: ['eeg', 'nirs'],
  }),
}).device('head');

try {
  await head.start({
    libraryPath: brainFlowNativeLibrary,
    source: authorizedSource,
    params: {
      mac_address: selectedNativeAddress,
      other_info: 'preset=p1041;low_latency=false',
    },
  });
  const optical = await head.getNirs();
  const eeg = await head.getEeg();
  if (optical.status === 'ok') consumeOptics(optical.data.nirs, optical.raw);
  if (eeg.status === 'ok') consumeEeg(eeg.data.eeg, eeg.raw);
} finally {
  await head.disconnect();
}
```

Use native `mac_address` or `serial_number` (the SDK's advertised name/serial
selector). Either satisfies the profile selector requirement. When both are
present, the native driver prioritizes MAC. Explicit `allowDiscovery:true` is
required to omit both; host routing identifiers do not attest hardware identity.
`brainFlowProfiles[id].identityFields` lists accepted selectors for every
native profile. The profile owns board 67, presets and its minimum SDK version.

The native SDK's prepare sequence changes the headband's protocol/preset and
stops any previous acquisition. Own the device exclusively. Default native
startup is `preset=p1041;low_latency=true`; `other_info` preserves the SDK's
shorthand or `key=value` syntax unchanged. Health-codec does not silently change
these options. The pinned driver accepts `p20`, `p21`, `p50`, `p51`, `p60`,
`p61`, `p1034`, `p1035`, `p1041`–`p1046` and `p4129`. Optical output, emitter
settings and extra EEG values depend on the selected firmware preset. The
native parser validates options; accepted names do not prove firmware support.
Async status notifications are not reliable synchronous command replies.

## Exact native offerings

| Getter / BrainFlow preset | SDK rows and nominal rate | Limits |
| --- | --- | --- |
| `getEeg` / default 0 | Four named EEG rows, 256 Hz | Four additional EEG-like values remain in raw `other_channels`, not falsely promoted to named electrodes |
| `getAccelerometer`, `getGyroscope` / auxiliary1 | Three axes each, 52 Hz | Share one preset; use same-batch grouping for simultaneous motion |
| `getNirs` / ancillary2 | Sixteen canonical optical rows, 64 Hz | Raw optical intensities for host optics/NIR processing; not HbO/HbR, oxygen saturation, clinical perfusion or a synthetic PPG waveform |

All native rows stay in `raw`: default has 11 rows; auxiliary 9; ancillary 20.
Ancillary row 17 is the SDK's cached battery percentage; row 0 is the native
packet counter, row 18 the SDK timestamp and row 19 the software marker. Battery
starts at zero before the first decoded update; that is not proof of an empty
battery. No battery freshness or charging state is invented.

Athena emits4-, 8- or 16-channel optical packets. The SDK maps them into a fixed
sixteen-row matrix and zero-fills absent rows; zero is neither an active-emitter
flag nor missing-data proof. Its native optical scale is 1.0 over unsigned 20-bit
values. This route does not expose wavelength/optode geometry, original packet
tags or active-row masks. Some channels may represent ambient or other optical
measurements. Do not assign all sixteen rows a single wavelength or assume
they are all near-infrared. `getNirs` means raw optical access for that pipeline.
There is deliberately no `getPpg`/oxygenation/HRV inference on this profile.

The native parser scales EEG from 14-bit samples, and motion from signed 16-bit
values; `raw` is the unedited **SDK matrix**, not original ADC words or BLE bytes.
Unknown units remain `unknown` unless the host supplies verified row annotations.
The SDK skips DRL/reference tag0x53, unknown payloads and parts of status/battery
messages. Full original packet/status logs need a future independent Athena
transport/decoder route. Its earlier Muse characteristics and packed12-bit EEG
decoder must not be reused for Athena.

## Timing, native tools and delivery

The three presets have independent buffers/rates. Sequential EEG and optical
getters do not create a synchronized multimodal record. The SDK reconstructs
sample times from receive time and configured sampling rate; no hardware clock
alignment or verified UTC synchronization is asserted. Native instance-rate
readback and original static descriptions remain in descriptor metadata.
Hardware loss stays unknown even when the SDK counter appears continuous.

`groupBrainFlowProfileBatch(raw, head.api.profile())` projects selected metrics
in one preset without copying arrays. Same-preset getters consume different
batches. `.api.connection()` retains typed native reads, descriptors, software
markers and close; it is the health-codec native bridge, not the vendor's JS
BoardShim. Existing [server](../api/SERVER.md), [native bridge](../api/BRIDGES.md) and
[profile](BRAINFLOW-PROFILES.md) request/response, binary socket delivery,
authorization, leases and DSP workers apply unchanged. No idle draining or
new process per metric is added. SDK acquisition may still collect unselected
native streams; selected metrics bound the exposed read contract.

Playback is explicit: `playback:true` with `file`, `file_aux`, `file_anc` for
each selected preset. Its master board is 67 and its source remains a recording.
Every selected preset needs its own file; unrelated streams are not combined.

## Validation and remaining gates

Seven profile/selector/preset/raw-data checks plus actual SDK 5.23 three-preset
playback pass. Strict types expose `getNirs`/EEG/motion and reject invented
PPG/oxygen-saturation metric selection. All native matrix rows, optical values,
metadata/rate provenance and graceful process cleanup are checked. This does
not validate a physical Athena, radio, firmware configuration, wavelengths or
clinical interpretation. BrainFlow 5.22 headers were audited; actual native
acceptance used 5.23 on Windows. Other OS/radio binaries need device testing.

References: [pinned native driver](https://github.com/brainflow-dev/brainflow/blob/5.23.0/src/board_controller/muse/muse_athena.cpp),
[conversion constants](https://github.com/brainflow-dev/brainflow/blob/5.23.0/src/board_controller/muse/inc/muse_athena_constants.h),
[startup option parser](https://github.com/brainflow-dev/brainflow/blob/5.23.0/src/board_controller/muse/inc/muse_options.h),
[BrainFlow release notes](https://brainflow.org/2026-05-08-muse-anthena/).
[Machine-readable inventory](../../evidence/coverage/muse-athena-coverage.json) records descriptors,
source hashes and unresolved direct BLE/physical-data gates.

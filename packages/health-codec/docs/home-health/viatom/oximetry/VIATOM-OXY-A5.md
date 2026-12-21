# Common Oxy / selected A5 demand edition

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Identity, transport and metadata](#identity-transport-and-metadata)
- [Expected native I/O](#expected-native-io)
- [Native files and finite readers](#native-files-and-finite-readers)
- [Limits, workers and source evidence](#limits-workers-and-source-evidence)

</details>
<!-- end guide navigation -->

Public entry: `health-codec/local/viatom/oxy-models`; aggregate `health-codec/local/viatom` exports the identical factories. **`createViatomOxyA5` / `viatomOxyA5Device`**, profile **`oxy-a5-demand-sdk139-plaintext`**, select the common-Oxy SDK1.3.9 dispatcher's A5/E8FB demand branch. This uses the existing35-entry `viatomOxyModelProfiles` table, not the nine-entry OxyII product table. [Exact35 labels/IDs](VIATOM-OXY-MODEL-COVERAGE.md), [owned source](../../../../src/integrations/viatom/oxy-models/a5/README.md), [vendor queue](../VIATOM-SUPPORT.md).

Each model is an explicit caller policy, not proof every advertised/current firmware has this edition. Independently establish the selected plaintext E8FB contract and full native INFO before connecting. No discovery, classic/FE60 fallback, automatic feed enable, private authentication, clock/measurement/config/factory writes or hidden polling occurs.

```js
import { createHealthApi } from 'health-codec/api';
import { viatomOxyA5Device } from 'health-codec/local/viatom/oxy-models';

const ring = createHealthApi({
  ring: viatomOxyA5Device(
    { heartRate: true, ppg: 'raw-optical', profile: true },
    {
      profile: 'oxy-a5-demand-sdk139-plaintext',
      model: 'O2NCI',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      expectedInfoPayload: independentlyKnownInfo,
      source: {
        targetUserId: 'owner',
        connectionId: 'session',
        deviceId: authorizedDevice.id,
        transport: 'web-bluetooth',
      },
    },
  ),
}).device('ring');
await ring.start({});

try {
  const raw = await ring.getPpg();
  const native = ring.api.connection();
  const config = await native.getConfig();
  const parameters = await native.getParameters(); // optional native sleep summary is parameters.data.sleep
  consume(raw, config, parameters);
} finally {
  await ring.disconnect();
}
```

Only selected common getters exist. `oxygenSaturation`, `heartRate`, `ppg`, `activity`, `events` and `profile` use the familiar getters/streams. `ppg:true` means display waveform from 04; `ppg:'raw-optical'` means05/0701 unsigned IR/red/motion. The separate native 02 query exposes optional vendor sleep fields; no common sleep getter or invented sleep session/timing normalization is added to this demand profile.

## Identity, transport and metadata

Choose exactly one already-granted structural `device` or whole-session `openLink(signal,fail)`. Structural devices include browser/Capacitor facades supplied by the host. `expectedDeviceId` pins source/link identity; model names never substitute for it. The selected service/write/notify are `e8fb0001/0002/0003-a14b-98f9-831b-4e2941d01248`. The SDK's alternate-radio flag maps to A5 framing. There is no probing of 14839, FE60 or NUS. Native MTU/permissions remain host responsibilities; no browser MTU negotiation is claimed.

Setup sends E1 INFO only. Required `expectedInfoPayload` is copied before I/O. Stable hardware, firmware, bootloader, branch bytes, file version, device type, protocol and serial bytes are rechecked at setup, INFO refresh and before F1 listing. Calendar, negotiated packet length, reserved18..19/reserved33..36 and extensions are not identity pins. The selected demand decoder requires the existing strict ASCII serial subset; unsupported text fails. Full original INFO response remains available.

Metadata carries literal `model`, SDK ID, profile, `radio:'e8fb'`, `productFamily:'common-oxy'` and `storedOximetryFamily:'oxy'`. `family:'oxy2'` names the existing shared A5 envelope/data engine; it does not change the product selection or stored-file format. For example O2NCI48 and O2R WAVE222 retain concrete hints; O2MP is a distinct OxyII selection. All 35 labels share this one table and independently selected transport policy.

## Expected native I/O

| Method | Readonly request | Expected output |
| --- | --- | --- |
| `metadata()` | None | Cached checked INFO, complete INFO frame, selected product/radio/body metadata |
| `getInfo()` | E1 | Complete binary INFO, stable pins rechecked |
| `getConfig()` | 00 | `ViatomOxyA5Config`:full SDK12-byte config, opaque extensions and raw bytes |
| `getParameters()` | 02 | `{data,frame,source}` with complete parameter/native sleep layout |
| `read()` | 04 | 20-byte parameter prefix plus exact six-byte wave offset/count header and byte-wide values |
| `getRawPpg()` | 05, payload0701 | LE16 count, exact nine-byte unsigned IR LE32/red LE32/motion-u8 rows; zero-count data is valid |
| `getBattery()` | E4 | Native state, percent, millivolts and raw bytes |
| `listFiles()` | E1 then F1 | Exact count/16-byte-slot native names/raw response; explicit host-prepared access required |
| `readFile(name,options)` | F2/F3/F4 | Complete original bytes, START/END frames, declared byte count/chunks and source identity |
| `stats()` / `close()` | None /owned cleanup | Counters /awaited link, file-read and forced-cleanup receipt |

The SDK config constructor reads bytes 0..11 even though its dispatcher guard checks only nine. The new selected decoder requires12; it does not use the generic40-byte config contract. Byte 0 preserves the complete `switches` word plus neutral `spo2Switch.bit0/bit1`, `heartRateSwitch.bit4/bit5` and `unknownSwitchBits` (maskCC). Bytes 1..7 are SpO2 low threshold, HR low/high, motor, buzzer, display and brightness. Bytes 8..11 remain `storageIntervalRaw`, `utcRaw`, `autoSwitchRaw`, `algorithmAveragingTimeRaw`; no unestablished units or UTC conversion. `extensions` and `raw` preserve the whole payload. No setters are exposed.

Parameter02 uses the same audited `doad.final` payload as automatic17, so it calls one existing parameter decoder. It preserves duration LE32 and separate signed SDK view, status, sensor, SpO2, PI raw/percent, pulse LE16, full flags and bit0, motion, battery and all four two-bit interval states from byte 14. Bodies under15 reject. At 80 bytes the optional native sleep summary retains words28..51, start/end/awake/deep/light/total, wake count 52, quiet68, sleep state69 and all untouched source bytes. Shorter bodies return `sleep:null`, not fabricated zeros. Source epochs/units/clinical meaning remain unresolved. Combined04 additionally requires its full wave header even for zero samples; full wave bytes including 156/246 stay unmodified.

Raw optical uses the canonical A5 optical decoder and its existing literal command 05/profile hints. Full unsigned words and zero-copy signed SDK views coexist; there is no classic short-ACK union, display interpolation, filtering, calibration or assumed150 Hz rate. Source status/counter/frame and host receipt/delivered-row clocks survive. No native continuity/loss/acquisition clock is invented. `getParameters()` and other controls share the same exclusive transaction owner as reads/files; concurrent operations report busy rather than interleave requests.

## Native files and finite readers

Without `fileAccess`, F1/download access reports `access-required` and leaves the live session intact. Supply `{mode:'host-prepared-plaintext',maxChunkBytes:...}` only when the host already established that exact session state. This is a host assertion, not an authentication implementation. Native no-reply, key-reply, HID and automatic authentication inputs reject for this selected plaintext profile; unknown manufacturer app-key schemes are not inferred.

F1 has a count byte followed by exactly 16-byte native slots. The selected reader accepts bounded ASCII native names and preserves duplicate order, slot bytes and unknown sizes; it never appends extensions or truncates names. F2 uses the existing20-byte known-name/start-offset request; F3 offsets advance monotonically. Native observer callbacks are awaited without prefetch. Complete declared bytes and acknowledged F4 END are required before success. Whole-transfer cancellation/deadlines and cleanup are canonical, not duplicated.

The pinned common A5 END handler decodes **`OxyFile/doae.dofd`**, not the OxyII ten-byte-header/48-byte-trailer body. For the established finalized versions 3/5/mode 0, use `openViatomRecording(download.bytes,{family:'oxy'})` or the existing `viatomRecordingDevice` with an app-owned complete-download loader. Use `metadata().storedOximetryFamily` as the documented selection cue, not `download.family` (which identifies the wire engine). Explicit versions/mode checks still apply. Unknown bodies remain raw/unsupported; no file auto-detection is added. Await clean native link close in a loader before exposing a finite recording. A native filename/device serial does not by itself authorize a person/account association.

## Limits, workers and source evidence

Defaults/maxima remain the canonical demand engine's5s/300s operation timeout, 2s/30s close timeout, 8192/65535-byte payload and 0..1000 ms optional write pause. This binding requires at least 38-byte payload capacity and bounds independent INFO pins to 8192. Config snapshots cap8192. File defaults 4 MiB/8192 chunks/120s, max 64 MiB/65536 chunks/3600s; host chunk assertion accepts1..512 bytes. Exact count/alignment/CRC/status/echo checks reject instead of silently truncating. Frame parsing and payload conversion are linear; no background queue, extra sample history or implicit poller is added.

Definitions do no I/O until started. The existing [worker/demo server](../../../api/SERVER.md) accepts `{ring:{device:viatomOxyA5Device(mapping,options),setup:{}}}`; the same common getters preserve typed arrays and raw metadata over authenticated HTTP/sockets. Open host-native providers inside that worker where supported. Granted browser/plugin objects are not assumed transferable. Backend loading/permissions and HTTP authorization remain the host's explicit choices; the main package adds no runtime dependency/download.

Evidence:the pinned [manufacturer example](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c), SDK1.3.9 AAR SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. Static registry/dispatcher/connection callback/manager inspection traces the 35 labels through `doah.doab` and `doed()` to A5. Request/frame classes, shared INFO/combined/optical/parameter/config parsers and F1..F4/classic Oxy body selection were inspected; hashes are in `viatom-coverage.json#sourcePins.oxyA5Demand`. No SDK class was executed, installed or redistributed; no private key material was inspected. Four-boolean automatic remains an inherited base no-op, so no common automatic alias is present. Vendor private encryption, other radios/firmware/filename/body editions, unestablished physical units and current physical/mobile/sustained recovery acceptance remain explicit limits.

Implementation uses one parent `client.ts` owned session with internal source-specific config/parameter/live bindings. Public generic `createViatom` keeps its existing contract. Parent `a5-binding.ts` now snapshots common and OxyII demand identity/options; model tables/profile/auth restrictions stay local. Public hints expose native config/parameter methods only where bound; internal session tools are not public imports.

Validation:14 new main tests plus 111 affected generic/classic/FE60/OxyII demand/native file/auth/HID/stored-PPG checks; one new authenticated separate-worker HTTP check, two worker regressions and 11 cipher-provider regressions. All 35 structural GATT selections and 35 finalized native file transfers, 256 config switch values, 256 interval-state patterns, both short/extended parameter bodies, strict common combined-wave lengths, stable/volatile pins, snapshots/ownership/busy/cancel/deadline/fault/END cases and positive/negative public type hints pass. Physical acceptance stays priority 1, last. Group 12 remains active for S3-specific stored sleep.

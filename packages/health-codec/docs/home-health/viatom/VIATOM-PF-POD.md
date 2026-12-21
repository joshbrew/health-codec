# Wellue/Viatom classic PF/POD oximeters

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Selected models and the important branch boundary](#selected-models-and-the-important-branch-boundary)
- [Compact common workflow](#compact-common-workflow)
- [Typed native tools and expected payloads](#typed-native-tools-and-expected-payloads)
- [Common getters,retention and clocks](#common-gettersretention-and-clocks)
- [Bounds,workers and packaging](#boundsworkers-and-packaging)
- [Evidence,validation and remaining work](#evidencevalidation-and-remaining-work)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/pf-pod` implements the selected **SDK1.3.9 plaintext AA55 live-data baseline for 17 explicit classic PF/POD model selections**. The aggregate `health-codec/local/viatom` exports the same factories. [Owned sources](../../../src/integrations/viatom/pf-pod/README.md), [shared engine](../../../src/integrations/viatom/pc-oximetry/README.md), [remaining model queue](VIATOM-SUPPORT.md).

These are reviewed SDK policies, not 17 physical/current-firmware acceptances. Model names select a protocol policy; they do not establish authorization or identify a particular sensor. This folder owns its model table, profile and public hints while using the same canonical PC oximetry engine as PC60/PC66.

## Selected models and the important branch boundary

| Explicit `model` | SDK model ID | Public SDK constant |
| --- | --- | --- |
| POD-2B | 35 | `MODEL_POD2B` |
| POD-1 | 37 | `MODEL_POD_1W` |
| PF-10 | 57 | `MODEL_PF_10` |
| PF-20 | 58 | `MODEL_PF_20` |
| S5W | 70 | `MODEL_S5W` |
| S6W | 80 | `MODEL_S6W` |
| S7W | 81 | `MODEL_S7W` |
| S7BW | 83 | `MODEL_S7BW` |
| S6W1 | 84 | `MODEL_S6W1` |
| PF-10AW | 85 | `MODEL_PF_10AW` |
| PF-10AW1 | 86 | `MODEL_PF_10AW1` |
| PF-10BW | 87 | `MODEL_PF_10BW` |
| PF-10BW1 | 88 | `MODEL_PF_10BW1` |
| PF-20AW | 89 | `MODEL_PF_20AW` |
| PF-20B | 90 | `MODEL_PF_20B` |
| POD-1W-WU | 140 | `MODEL_POD_1W_WU` |
| S5W-VU | 141 | `MODEL_S5W_VU` |

Every selected model uses Nordic UART service `6e400001-b5a3-f393-e0a9-e50e24dcca9e`, write `6e400002-…`, notify `6e400003-…`, F0 serial and F0 INFO. The frozen `viatomPfPodProfiles` table exposes each exact model ID, GATT and identity policy. IDs describe the reviewed SDK registry; they are not device-reported serials or wire model fields. No FFF fallback, name-based detection or `_SN` advertising-name aliases are accepted.

**PF-10AW1 and PF-10AW-1 are different branches.** The following five selections are not implemented by this entry:

| Separate A5 model | SDK ID | Audited separate branch |
| --- | --- | --- |
| PF-10AW-1 | 123 | A5, `doab.dofl`, service `e8fb0001-a14b-98f9-831b-4e2941d01248` |
| PF-10BWS | 126 | Same separate A5 branch |
| SA10AW-PU | 133 | Same separate A5 branch |
| PF10BW-VE | 134 | Same separate A5 branch |
| PF10AW-ME | 181 | Same separate A5 branch |

Those five now have their own implemented [A5 live/query/file/recording entry](VIATOM-PF10AW1.md). Their passive SpO2/pulse fields differ from the classic payloads. Their file list and F2/F3/F4 recording path must not be copied onto classic devices. The selected PF/POD baseline is implemented across both branches; OxySmart selected live data is implemented; SP20 selected sensor/query data is implemented; ring/overnight variants are next.

## Compact common workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomPfPodDevice } from 'health-codec/local/viatom/pf-pod';

const finger = createHealthApi({
  finger: viatomPfPodDevice(
    { oxygenSaturation: true, heartRate: true, ppg: true, events: true },
    {
      profile: 'pf-pod-sdk139',
      model: 'PF-10AW1',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      expectedSerialPayload: knownNativeSerialReplyBytes,
      expectedInfoPayload: knownNativeInfoBytes,
      source: {
        targetUserId: 'owner',
        connectionId: 'session',
        deviceId: authorizedDevice.id,
        transport: 'bluetooth',
      },
      streams: { parameters: true, wave: true },
    },
  ),
}).device('finger');
await finger.start({});

try {
  for await (const r of finger.stream('events')) await consume(r.raw);
} finally {
  await finger.disconnect();
}
```

Supply one already authorized browser/Capacitor-compatible `device` or `openLink(signal,fail)` from the host's chosen BLE provider. Imports start no chooser, scan, login, backend download or idle timer. `targetUserId` associates the sensor with an application account; the sensor does not authenticate that account. Platform permissions and device/patient authorization belong to the host.

Setup subscribes, reads F0/02 serial, then F0/01 INFO. Both **complete reply bodies** must exactly match the supplied bytes before any optional stream writes. Options snapshot both buffers, source and stream settings before connecting. INFO is at least three bytes; serial is at least two. Wrong selected link, model/profile, serial or INFO fails. Pins are explicit authorization context, not cryptographic attestation. Obtain device-specific known values through an authorized host workflow; the SDK model inventory does not supply them.

## Typed native tools and expected payloads

```js
import { createViatomPfPod } from 'health-codec/local/viatom/pf-pod';

const native = createViatomPfPod(options);
await native.ready;

try {
  const info = await native.getInfo();
  const serial = await native.getSerial();
  const branch = await native.getBranch();
  await native.setStreaming('wave', true);
  await native.heartbeat(); // One explicit request;no timer.
  const reading = await native.read(); // One queued packet,or null immediately.
} finally {
  await native.close();
}
```

The common handle exposes the same typed tools on `.api.connection()`. Query/control responses are `{data,frame}` with original wire/body bytes. INFO/serial re-reads enforce the original pins. `metadata()` and common `getProfile()` do not send a request. Public profile is `pf-pod-sdk139`, model is the 17-label union, frame family is `pf-pod`, reading kind is `pf-pod-data`. There is one native `.api` property.

| Native message | Selected expected body and output |
| --- | --- |
| F0/01 INFO | Software bytes 0/1, hardware byte 2, native name remainder; full raw bytes, SDK decimal-nibble version strings, printable-ASCII-or-null name and exact Java signed-byte-to-char name view |
| F0/02 serial, F0/41 branch | Full original bytes and printable-ASCII-or-null view; no trimming or account/model inference |
| 0F/01 parameters | Minimum 6 bytes:SpO2 u8 at 0, pulse LE16 at 1, PI u8 at 3 divided by 10, status flags4, battery/status 5; full raw/extensions |
| 0F/02 wave | Minimum 5 bytes:first 5 original source bytes, SDK low7-bit samples, high bits separately, remaining extensions |
| F0/03 battery | Quarter code 0..3 gives a25-percentage-point range; other codes retained with null range |
| 0F/21 working status | Minimum 4 bytes:mode, step, parameter1, parameter2; known mode 1 spot-check, 2 continuous, 3 menu, otherwise null |
| 0F/20 optical frequency | Body4..7:red LE16 at 0, infrared LE16 at 2; body8+:infrared LE32 at 0, red LE32 at 4; unsigned source words, SDK signed 32 views, extensions; units unestablished |
| 0F/04, 0F/05 stream ACK | Parameter/wave ACK and complete body; not evidence that subsequent samples arrive |
| 0F/00 heartbeat | Complete reply body, not a sensor measurement |
| Other type/message pairs | Typed opaque body and full frame; no guessed layout |

The manufacturer's shared classic section documents parameters at nominal 1 Hz and waveform at nominal 50 Hz. Pulse is actually read as a complete16-bit word despite documented0..511 bpm. All 0..65535 values survive with a separate out-of-range flag. SpO2 outside0..100 also survives and is flagged. Zero SpO2/pulse/PI is invalid according to that section. Probe-off/searching are flags bits 1/2; battery quarter is byte 5 bits 6–7. Every original byte remains available.

Wave `sourceSamples` preserves all 8 bits; `samples` preserves the SDK's `source&127` view; `highBits` preserves the unestablished high-bit meaning. No implicit filtering, resampling, HRV calculation or calibration is applied. Optical-frequency words do not establish calibrated NIR/fNIRS coverage. Working-status fields and device-authored analysis codes remain mode-dependent native data, not a library diagnosis.

## Common getters,retention and clocks

`viatomPfPodDevice(mapping,options)` exposes only selected common methods in hints:

- `oxygenSaturation:true` → `getOxygenSaturation()`:one-point `Uint8Array`, percent unit, invalid/out-of-range masks and complete correlated parameter object.
- `heartRate:true` → `getHeartRate()`:one-point `Uint16Array`, bpm unit, the same masks and complete correlated parameters.
- `ppg:true` → `getPpg()`:five full-source/SDK samples, high bits, extensions, retained start index, nominal 50 Hz metadata and `cadenceVerified:false`.
- `events:true` → `getEvents()`:canonical events with complete native reading/frame and code system `viatom/pf-pod-message`.
- `profile:true` → `getProfile()`:selected model, checked identity and automatic-behavior metadata without consuming a packet.

All sensor getters consume one shared bounded FIFO. Separate HR/SpO2 calls consume separate parameter packets; use one correlated `parameters` object or native events when values must share a packet. There is no replay, prefetch or separate unbounded queue per getter. Nonmatching reads count visibly and retain the 4096-reading bound.

There is no established native packet timestamp or sequence. Readings use host-receipt UTC milliseconds. Wave sample indexes count retained host samples; they do not reconstruct loss. `continuity:'not-established'` and `cadenceVerified:false` remain explicit; nominal rates are not measured clocks.

Default setup is passive after serial/INFO. `streams:{parameters:true,wave:true}` opts into acknowledged writes after the pins pass; false disables that feed; omission sends no corresponding write. Optional `heartbeatIntervalMs:5000` accepts1000..60000 ms and uses the shared owned timer. It waits for a settled request, schedules one at a time, counts skipped busy ticks and stops on fault, abort or close. Omitting it creates no timer. Manual `heartbeat(intervalByte)` accepts a raw0..255 native byte, default 5, without guessing a timing conversion. Closing reports `nativeAcquisitionStopped:false`; transport closure is not a physical acquisition-stop guarantee.

## Bounds,workers and packaging

One canonical `pc-oximetry` engine owns AA55 framing, typed payloads, common projection and native lifecycle. PF/POD owns only model policy and public bindings. Fixed 259-byte decoder scratch, 1 MiB/256-frame push limits, terminal corruption errors, default 128/hard 4096-frame O(1) ring, shared command ownership, deadlines, cancellation and forced-close quarantine remain unchanged. Writes obey the smaller of 20 bytes and link capacity; bounded pauses are optional. Request timeout defaults 5 seconds/hard 300; cleanup defaults 2 seconds/hard 30.

Register `oximeter:{device:viatomPfPodDevice(mapping,options),setup:{}}` in an ordinary [demo-server worker module](../../api/SERVER.md). The same definition works through authenticated HTTP/socket handles with canonical typed-array/raw-frame serialization. Browser/mobile permissions remain on their platform; Node injects a BLE provider. No vendor SDK or model backend is bundled or installed. The isolated import is inert and shares aggregate factory/error/connection ownership.

## Evidence,validation and remaining work

The pinned [manufacturer classic PC60/PF/POD section](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md) lists the 15 primary selections with shared NUS/live events. SDK1.3.9 `Bluetooth` adds explicit POD-1W-WU140 and S5W-VU141 constants. Registry `doa.doac` routes every selected ID to `doab.dofd`; its connection selector chooses `doab.dofe`/NUS and `doan` chooses F0 serial+INFO. These IDs are outside the exceptional0F set60/97/98/109/215. The separate five-model A5 branch maps to `doab.dofl`/`doab.dofm`. Class/source hashes and exact scope are recorded in `viatom-coverage.json#sourcePins.pfPod`. Inspection was static; no vendor SDK execution, installation or redistribution.

Validation:11 new focused checks, 34 affected PC60/PC66 regressions, strict public hints, and one actual separate-worker/authenticated HTTP check plus two existing worker/HTTP regressions pass. Every selected model is tested through native setup and structural browser/Capacitor-compatible GATT. Checks also cover all 65536 pulse words, all 256 status/PI/battery/wave source values, independent CRC/request vectors, every frame split, identity snapshots, wrong branch rejection, small writes, bounds, fault cleanup, ownership, deadlines and heartbeat cancellation.

The selected classic live baseline is implemented. **PF/POD selected data-access baseline is implemented across 17 classic plus 5 A5 policies. OxySmart selected live data is implemented; SP20 selected sensor/query data is implemented; ring/overnight variants are next.** Classic stored-history/log/config/clock/measurement controls are not established by this section. Encrypted/other firmware editions, unknown wave-bit/clock/loss/optical semantics and real hardware/mobile-driver/sustained-recovery acceptance remain explicit limits. Physical acceptance stays priority 1, last.

# Wellue/Viatom PC66 family

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact common workflow](#compact-common-workflow)
- [Identity and native API](#identity-and-native-api)
- [Complete live-data contracts](#complete-live-data-contracts)
- [Common getters,clocks and streaming](#common-gettersclocks-and-streaming)
- [Bounds,workers and source ownership](#boundsworkers-and-source-ownership)
- [Evidence,validation and remaining scope](#evidencevalidation-and-remaining-scope)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/pc66` implements the selected **SDK1.3.9 plaintext live-data baseline for PC-66B and PC66B-VE**. The aggregate `health-codec/local/viatom` exports the same factories. [Owned sources](../../../../src/integrations/viatom/pc66/README.md), [shared engine](../../../../src/integrations/viatom/pc-oximetry/README.md), [remaining model queue](../VIATOM-SUPPORT.md).

These are two explicit SDK model selections, not two physical/current-firmware acceptances. PC66 owns its model, GATT and identity policy. It shares the reviewed AA55 payload engine with PC60; it does not impersonate a PC60 model or accept a PC60 profile during setup.

## Compact common workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomPc66Device } from 'health-codec/local/viatom/pc66';

const oximeter = createHealthApi({
  finger: viatomPc66Device(
    { oxygenSaturation: true, heartRate: true, ppg: true, events: true },
    {
      profile: 'pc66-sdk139',
      model: 'PC-66B',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      expectedInfoPayload: knownNativeInfoBytes,
      expectedSerialPayload: knownNativeSerialReplyBytes,
      source: {
        targetUserId: 'owner',
        connectionId: 'session',
        deviceId: authorizedDevice.id,
        transport: 'bluetooth',
      },
      streams: { parameters: true, wave: true }, // Explicit opt-in after identity reads.
      // heartbeatIntervalMs:5000, // Optional owned heartbeat for accepted firmware.
    },
  ),
}).device('finger');
await oximeter.start({});

try {
  for await (const r of oximeter.stream('events')) await consume(r.raw);
} finally {
  await oximeter.disconnect();
}
```

Use `model:'PC66B-VE'` for the separately selected VE policy. Both selected policies use service `0000FFF0`, write `0000FFF2`, notify `0000FFF1`, with suffix `-0000-1000-8000-00805F9B34FB`. `viatomPc66Profiles` exposes the frozen table. There is no Nordic-UART fallback, model auto-detection or acceptance based only on an advertised name/shared UUID.

Provide exactly one already granted browser/Capacitor-compatible `device` or owned `openLink(signal,fail)` host link. No chooser, scan, backend/SDK installation, account login or background sampling starts on import. Native permissions and patient/device authorization remain with the host. `source.targetUserId` is an explicit application association; the sensor does not authenticate that account.

## Identity and native API

Setup subscribes, requests native F0/02 serial, then native F0/01 INFO. Both **complete reply bodies** must exactly match `expectedSerialPayload` and `expectedInfoPayload` before optional stream writes. Options snapshot the buffers, source and stream choices before connecting. Missing serial bytes, wrong model/profile, INFO/serial mismatch or wrong selected link fails. Pins are authorization context, not cryptographic attestation. The SDK registry/model names do not supply known device-specific firmware or serial values; the application must supply its authorized expected replies.

F0 INFO requires at least three bytes:software bytes 0/1, hardware byte 2, and original name bytes thereafter. The decoder retains full bytes, SDK decimal nibble strings, printable-ASCII-or-null name and the SDK's exact Java signed-byte-to-character name view. Version strings are not semantic-version comparisons. The host's Bluetooth name never replaces native name bytes. Serial and branch bytes are not trimmed, re-encoded or guessed from names.

```js
import { createViatomPc66 } from 'health-codec/local/viatom/pc66';

const native = createViatomPc66(options);
await native.ready;

try {
  const info = await native.getInfo();
  const serial = await native.getSerial();
  const branch = await native.getBranch();
  await native.setStreaming('wave', true);
  await native.heartbeat(); // Manual call;does not create a timer.
  const packet = await native.read(); // One queued native packet,or null immediately.
} finally {
  await native.close();
}
```

Common handles expose the same native connection on `.api.connection()`. `getInfo()`, `getSerial()`, `getBranch()`, `setStreaming()` and `heartbeat()` return typed `{data,frame}` responses with original wire bytes. INFO/serial re-reads enforce the original pins. `metadata()` and common `getProfile()` do not send a request. Output profile/model/frame hints remain PC66-specific:profile `pc66-sdk139`, model `PC-66B|PC66B-VE`, frame family `pc66`, reading kind `pc66-data`. One canonical `.api` property owns native access.

## Complete live-data contracts

| Native message | Selected expected body and output |
| --- | --- |
| F0/01 INFO | 2 software bytes, 1 hardware byte, name remainder; all raw/nibble/name views |
| F0/02 serial; F0/41 branch | Original full bytes, printable-ASCII-or-null view; no inferred product/account |
| 0F/01 parameters | Minimum 6 bytes:SpO2 byte 0, pulse LE16 at 1, PI byte 3 divided by 10 for percent, status flags byte 4, battery/status byte 5, extensions retained |
| 0F/02 waveform | Minimum 5 bytes:first 5 full source bytes, SDK `source&127` samples, high bits separately, and original extension bytes |
| F0/03 battery | Quarter code 0..3 gives a25-percentage-point range; unknown code retained with null range |
| 0F/21 working status | Minimum 4 bytes:mode, step, parameter1, parameter2; mode 1 spot-check, 2 continuous, 3 menu, otherwise null |
| 0F/20 optical frequency | Body4..7:red LE16 at 0, infrared LE16 at 2; body8+:infrared LE32 at 0, red LE32 at 4; unsigned source words, SDK signed 32 view and extensions |
| 0F/04 /0F/05 stream ACK | Parameter/wave ACK with original body; does not guarantee future data arrival |
| 0F/00 heartbeat | Original reply bytes; not a sensor measurement |
| Other type/message pairs | Typed opaque payload plus full native frame; unknown structures are not silently decoded |

The SDK documents SpO2 updates at 1 Hz and five-sample waveform packets at nominal 50 Hz. It reads all 16 pulse bits despite documenting0..511 bpm. The API retains all 0..65535 pulse values and separate `pulseOutsideDocumentedRange`; SpO2 outside0..100 is also retained and flagged. Zero is reported invalid for SpO2, pulse and PI according to the public documentation. Probe-off and pulse-searching are byte 4 bits 1 and 2. Byte 5 bits 6–7 form the battery quarter; the entire byte remains available. These are source-authored values and diagnostics, not an inferred clinical-validity decision.

The stripped waveform view is not the full ADC word. `sourceSamples` preserves every original byte; `samples` preserves the SDK's low-seven-bit amplitude view; `highBits` exposes the unestablished high-bit meaning without inventing a marker or filter. No implicit filtering, resampling, HRV calculation or calibration changes raw data. Optical-frequency fields have unestablished units/calibration; they are not a calibrated NIR/fNIRS API.

Working status retains all mode-dependent fields and extensions. For spot-check, step 0 is idle, 1 preparing, 2 measuring with parameter1 countdown, 3 result with SpO2/pulse parameters, 4 device-authored analysis-result code, and 5 finish. Unknown codes stay raw; the library does not present device analysis codes as its own diagnosis.

## Common getters,clocks and streaming

`viatomPc66Device(mapping,options)` exposes only selected common methods in hints:

- `oxygenSaturation:true` → `getOxygenSaturation()`:one-point `Uint8Array`, percent unit, zero-invalid/out-of-range masks and the complete correlated parameter object.
- `heartRate:true` → `getHeartRate()`:one-point `Uint16Array`, bpm unit, zero-invalid/out-of-range masks and the same complete parameter shape.
- `ppg:true` → `getPpg()`:five full-source/SDK waveform samples, high bits, extensions, host-retained start index and nominal 50 Hz metadata.
- `events:true` → `getEvents()`:canonical event batch with original native reading/frame, status, battery, optical or opaque payload; code system `viatom/pc66-message`.
- `profile:true` → `getProfile()`:selected model/checked identity/automatic-behavior metadata without consuming a sensor packet.

All sensor getters share one FIFO and consume new native packets. They do not replay cached values or duplicate one parameter result across separate SpO2/HR calls. Read one returned correlated `parameters` object or consume native events once when values must share a source packet. Nonmatching reads are visibly counted/skipped with the existing4096-reading bound. There is no second unbounded per-getter queue.

These packets have no established native timestamp/sequence. Raw readings use host-receipt UTC milliseconds. Wave `startIndex`/native `waveStartIndex` counts host-retained samples only; it does not reconstruct loss or prove continuity. `cadenceVerified:false` and `continuity:'not-established'` remain explicit. Nominal sensor rate is not a measured clock.

Default setup is passive after identity reads. `streams:{parameters:true,wave:true}` opts into acknowledged feed-enable writes after the pins pass; false explicitly disables a feed, and an omitted property sends no corresponding write. Native `setStreaming()` exposes the same controls. No clock/reset/serial/code/measurement command is silently sent.

`heartbeat()` manually sends0F/80 with native interval byte 5 by default; its optional argument is a raw0..255 byte, not a guessed timing conversion. `heartbeatIntervalMs:5000` opts into the shared owned host timer, accepting1000..60000 ms. It starts after readiness, schedules again only after the prior operation settles, skips busy command ticks visibly, and stops on parent abort, disconnect or fault. Failed heartbeats close the session without retry/reconnect. `stats()` reports successful automatic heartbeats and skipped ticks. Omitting the option creates no idle timer. Neither heartbeat nor feed disable proves that physical acquisition stopped; `close()` reports `nativeAcquisitionStopped:false` and does not secretly send stream-control writes.

## Bounds,workers and source ownership

The shared `pc-oximetry` engine owns one strict AA55/type/u8-length/message/body/reflectedCRC8 decoder, one set of typed payload contracts, one bounded O(1) ring and one common projection. PC60 and PC66 folders own explicit policies and public bindings. There is no duplicated PC60 acquisition implementation, second schema or compatibility mode. PC80 contributes only its reviewed reflectedCRC8 primitive; its own framing/payloads remain separate.

Length includes message+body+CRC:2..255 gives6..259 total bytes. Decoder scratch is fixed 259 bytes, push limit 1 MiB/256 frames, and corruption is terminal rather than silently resynchronized. Native queue default 128, hard 4096; overflow fails rather than overwriting a result. Request/write timeout defaults 5 seconds, hard 300; cleanup defaults 2 seconds, hard 30. Writes respect the smaller of 20 bytes and link capacity, with optional bounded pauses. Shared GATT/command ownership handles fragmented/coalesced input, exclusive operations, cancellation, late providers, settled writes and forced-close quarantine across entries/families.

Register `oximeter:{device:viatomPc66Device(mapping,options),setup:{}}` in an ordinary [demo-server worker module](../../../api/SERVER.md) to expose the same definition through authenticated HTTP/socket handles. Browser/Capacitor permission acquisition stays on its platform; Node hosts inject their chosen BLE provider. Typed arrays and original frames use the existing canonical wire format. There is no PC66 backend/runtime dependency to download, and the public import is inert.

## Evidence,validation and remaining scope

The pinned [manufacturer PC66/PC60 API section](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md) documents PC-66B's FFF0 radio path and shared live events. SDK1.3.9 `Bluetooth` identifies PC-66B model42 and PC66B-VE model162. Registry `doa.doac` maps **both** to dispatcher `doab.dofd`; that dispatcher's manager selection uses `doab.dofh`/FFF0 for these models, and its INFO selection uses F0 serial+INFO rather than the exceptional0F model set. Frame/request/data constructors and prior CRC-table audit establish the shared layouts. Class/source hashes are recorded in `viatom-coverage.json#sourcePins.pc66`. Static inspection only; no vendor SDK execution, installation or redistribution.

Validation:14 new focused checks cover both model policies, independent request/fragment vectors, all 65536 pulse words, all 256 source-byte/flag/wave projections, exact pins, structural browser/Capacitor-compatible GATT, small writes, common/raw/family output, ring wrap, ACK/optical fields, malformed/overflow/encryption rejection, exclusive queries, cancellation/deadline/shared ownership and heartbeat abort cleanup.80 affected PC60/BPM188/PC80 regression checks and strict concrete-method/serial-required hints pass. An actual separate worker/authenticated HTTP check and two existing PC60/BPM188 worker/HTTP regressions pass. Package checks exclude SDK/test/temp artifacts and credentials.

The selected plaintext live-data baseline is implemented. Real hardware/current firmware/mobile-driver acceptance remains priority 1, last. Historical files/log retrieval is not established by this SDK section and is not invented. Other PC66 variants, encrypted/auth editions, unknown high-bit/cadence/clock/optical semantics, sustained throughput and recovery remain explicit limits. **PC68 selected live/query/stored data is implemented; PF/POD selected data-access baseline is implemented; OxySmart selected live data is implemented; SP20 selected sensor/query data is implemented; ring/overnight variants are next; the broader Wellue target and priority 2 remain active.**

# Wellue/Viatom OxySmart

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact common workflow](#compact-common-workflow)
- [Native API and expected payloads](#native-api-and-expected-payloads)
- [Common getters,clocks and retention](#common-gettersclocks-and-retention)
- [Bounds,workers and evidence](#boundsworkers-and-evidence)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/oxysmart` implements the selected **SDK1.3.9 plaintext live-data baseline for OxySmart model14**. The aggregate `health-codec/local/viatom` exports the same factories. [Owned sources](../../../../src/integrations/viatom/oxysmart/README.md), [shared engine](../../../../src/integrations/viatom/pc-oximetry/README.md), [remaining model queue](../VIATOM-SUPPORT.md).

This is one explicitly reviewed model/protocol policy, not physical/current-firmware acceptance or support for every similarly named oximeter. `model:'OxySmart'`, profile `oxysmart-sdk139`, frame family `oxysmart` and reading kind `oxysmart-data` remain concrete in public hints. OxySmart owns its selection and public binding while using the canonical PC oximetry payload/acquisition engine.

## Compact common workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomOxySmartDevice } from 'health-codec/local/viatom/oxysmart';

const ox = createHealthApi({
  ox: viatomOxySmartDevice(
    { oxygenSaturation: true, heartRate: true, ppg: true, events: true },
    {
      profile: 'oxysmart-sdk139',
      model: 'OxySmart',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      expectedSerialPayload: knownFullNativeSerialReply,
      expectedInfoPayload: knownFullNativeInfoReply,
      source: {
        targetUserId: 'owner',
        connectionId: 'session',
        deviceId: authorizedDevice.id,
        transport: 'bluetooth',
      },
      streams: { parameters: true, wave: true },
      // heartbeatIntervalMs:5000, // Explicit optional host timer.
    },
  ),
}).device('ox');
await ox.start({});

try {
  for await (const packet of ox.stream('events')) await consume(packet.raw);
} finally {
  await ox.disconnect();
}
```

Provide exactly one already granted browser/Capacitor-compatible `device` or injected `openLink(signal,fail)` from the host's chosen BLE provider. Imports start no scan, chooser, login, backend download or timer. Platform permissions and patient/device authorization stay with the host. `targetUserId` is an explicit application association; the sensor does not authenticate that account.

The frozen `viatomOxySmartProfiles.OxySmart` policy selects SDK model14, service `6e400001-b5a3-f393-e0a9-e50e24dcca9e`, write0002, notify0003, F0 serial and F0 INFO. This model ID is SDK registry evidence, not reported device identity. No FFF fallback, advertised-name matching, case alias or shared-UUID product detection is used.

Setup subscribes, requests F0/02 serial, then F0/01 INFO. Both **complete reply bodies** must match the expected bytes before optional feed writes. INFO requires at least 3 bytes and serial at least 2; both are snapshotted with source/stream settings before I/O. Wrong selected link, model/profile or either pin fails. These are caller authorization pins, not cryptographic attestation. The SDK inventory does not supply device-specific expected values.

## Native API and expected payloads

The common handle exposes `.api.connection()`. Direct users can call `createViatomOxySmart(options)`, await `.ready` and close in `finally`. Native methods:

| Method | Contract |
| --- | --- |
| `getInfo()` | F0/01 re-read, original complete pin enforced; typed `{data,frame}` with version/name/raw fields |
| `getSerial()` | F0/02 re-read, original complete pin enforced; all bytes and printable-ASCII-or-null view |
| `getBranch()` | Explicit F0/41 query; all bytes retained, never used to guess a product/decoder |
| `setStreaming('parameters'\|'wave',enabled)` |Explicit0F/84 or 0F/85 request, typed original ACK body/frame; not proof of subsequent acquisition |
| `heartbeat(intervalByte=5)` | One explicit0F/80 request with raw0..255 interval byte; typed original heartbeat reply, no timer created by this call |
| `read()` | One queued native packet or null immediately; no demand poll |
| `metadata()` | Checked INFO/serial, model/profile/source-link behavior and continuity limits; no request |
| `stats()` | Frame/queue/received/delivered/retained-sample counts, partial bytes and automatic-heartbeat/busy-skip counts |
| `close()` | Bounded owned cleanup, forced/link/discarded/partial results and `nativeAcquisitionStopped:false` |

One canonical `.api` property provides native access. There is no stored-file API:the reviewed OxySmart section establishes live events and selected queries, not a native history/log/file contract.

| Native message | Expected fields retained |
| --- | --- |
| F0/01 INFO | Software bytes 0/1, hardware byte 2, name remainder, full body; SDK decimal-nibble version strings, printable-ASCII-or-null name and exact Java signed-byte-to-char name view |
| F0/02 serial, F0/41 branch | Complete original body and printable-ASCII-or-null view; no trimming or host-name substitution |
| 0F/01 parameters | Minimum 6 bytes:SpO2 u8 at 0, pulse **LE16** at 1, PI u8 at 3 divided by 10, flags4, battery/status 5; full raw/extensions |
| 0F/02 waveform | Minimum 5 bytes:first 5 full8-bit source bytes, SDK low7-bit samples, high bits separately, remaining extensions |
| F0/03 battery | Quarter code 0..3 maps to a25-percentage-point range; other codes retain a null range, full raw body |
| 0F/21 working status | Minimum 4 bytes:mode, step, parameter1, parameter2; known spot-check/continuous/menu mode or null, all source bytes |
| 0F/20 optical frequency | Body4..7:red LE16 at 0, infrared LE16 at 2; body8+:infrared LE32 at 0, red LE32 at 4; full unsigned words, separate SDK signed 32 views, extensions |
| 0F/04, 0F/05 ACK | Parameter/wave stream ACK and complete original body |
| 0F/00 heartbeat | Complete original reply body, not a measurement |
| Other type/message pairs | Typed opaque payload and complete frame; unknown structures are not silently decoded |

The shared manufacturer section documents SpO2/pulse parameters at nominal 1 Hz and waveform at nominal 50 Hz. Pulse is actually read as the complete16-bit word despite documented0..511 bpm; all 0..65535 values survive with a separate out-of-range flag. SpO2 outside0..100 survives and is flagged. Zero SpO2/pulse/PI is marked invalid according to that section. Probe-off/searching are flags bits 1/2; battery quarter is byte 5 bits 6–7. Full bytes remain authoritative.

Wave `sourceSamples` retains all 8 bits; `samples` retains `source&127`; `highBits` preserves the unestablished high-bit meaning. No filtering, resampling, HRV calculation or calibration changes native data. Optical fields have unestablished units/calibration and do not establish calibrated NIR/fNIRS coverage. Working-status and device analysis codes remain mode-dependent native data, not library diagnoses.

## Common getters,clocks and retention

`viatomOxySmartDevice(mapping,options)` exposes only selected getters in hints:

- `oxygenSaturation:true` → `getOxygenSaturation()`:one-point `Uint8Array`, percent unit, zero-invalid/out-of-range masks and complete correlated parameters.
- `heartRate:true` → `getHeartRate()`:one-point `Uint16Array`, bpm unit, the same masks and complete correlated parameters.
- `ppg:true` → `getPpg()`:five full-source/SDK samples, high bits, extensions, retained start index and nominal 50 Hz metadata.
- `events:true` → `getEvents()`:canonical events plus native reading/frame, with code system `viatom/oxysmart-message`.
- `profile:true` → `getProfile()`:selected model/checked identity/automatic behavior without consuming a sensor packet.

All sensor getters consume one bounded FIFO. Separate SpO2 and HR calls consume separate packets; read one returned `parameters` object or native events when values must share a source packet. Nonmatching reads count visibly with the 4096-reading bound. There is no replay, prefetch or independent unbounded queue per getter.

There is no established native timestamp/sequence. Readings use host-receipt UTC milliseconds; wave `startIndex`/`waveStartIndex` counts host-retained samples only. Nominal rates are not measured clocks. `cadenceVerified:false` and `continuity:'not-established'` remain explicit; loss is not reconstructed.

Default setup is passive after identity reads. Explicit stream true/false sends the corresponding enable/disable after pins pass; omission sends no write. `heartbeatIntervalMs` optionally accepts1000..60000 ms. Its owned timer waits for settled operations, counts busy skips and stops on fault, abort or close. Omission creates no timer. Manual heartbeat's interval byte is not converted into an assumed timing unit. Transport closure does not prove physical acquisition stopped; no hidden stop/clock/config/reset/measurement command is sent.

## Bounds,workers and evidence

OxySmart reuses one [canonical engine](../../../../src/integrations/viatom/pc-oximetry/README.md):AA55/type/u8-length/message/body/reflectedCRC8 framing, fixed 259-byte scratch, 1 MiB/256-frame push limit, default 128/hard 4096-frame O(1) retention, typed payloads/common projection and command/close ownership. Corruption/overflow fail visibly. Writes obey min(20, link capacity), with optional bounded pauses. Requests default 5s/hard 300s; cleanup2s/hard 30s. Late providers, exclusive operations, cancellation and forced-close quarantine use the existing shared lifecycle.

Register `oximeter:{device:viatomOxySmartDevice(mapping,options),setup:{}}` in a [demo-server worker module](../../../api/SERVER.md). The same definition works through authenticated HTTP/socket handles with canonical typed-array/raw-frame serialization. Browser/mobile permissions stay on-platform; Node injects a BLE provider. No OxySmart backend/runtime dependency is downloaded or bundled. Isolated/aggregate factories share the same error and native-lease identities.

Evidence:the pinned [manufacturer classic PC/PF/POD/OxySmart section](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md) lists `MODEL_OXYSMART`. Public SDK1.3.9 `Bluetooth` defines14; registry `doa.doac` maps14 to `doab.dofd`; both connection branches choose `doab.dofe`/NUS. INFO selector `doan` places14 outside0F exceptions60/97/98/109/215, so it uses F0 serial+INFO. Shared frame/request/payload classes establish the layouts above. Archive/class/source hashes and exact trace are recorded in `viatom-coverage.json#sourcePins.oxySmart`. Inspection was static; no vendor SDK execution, installation or redistribution.

Validation:8 new focused checks, 45 PC60/PC66/classic-PF regressions, strict public hints, and one new actual separate-worker/authenticated HTTP check plus one PF/POD worker regression. Checks cover independent CRC/command/every-split vectors, all 65536 pulse words/all 256 status/PI/battery/wave bytes, native identity snapshots, exact structural browser/Capacitor-compatible GATT, small writes, common/raw/native output, ring wrap, optical/opaque fields, wrong pins/aliases, fault cleanup, exclusive ownership, deadlines and heartbeat cancellation. No physical-device acceptance is claimed.

**OxySmart's selected plaintext live baseline is implemented; 11/15 relevant Wellue groups are complete. SP20 selected sensor/query data is implemented; ring/overnight variants are next.** Stored history/logs, clock/config/measurement/reset writes, encrypted/other firmware/radio editions, unknown wave-bit/optical/continuity semantics and real hardware/mobile-driver/sustained-recovery acceptance remain explicit limits. Physical acceptance stays priority 1, last.

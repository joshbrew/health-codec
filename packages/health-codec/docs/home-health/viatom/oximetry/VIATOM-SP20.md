# Wellue/Viatom SP20

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact common workflow](#compact-common-workflow)
- [Typed native methods and queries](#typed-native-methods-and-queries)
- [Complete expected sensor/identity fields](#complete-expected-sensoridentity-fields)
- [Common getters,clocks and stream ownership](#common-gettersclocks-and-stream-ownership)
- [Bounds,workers,evidence and remaining scope](#boundsworkersevidence-and-remaining-scope)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/sp20` implements the selected **SDK1.3.9 plaintext sensor/query baseline for SP-20, SP-20-BLE and SP-20-WPS**. The aggregate `health-codec/local/viatom` exports the same factories. [Owned sources](../../../../src/integrations/viatom/sp20/README.md), [support queue](../VIATOM-SUPPORT.md).

| Explicit `model` | SDK constant / ID | Selected GATT |
| --- | --- | --- |
| SP-20 | `MODEL_SP20` /51 | FFF0 service, FFF2 write, FFF1 notify |
| SP-20-BLE | `MODEL_SP20_BLE` /93 | Same independently traced policy |
| SP-20-WPS | `MODEL_SP20_WPS` /99 | Same independently traced policy |

UUID suffix is `-0000-1000-8000-00805f9b34fb`. `viatomSp20Profiles` is the frozen explicit model table; IDs describe SDK registry selection, not device-reported identity. These are three selected protocol policies, not three physical/current-firmware acceptances. There is no marketing-name alias, UUID autodetection or NUS fallback.

The manufacturer SDK initiates its encryption workflow and clock synchronization on connection. This entry exposes the reviewed **plaintext** body contract; it does not implement that handshake or send automatic clock writes. An encryption response fails explicitly as unsupported. The profile is not a claim that every shipping firmware accepts plaintext. Other/encrypted editions remain a documented acceptance/integration limit.

## Compact common workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomSp20Device } from 'health-codec/local/viatom/sp20';

const ox = createHealthApi({
  ox: viatomSp20Device(
    {
      oxygenSaturation: true,
      heartRate: true,
      ppg: true,
      temperature: true,
      events: true,
    },
    {
      profile: 'sp20-sdk139',
      model: 'SP-20-WPS',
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
      streams: { parameters: true, wave: true }, // Optional explicit feed controls.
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

Supply exactly one already authorized browser/Capacitor-compatible `device` or injected `openLink(signal,fail)` from the host's chosen BLE provider. Imports start no chooser, scan, login, backend download or timer. Platform/device/patient permissions remain with the host; `targetUserId` associates data with an application account and is not authenticated by the sensor.

Setup subscribes, reads F0/02 serial, then F0/01 INFO. Both **complete reply bodies** must match supplied pins before optional feed writes. Nonempty serial and minimum 3-byte INFO bodies, source and feed settings are snapshotted before I/O. Wrong selected link, model/profile or native body fails. The public model inventory does not supply expected device-specific values. Pins establish caller authorization context, not cryptographic attestation.

## Typed native methods and queries

The common handle exposes `.api.connection()`. Direct users can call `createViatomSp20(options)`, await `.ready` and close in `finally`.

| Method | Request / expected result |
| --- | --- |
| `getInfo()` | F0/81 request, F0/01 reply; original full-body pin enforced; typed INFO/raw frame |
| `getSerial()` | F0/82 request, F0/02 reply; original pin enforced; complete raw bytes, printable-ASCII-or-null and exact SDK character view |
| `getBattery()` | F0/83 request, F0/03 reply; full native word, SDK signed 32 view, quarter percent range or null, raw frame |
| `getConfig(2\|3\|4)` |0F/91 plus selector byte, 0F/11 reply; echoed selector must match before returning native value/range diagnostics |
| `setStreaming('parameters'\|'wave',enabled)` |0F/84 or 85 plus boolean byte, 0F/04 or 05 ACK; complete original body/frame, not evidence of future samples |
| `read()` | One queued native packet or null immediately; does not poll the device |
| `metadata()` | Selected model/profile, checked INFO+serial, responses and explicit automatic/continuity policies; no request |
| `stats()` | Native frames, queue/received/delivered counts, retained waveform samples and partial bytes |
| `close()` | Bounded owned close, forced/link/discarded/partial results and `nativeAcquisitionStopped:false` |

Query methods return typed `{data,frame}`. No general command writer, threshold setter, clock synchronization, measurement/reset/factory command, heartbeat or file API is exposed by this selected data-access baseline. Unrequested identity/config/control replies do not masquerade as passive measurements.

The wire envelope is AA55/type/u8-length/message/body/reflectedCRC8 with the same reviewed framing as PC oximetry. The matching key is `(type<<8)|message`, not a wire sequence. Operations are exclusive. Config type2 is SpO2-low, type3 pulse-low, type4 pulse-high. Replies retain `typeRaw`, `valueRaw`, `setting`, `documentedRange`, `outsideDocumentedRange`, extensions and full bytes. Documented ranges85..99, 30..99,100..250 are diagnostics; out-of-range native values are not clipped. Unknown pure-decoder config types remain raw with null interpretation; native query selectors are restricted to 2/3/4 and exact echoed matching.

## Complete expected sensor/identity fields

| Native message | Selected fields |
| --- | --- |
| F0/01 INFO | Software bytes 0/1, hardware byte 2, native name remainder; hexadecimal nibble strings, original bytes/name and SDK signed-byte-to-character text |
| F0/02 serial | Original complete body, printable-ASCII-or-null and SDK Java character projection; no trimming or invented serial |
| F0/03 battery | Original complete body, SDK little-endian OR/32-bit-shift result as `sdkValueSigned` and unsigned `valueRaw`; values0..3 yield25-percentage-point ranges, others null |
| 0F/01 parameters | Minimum 6 bytes:SpO2 u8 at 0, pulse **LE16** at 1, PI u8 at 3 divided by 10, flags4, battery/status 5; all native/raw fields |
| 0F/02 waveform | Minimum 5 bytes:first 5 full source bytes, low7-bit SDK samples, high bits, separate SDK `127-(source&127)` display projection, extensions |
| 3C/01 temperature | Minimum 3 bytes:flags0, unsigned **BE16** at 1 divided by 100; native unit/result codes, original raw/extensions |
| 0F/11 config | Minimum 2 bytes:selector0, value1, remaining extensions; all native values |
| 0F/04, 0F/05 ACK | Typed feed ACK and complete native body/frame |
| Other type/message pairs | Typed opaque body plus complete frame; no borrowed working-status, history or optical layout |

INFO `versionEncoding:'hex-nibble-text'` matters:byteAB becomes `A.B`, not decimal `10.11`. SP20 and PC68 now share the canonical hex-INFO helper; ordinary PC60/OxySmart decimal-nibble policies retain their own behavior. Native name bytes and printable-ASCII-or-null/SDK text views remain separate. The SDK's substitution of a host Bluetooth name does not replace native identity data here.

Parameters preserve all 65536 pulse words despite the public0..511 bpm description. Zero SpO2/pulse/PI is marked invalid according to the manufacturer section; separate flags retain pulse above511 and SpO2 above100. Probe-off, searching and check-probe are byte 4 bits 1/2/3. Byte 4 bits 6–7 also survive as `statusQuarterRaw`, an unestablished internal SDK field. **Battery quarter is byte 5 bits 6–7**, not that byte 4 field. Both original bytes and extensions survive. No voltage or optical meaning is inferred from spare bits.

Temperature `resultRaw=(flags&6)>>1`:0 normal, 1 low, 2 high, 3 unknown/null. Unit bit0 is 0 `°C`, 1 `°F`. All remaining flag bits survive in `flagsRaw`. `valueRaw` is the unsigned big-endian source word and `value=valueRaw/100` in the reported unit. There is no implicit Fahrenheit/Celsius conversion, physiological range clipping or inferred clinical-validity decision. Temperature is passive; the API does not trigger a thermometer measurement.

For battery, the SDK ORs each byte at an8-bit offset into a32-bit integer; longer bodies fold shifts as Java does. The API preserves that exact signed/unsigned view and full source bytes rather than assuming a one-byte reply. Only native values0..3 get a quarter-level interpretation.

## Common getters,clocks and stream ownership

`viatomSp20Device(mapping,options)` exposes only selected getters in hints:

- `oxygenSaturation:true` → `getOxygenSaturation()`:one-point `Uint8Array`, percent unit, invalid/out-of-range masks and complete correlated SP20 parameters.
- `heartRate:true` → `getHeartRate()`:one-point `Uint16Array`, bpm unit, the same masks and complete correlated parameters, including check-probe/status/battery.
- `ppg:true` → `getPpg()`:full-source/low7/inverted waveform views, high bits, extensions and retained start index.
- `temperature:true` → `getTemperature()`:typed native unit/result/value/raw-word/flags/extension object.
- `events:true` → `getEvents()`:canonical events plus complete native reading/frame; code system `viatom/sp20-message`.
- `profile:true` → `getProfile()`:selected model/checked identity and automatic behavior without consuming a sensor packet.

All sensor getters share one FIFO. Separate SpO2 and HR calls consume different parameter packets; use one correlated `parameters` object or native events when values must share a source packet. Other packet types skipped by a selected getter count visibly, with the 4096-reading bound. No replay, per-getter unbounded cache or background drain is created.

The source documents nominal 1 Hz parameters and 50 Hz waveform. Temperature cadence is unestablished. Packets have no established acquisition timestamp/sequence:raw readings use host-receipt UTC milliseconds. Wave indexes count host-retained samples, with `cadenceVerified:false` and `continuity:'not-established'`. Nominal sensor rate is not a measured clock. No implicit filtering, resampling, HRV calculation or calibration changes source bytes.

Default setup is passive after serial/INFO. A stream setting true/false opts into the corresponding acknowledged enable/disable after identity passes; omission sends no write. Closing does not prove physical acquisition stopped and sends no hidden feed/clock/measurement command. There is no SP20 heartbeat/polling timer.

## Bounds,workers,evidence and remaining scope

The implementation shares canonical AA55 framing, hex INFO, scalar/wave projection, GATT, command lifecycle, O(1) FIFO and cross-entry native leases. SP20 owns its payloads/config/temp/identity policies and common projection. The new hex helper replaces PC68's duplicate formatting; existing PC68 behavior is unchanged.

Framing uses fixed 259-byte scratch, 1 MiB/256-frame push limits and terminal corruption errors. Native queue defaults 128, hard 4096; overflow fails rather than overwriting. Requests default 5s/hard 300s; cleanup2s/hard 30s. Writes obey min(20, link capacity), with optional bounded pauses. Exclusive operations, cancellation, late providers and forced-close quarantine use the existing shared lifecycle.

Register `oximeter:{device:viatomSp20Device(mapping,options),setup:{}}` in a [demo-server worker module](../../../api/SERVER.md). The same definition works through authenticated HTTP/socket handles with canonical typed-array/raw-frame serialization. Browser/Capacitor permissions remain on-platform; Node injects its chosen BLE provider. Imports are inert and no vendor SDK/backend dependency is downloaded, executed or bundled.

Evidence:the pinned [manufacturer SP20 section](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md), SDK1.3.9 `Bluetooth` constants51/93/99, registry `doa.doac` →`doab.dogb`, GATT `doab.dogc`, requests `doad.z`, plaintext frame `doad.D`, INFO `doad.A`, parameters `doad.B`, wave `doad.C`/nested lambdas, temperature `doad.E`, config `doae.dog`, scalar/text helpers `doaj.doab/doac` and public `ext.sp20` contracts. Registry and both manager-construction branches are independently traced. Archive/class/source hashes are recorded in `viatom-coverage.json#sourcePins.sp20`. Inspection is static; no SDK execution, installation or redistribution.

Validation:14 new focused checks, 53 PC68/PC60/OxySmart regressions, strict concrete getter/native hints, and one new actual separate-worker/authenticated HTTP check plus two worker regressions. Checks cover all three structural GATT policies, independent CRC/request/every-split vectors, all 65536 pulse words/all 65536 temperature words, all 256 INFO/flag/PI/battery/wave projections, unknown config/range values, exact query echoes, identity snapshots, small writes, bounded ring/opaque data, fault cleanup, cancellation, deadlines and shared ownership. No physical acceptance is claimed.

**SP20's selected three-model sensor/query baseline is implemented; 11/15 relevant Wellue groups are complete. Additional human ring/overnight oximeter variants are next.** Native history/log/files, encrypted handshake/key provisioning, clock/config/measurement/reset/factory writes, other firmware/radio editions, unestablished acquisition time/continuity/flag semantics and real hardware/mobile-driver/sustained-recovery acceptance remain explicit limits. Physical acceptance remains priority 1, last.

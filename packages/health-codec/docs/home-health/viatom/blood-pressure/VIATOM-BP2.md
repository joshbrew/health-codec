# BP2 realtime packet codec

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)
<!-- end guide navigation -->

Import from `health-codec/local/viatom`. These pure browser/worker/Node functions decode the explicitly selected **`bp2-sdk139-rt` unencrypted realtime layout**. They add no backend, SDK, radio access or polling task. [Native connection and common getters](VIATOM-BP2-NATIVE.md) now compose them with the shared demand-session layer.

```js
import {
  createViatomDecoder,
  decodeViatomBp2Live,
  decodeViatomBp2Status,
} from 'health-codec/local/viatom';

const wire = createViatomDecoder('bp2', 8192);
for (const frame of wire.push(notificationBytes)) {
  // Your reviewed session owns reply status/sequence/command correlation and identity.
  if (frame.command === 8) {
    const data = decodeViatomBp2Live(frame.payload, {
      profile: 'bp2-sdk139-rt',
    });
    consume(data.parameter, data.wave.values, data.raw);
  }
  if (frame.command === 6) {
    consumeStatus(
      decodeViatomBp2Status(frame.payload, { profile: 'bp2-sdk139-rt' }),
    );
  }
}
```

This example assumes an already authorized, prepared host feed and successful correlated realtime replies. The packet codec does not decide which native reply statuses are successful. `createViatomDecoder` validates A5/complement/LE16 payload length/CRC8 polynomial07, retains partial packets and fails closed after corruption. It retains native reply status and sequence. Requests can use canonical `encodeViatomRequest('bp2',command,sequence,payload)`, which correctly writes both length bytes. Neither function is a session or an automatic measurement command.

## Native fields and expected output

- Status 06 is exactly 9 bytes:device status, u8 battery status, u8 battery percent, u16 battery mV, average count, average wait tick, byte 7 flag, byte 8 reserved. Battery percent remains unclamped. Unknown status codes and full native bytes survive. Byte 7 has a SDK boolean projection (`==1`) but no invented meaning. VEN20/ECG-end7 names come from the manufacturer README even though the bytecode's status-label helper omits them.
- Realtime08 starts with the same9-byte status, then a u8 parameter type, exact20-byte parameters, u16 `declaredSizeRaw` and a signed LE16 waveform tail. Minimum 32 bytes; odd/truncated tails are rejected. The manufacturer stores `waveformSize` but parses the tail length independently; its unit/matching rule is not established. Both declared value and actual `sampleCount` are exposed, without assuming equality.
- Type0 BP measuring:raw pressure u16; `sdkPressure = trunc(raw/100)`; raw pulse code and `pulse = code===1`; u16 pulse rate; raw deflate code at byte 6 and `deflate = code===1`. Byte 0 and reserved bytes remain. The named SDK `toInt` helper does **not** sign-extend two-byte pressure.
- Type1 BP result:raw deflate code, u16 pressure/systolic/diastolic/mean/pulse rate, and original result byte plus signed SDK view. SDK result pressure is not divided by 100. BP physical units/validity are not inferred from method names.
- Type2 ECG measuring:full u32 duration plus signed SDK Int view, u32 flags, poor-signal bit0, lead-off bit1, all unknown flags, u16 HR. No duration unit or acquisition epoch is inferred.
- Type3 ECG result:full u32 device result plus signed SDK Int view, u16 HR/QRS/PVC/QTc. Results remain device-authored values; no diagnosis or interval units are inferred.
- Other parameter types stay discriminated `kind:'opaque'` with all 20 parameter bytes. Their waveform words still survive but receive no inferred ECG cadence/calibration.

`wave.values` always contains original signed counts, including 32767. `sdkZeroMarker` identifies words that SDK1.3.9 replaces with zero for display. Counts are neither zeroed nor filtered here. Optional `calibration:'sdk-0.003098'` adds a Float64 millivolt projection only for ECG parameter types2/3; it preserves the original marker and uses the documented decimal rather than reproducing JVM Float32 rounding. Default is `native-counts` with `millivolts:null`.

The documented live ECG rate is 250 Hz, distinct from 125 Hz stored BP2 ECG. `documentedSampleRateHz` is 250 only for types2/3 and null otherwise. The codec asserts no acquisition UTC, sample continuity, loss count or invalidity beyond the explicit SDK display marker. All duration/result/status/reserved fields and source bytes remain accessible.

The complete payload, status, parameters, battery bytes, wave bytes and typed projections are detached snapshots. Caller mutation does not alter another snapshot. SharedArrayBuffer inputs are rejected. Default maximum 4096 waveform samples; configurable 0..32751. Size/parity/capacity are checked before waveform copies/arrays. CRC validation belongs to the outer frame parser; calling a pure payload decoder alone does not verify integrity or identity.

## Scope and transport

The public manufacturer example groups BP2/BP2A/BP2T and lists service14839ac4-7d7e-415c-9a42-167340cf2339, write8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3, notify0734594a-a8e7-4b1a-a6b1-cd5243059a57. Shared UUIDs do not establish identical firmware or identity. The pure codec remains separate; [selected native GATT/Capacitor/host-link access](VIATOM-BP2-NATIVE.md) now adds mandatory INFO identity/branch/firmware and explicit reply-policy checks.

Native INFO/read-only demand08/status 06/config00 and common ECG/HR/blood-pressure/events/profile handles are now implemented in the [native guide](VIATOM-BP2-NATIVE.md). [Selected stored BP/ECG readers and bounded transfer](VIATOM-BP2-RECORDINGS.md) are now implemented. Next:Pro recording names and remaining Viatom audit. BP2W/LeBP2W, encrypted paths, Wi-Fi/configuration writes, physiotherapy/reset/measurement controls and unreviewed firmware remain outside this profile. Older public `LepuBle` code treats pulse code 0 as true; SDK1.3.9 treats code 1 as true. There is one explicit authoritative profile here, no runtime guessing or alias.

## Sources and validation

- [Manufacturer example and SDK1.3.9](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c), BP2 README section/public `ext.bp2` types and read-only bytecode inspection. Archive SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. No SDK loading, execution or redistribution.
- [Older public BP2 source](https://github.com/viatomEcho/LepuBle/tree/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a):BP2 response/command/live/state/parameter files and ByteArray helpers. Used to cross-check native layout and identify the pulse-code difference; old code is not a runtime dependency or copied implementation.

Focused synthetic checks cover every signed waveform value, all status/battery codes, parameter branches/unsigned limits/unknown flags, marker preservation, calibration, ownership of snapshots, capacity/malformed inputs, and every split of the shared envelope. Browser module-worker and strict public consumer checks exercise the shipped entry. Physical device/firmware acceptance remains priority 1, last. See `viatom-coverage.json` for current evidence and explicit remaining work.

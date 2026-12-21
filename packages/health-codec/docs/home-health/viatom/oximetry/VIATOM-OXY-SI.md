# Wellue/Viatom Si dual-service automatic feeds

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact common use](#compact-common-use)
- [Two characteristic pairs,one lifetime](#two-characteristic-pairsone-lifetime)
- [Identity,typed native tools and feed settings](#identitytyped-native-tools-and-feed-settings)
- [Familiar getters and complete data](#familiar-getters-and-complete-data)
- [Host providers,threading and bounds](#host-providersthreading-and-bounds)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/oxy-si` implements selected **Si PO6/model120, Si PO2/model130, Si PO4/model174 plaintext hybrid** routes. The aggregate `health-codec/local/viatom` exports the same factories. [Owned sources](../../../../src/integrations/viatom/oxy-si/README.md), [shared automatic engine](../../../../src/integrations/viatom/oxy-auto/README.md), [complete shared sensor formats](VIATOM-OXY-S3.md), [vendor queue](../VIATOM-SUPPORT.md).

The SDK registry maps all three IDs→1267→`doah.doah` (`OxySiBleInterface`), with manager `doah.doai`. Its identity path uses **classic AA/55 box-INFO1D hex/29 decimal**; automatic controls/feeds use **A5 commands10..14 hex** on the second characteristic pair. This is one selected-device connection with two explicit channels, not two competing connections or a guessed S2/S3 alias. Model names/UUIDs do not attest firmware compatibility. Encryption, clock/config/measurement/file editions are not silently inferred.

## Compact common use

```js
import { createHealthApi } from 'health-codec/api';
import { viatomSiDevice, viatomSiGatt } from 'health-codec/local/viatom/oxy-si';

// Grant the selected device deliberately,with BOTH service UUIDs available.
// optionalServices:[viatomSiGatt.classic.service,viatomSiGatt.automatic.service]
const ox = createHealthApi({
  ox: viatomSiDevice(
    { ppg: 'raw-optical', accelerometer: true, sleep: true, profile: true },
    {
      profile: 'oxy-si-sdk139-plaintext',
      model: 'Si PO2',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      expectedInfoPayload: knownBinaryBoxInfoBody,
      responseCounter: 'echo-request',
      streams: {
        parameters: true,
        wave: false,
        ppg: true,
        accelerometer: true,
      },
      source: {
        targetUserId: 'owner',
        connectionId: 'si-session',
        transport: 'web-bluetooth',
      },
    },
  ),
}).device('ox');
await ox.start({});

try {
  const result = await ox.getPpg();
  if (result.status === 'ok') await consume(result.data.ppg, result.raw);
} finally {
  await ox.disconnect();
}
```

`viatomSiDevice` is inert; `start({})` opens/subscribes both pairs under one device lease, reads/pins binary INFO and optionally sends the explicit feed mask. Direct `createViatomSi(options)` starts immediately; await `.ready` and close in `finally`. Supply exactly one granted browser/Capacitor-compatible `device` or host-injected `openLink`. No chooser, scan, SDK install, backend download, polling/heartbeat/reconnect or automatic clock/auth command runs on import.

| Exact `model` | SDK constant/ID | INFO header/profile hints |
| --- | --- | --- |
| Si PO6 | `MODEL_SI_PO6` /120 | `oxy-si-info38-sdk139` /`oxy-si-sdk139-plaintext` |
| Si PO2 | `MODEL_SI_PO2` /130 | Same reviewed hybrid contract, own literal model130 |
| Si PO4 | `MODEL_SI_PO4` /174 | Same reviewed hybrid contract, own literal model174 |

`viatomSiProfiles` is a frozen table. Each concrete model retains its exact SDK ID in native/common metadata hints; `Si PO2` produces130, not an arbitrary number or another model's policy. These are three selected source contracts, not three physically accepted/current-firmware products.

## Two characteristic pairs,one lifetime

| Channel | Service | Command/write | Response/notify |
| --- | --- | --- | --- |
| `classic` | 14839ac4-7d7e-415c-9a42-167340cf2339 | 8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3 | 0734594a-a8e7-4b1a-a6b1-cd5243059a57 |
| `automatic` | e8fb0001-a14b-98f9-831b-4e2941d01248 | e8fb0002-a14b-98f9-831b-4e2941d01248 | e8fb0003-a14b-98f9-831b-4e2941d01248 |

Both pairs must be available before INFO is written. Missing second-service permission/discovery fails and closes the whole owned connection; the client does not continue with a partial single-service setup. Each notification retains its channel tag and feeds an **independent bounded decoder**. Interleaved fragments never share a byte-assembly buffer. Wrong/missing tags, wrong-channel prefixes, invalid complements/CRC/lengths and unknown unsolicited replies fail explicitly rather than probing/resynchronizing another protocol.

The shared `openCommandGattChannels` primitive owns one connection/lease, pending-operation fence, listener map and cleanup for both channels. Ordinary single-pair users delegate to that same implementation. Closing removes listeners on both paths, fences late connect/discovery/subscribe/write work before releasing ownership, and publishes one lifetime promise before native cleanup can reenter. Si cannot steal an existing S2/S3/device lease. Native disconnect/abort/queue faults clear retained references and close both paths.

### Native request/response association

- `getInfo()` sends classic AA command 1D with **packet0 and no payload**. The successful response begins55 and has native status 0; it does not echo a command. The parser adds `command:29` solely for the selected single outstanding INFO operation and labels `commandAssociation:'sole-classic-info-request'`. The complete original55 frame/payload/status/u16 packet remain unchanged. This annotation is not an invented wire echo.
- `setStreaming()` sends A5 command 10/16 with one full mask byte. Replies echo command and require status 1. `responseCounter:'echo-request'` enforces an independently established A5 counter echo; `'preserve'` retains the native counter without that check. Classic INFO still requires packet0 under either policy. INFO refreshes do not advance the independent A5 request counter.
- Automatic11/12/13/14 hex packets retain their native echoed command, status/counter and `commandAssociation:'native-command'`. Push status/counters are not reinterpreted as acknowledgements, sequence continuity or clinical validity. An A5 command 29 cannot spoof a pending classic INFO; channel provenance and success-status policy are checked separately.

All frames carry `family:'oxy-si'` and `transportChannel:'classic'|'automatic'`. This family identifies the selected Si route; `raw` is always the actual original envelope. Pure `createViatomSiDecoder(maxPayloadBytes)` requires `push(bytes,channel)`, retains per-channel buffered-byte diagnostics and has explicit reset semantics. `encodeViatomSiRequest` only permits the selected classic INFO and A5 mask shapes; there is no arbitrary public command writer.

## Identity,typed native tools and feed settings

`expectedInfoPayload` is an independently known complete **binary INFO38 body**, not classic JSON INFO20. Canonical SDK UTF8/cap18 serial extraction retains exact serial bytes/length and full raw/reserved/extension bytes. Hardware, firmware, bootloader, branch, fileVersion, deviceType, protocol and serial fields are pinned at setup and every refresh. Calendar, max-packet, reserved fields and extensions may change. Truncation/mismatch fails before feed enable; partial SDK serial fallback is not emulated. Pins establish selected-link identity consistency, not cryptographic model attestation. Host account/device permissions remain the application's responsibility; `targetUserId` is routing, not sensor authentication.

| Native `.api.connection()` method | Expected I/O |
| --- | --- |
| `ready`, `closed` | Dual-service owned setup/lifetime |
| `metadata()` | Cached literal model/SDK-ID/profile/family, checked INFO/raw response with original channel/association, last ACKed mask and explicit automatic policy |
| `getInfo()` | Classic1D→`{data:ViatomSiInfo,frame:ViatomSiFrame}` with stable pins rechecked |
| `setStreaming({parameters,wave,ppg,accelerometer})` | A510/full mask→copied booleans, mask and complete raw ACK frame |
| `read()` | One nonblocking `ViatomSiReading` or null; no demand sensor query |
| `stats()` | Frames, received/delivered/queued packets, retained allocation bytes and summed per-channel partial bytes |
| `close()` | Bounded owned cleanup, discarded/partial counts, link result and `nativeAcquisitionStopped:false` |

Mapping selects getters without implicitly enabling feeds. Omit `streams` for INFO-only/passive setup, or supply **all four booleans** for one acknowledged mask after identity succeeds. Bits 0..3 enable parameters, waveform, raw optical PPG and XYZ. An explicit all-false mask requests feed disable. The ACK records the requested mask; it does not attest future samples or physical acquisition stop. Closing sends no hidden control. No general config/factory/clock writer, authentication/key guessing, history/file API or classic demand `getRawPpg()` is exposed by this selected automatic baseline.

## Familiar getters and complete data

Si's dispatcher instantiates the same actual SDK `S3Rt*` payload classes as selected S2/S3. The [shared complete format specification](VIATOM-OXY-S3.md#complete-automatic-payloads) remains authoritative; there is no second independent schema/decoder. Si identity/frames/metadata/connection/reading types keep their own exact family/model and provenance hints.

| Selection | Getter / complete expected output |
| --- | --- |
| `oxygenSaturation:true` | `getOxygenSaturation()`:Uint8 percent values plus full correlated parameters |
| `heartRate:true` | `getHeartRate()`:Uint16 bpm values, all native source words/flags/status/PI/battery and sleep when present |
| `ppg:true` | `getPpg()`:source waveform bytes/u32 offset/u16 count, 156-only marker semantics and separate SDK display/inversion views |
| `ppg:'raw-optical'` | `getPpg()`:IR/red Uint32 channels, zero-copy Int32 SDK views, motion bytes and full raw payload |
| `accelerometer:true` | `getAccelerometer()`:signed LE16 XYZ arrays, all−32768..32767 native counts |
| `sleep:true` | `getSleep()`:native long-parameter summary; short packets have no fabricated sleep zeros |
| `activity:true` | `getActivity()`:complete native parameters |
| `events:true` | `getEvents()`:canonical native message event plus full raw reading/frame/channel |
| `profile:true` | `getProfile()`:cached selected identity/policy without consuming sensor data |

Parameters require15 bytes, including four2-bit interval flags; long bodies≥80 additionally retain native sleep start/end/duration/wake/quiet/state words. Wave/optical/XYZ counts must match exact byte coverage before channel allocations. S3-style automatic zero-row optical/XYZ packets are data, not classic short acknowledgements. Unsigned optical words, signed SDK views, all raw status/sentinel/reserved/tail fields and unedited waveform156/246 values survive. SDK display interpolation is separate from raw data. Sleep epoch/units/stage validity, optical calibration, XYZ scale, source acquisition rates and loss continuity remain unestablished; there is no inferred UTC conversion, clipping, filtering, HRV/SpO2 derivation or clinical interpretation.

All getters/native reads share one bounded FIFO. Skipped unrelated packets are counted, not replayed/cached per getter. Successive HR/SpO2/sleep calls consume different parameter packets; use one native/event packet or full common `raw.data` for correlated fields. Each reading retains `source`, `data`, `frame`, `receivedTimeMs`, `index`, `startIndex`, `clock` and `clockBasis:'host-receipt'`. Host receipt UTC milliseconds are separate from acquisition time; indexes count retained rows per feed, not native loss/continuity. Local optical signed views share unsigned buffers; full raw frames/payloads are independent. Remote wire preserves typed values without promising shared-buffer identity.

## Host providers,threading and bounds

An injected `ViatomSiLink` must represent the **whole owned dual-channel session**. Its subscription callback is `receive(bytes,hostReceiptUtcMsOrUndefined,'classic'|'automatic')`; the third provenance tag is mandatory. Keep the tag attached through a native/PC/network gateway instead of merging byte fragments. Host receipt timestamps must be safe integer UTC milliseconds; omit them to use receipt at this process. They are not acquisition clocks. `write()` receives framed AA29 or A516 bytes, bounded by the link's `maxWriteBytes`; a provider advertising very small writes must reassemble outgoing fragments before selecting its native characteristic. The built-in 20-byte bridge receives these8/9-byte requests whole and routes them to their audited characteristic.

Granted browser/Capacitor objects stay in their supported context; they are not assumed transferable. Node demo/server workers can own an injected host provider and expose the same typed getters through the existing authenticated server. [Server composition](../../../api/SERVER.md) keeps HTTP/socket framework, account authorization and native-command exposure host-controlled. No BLE SDK, Node backend or HTTP framework loads from this entry. Parent automatic engine/command/framing/INFO/optical/queue/pull/wire tools are reused; there is no second copied lifecycle implementation.

Defaults/maxima:operation5s/300s, close2s/30s, write pause0/1000 ms; 20-byte built-in writes; payload8192/65535 bytes **per decoder**. Two fixed buffers hold at most `2*(maxPayloadBytes+8)` bytes. The FIFO additionally limits128/4096 frames and 1/64 MiB retained allocations, counting raw frames/payloads/decoded backing arrays once. Optical signed views add no duplicate allocation. Overflow/fault/abort closes and releases queued references instead of evicting silently. Native reads are nonblocking; common empty pulls back off10..250 ms only while a consumer waits. There is no independent polling/reconnect/heartbeat or background drain.

Validation:18 new checks across all three selections, all classic/automatic split pairs, coalesced frames, wrong/missing tags, status/counter separation, stable identity/mask controls, one structural dual-GATT connection, missing secondary service, late connect/subscription cancellation, cross-profile ownership, partial/queue cleanup and native-close reentrancy.203 affected Viatom regressions plus 30 Vernier cross-vendor GATT/Capacitor/HID checks pass. Strict public consumers retain concrete IDs120/130/174 and require pure-decoder channel tags. One new actual separate-worker/authenticated HTTP check plus 5 worker regressions preserve raw classic association and full typed automatic data. These are source/synthetic/structural checks, not physical current-firmware/mobile-driver/radio acceptance.

Source/class hashes are recorded in `viatom-coverage.json#sourcePins.oxySi`. SDK bytecode was statically inspected only; no SDK was executed, installed or redistributed and no key/signing material was read. **The selected Si hybrid branch is implemented; group 12 remains in progress** for other/newer model/radio/FE60/encrypted and alternate stored-file editions. Physical/device/account acceptance remains priority 1, last.

The bounded stored audit confirms Si END uses existing Oxy `dofd`. Product-specific native file/identity selection remains the next explicit group 12 work item; the [S3 stored baseline](VIATOM-OXY-S3-RECORDINGS.md) does not stand in for Si file support.

[Selected Si file/recording workflows](VIATOM-OXY-S2-SI-FILES.md) are implemented for all three models on the classic file channel. Normal JSON INFO14 pins file identity; INFO-derived FileList emits no unsupported F1. Box INFO1D and dual automatic services remain distinct. Native known-name downloads and finite Oxy40 common getters preserve literal model IDs/source bytes/clean-close receipts. Group 12 selected baseline complete; group 13 next.

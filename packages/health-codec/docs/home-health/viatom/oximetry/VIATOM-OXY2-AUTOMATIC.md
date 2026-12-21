# Wellue/Viatom OxyII automatic feeds

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Choose the workflow explicitly](#choose-the-workflow-explicitly)
- [Compact common setup](#compact-common-setup)
- [Stable identity, counters and metadata](#stable-identity-counters-and-metadata)
- [Complete expected feed shapes](#complete-expected-feed-shapes)
- [One bounded FIFO and shared lifecycle](#one-bounded-fifo-and-shared-lifecycle)
- [Workers, evidence and remaining coverage](#workers-evidence-and-remaining-coverage)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/oxy2-models` now exports **`viatomOxy2AutomaticDevice`** and **`createViatomOxy2Automatic`** for an explicitly selected plaintext streaming session. They share the same nine-model table as the demand/file workflow:O2Ring SF219, O2MP220, O2Ring SP221, O2Ring SC226, O2Ring S124, S8-AW144, Band-WU175, SHQO2Pro180 and O2RMed S227. The aggregate entry exports the identical factories. [Owned sources](../../../../src/integrations/viatom/oxy2-models/automatic/README.md), [demand/files/explicit crypto](VIATOM-OXY2-MODELS.md), [shared payload reference](VIATOM-OXY-S3.md), [vendor queue](../VIATOM-SUPPORT.md).

This completes the selected **plaintext automatic branch** for the nine pinned labels. It is a source-contract implementation, not physical/current-firmware acceptance. Group 12 remains in progress for the encrypted automatic access and other audited editions.

## Choose the workflow explicitly

| Need | Common / native factory | Profile |
| --- | --- | --- |
| Demand04 data, raw05 optical and native files | `viatomOxy2ModelDevice` / `createViatomOxy2Model` | `oxy2-models-sdk139` |
| Passive or explicitly enabled17..20 push feeds | `viatomOxy2AutomaticDevice` / `createViatomOxy2Automatic` | `oxy2-automatic-sdk139-plaintext` |

Both workflows use the reviewed E8FB0001 service, 0002 write and 0003 notify UUIDs with suffix `-a14b-98f9-831b-4e2941d01248`. Family remains `oxy2`; no invented wire family or service fallback is added. A granted browser/Capacitor-compatible structural `device` or complete host `openLink(signal,fail)` supplies the one owned connection. One shared lease prevents demand and automatic handles from acquiring the same device/link concurrently.

The automatic workflow deliberately has no file/config/battery/auth/demand methods. Its native tools are `ready`, `closed`, `metadata()`, `getInfo()`, `setStreaming()`, `read()`, `stats()` and `close()`. Demand/file operations remain on their own explicit workflow. `fileAccess`, `createCipher`, `hid`, `waveform`, `family`, classic `expectedInfo` and `expectedSerial` inputs reject before I/O. They are not silently ignored or interpreted as permission to run encryption/preparation. The [selected declared key-reply encrypted workflow](VIATOM-OXY2-ENCRYPTED.md) is now implemented separately; no ciphertext/plaintext alignment guessing or cryptographic fallback is implemented here.

## Compact common setup

```js
import { createHealthApi } from 'health-codec/api';
import { viatomOxy2AutomaticDevice } from 'health-codec/local/viatom/oxy2-models';

const ring = createHealthApi({
  ring: viatomOxy2AutomaticDevice(
    {
      heartRate: true,
      ppg: 'raw-optical',
      accelerometer: true,
      sleep: true,
      profile: true,
    },
    {
      profile: 'oxy2-automatic-sdk139-plaintext',
      model: 'O2Ring SP',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      expectedInfoPayload: knownNativeInfoBytes,
      responseCounter: 'echo-request',
      streams: {
        parameters: true,
        wave: false,
        ppg: true,
        accelerometer: true,
      },
      source: {
        targetUserId: 'owner',
        connectionId: 'automatic-session',
        transport: 'web-bluetooth',
      },
    },
  ),
}).device('ring');
await ring.start({});

try {
  const ppg = await ring.getPpg();
  if (ppg.status === 'ok')
    await consume(ppg.data.ppg.infrared, ppg.data.ppg.red, ppg.raw);
  const acceleration = await ring.getAccelerometer();
  await inspect(acceleration, ring.api.connection().metadata());
} finally {
  await ring.disconnect();
}
```

The definition is inert. `start({})` opens the selected link and checks E1 INFO before any optional mask write. `streams` is an **explicit full four-boolean state**; mapping getters alone does not enable feeds. Omit `streams` for INFO-only/passive setup. An empty FIFO returns native `null` and the common unavailable result; it does not poll the device, enable streams or replay cached observations. If using generic common streams, the caller selects the drain cadence; there is no hidden native polling/heartbeat timer.

For native control, create `const native=createViatomOxy2Automatic(options)`, await `native.ready`, then `await native.setStreaming({parameters:true,wave:false,ppg:true,accelerometer:false})`. Always close in `finally`. This is one command 10 hex/16 decimal with bits 0 parameters, 1 display wave, 2 optical PPG, 3 XYZ. Every boolean is required and copied before async work. The successful reply must have status 1 and satisfy the selected counter contract; original ACK payload/frame remains available. ACKs establish the command response, not future samples, the previous mask or physical stop. `lastAcknowledgedMask` starts `null` and changes only after acknowledged writes.

## Stable identity, counters and metadata

`expectedInfoPayload` is an independently known complete native INFO38 body, snapshotted before I/O. Stable hardware, four firmware bytes, four bootloader bytes, eight branch bytes, file version, device type, protocol bytes, declared serial length and source serial bytes must match at setup and every `getInfo()`. Calendar, max packet length, reserved18..19/33..36 and extension bytes may change. A mismatch reports `ownership` before optional enabling. Payload snapshots are capped by the configured frame capacity and 8192 bytes; empty/truncated serial fields reject. The shared SDK UTF-8 serial policy caps the decoded serial at 18 source bytes and retains the raw declaration and extensions. Original bytes remain authoritative if decoded text contains replacement characters. This differs from the deliberately strict ASCII demand-profile subset; neither workflow guesses a marketing model from INFO.

`responseCounter` must be `'echo-request'` or `'preserve'`, chosen from an independently known native contract. Echo mode requires the pending command's sequence; preserve mode retains its actual sequence without pretending an echo was observed. Push sequence/status words are retained unchanged and do not satisfy an unrelated pending control or imply acquisition continuity. The selected parser validates framing, length, complement and CRC; unknown commands fail closed rather than being treated as sensor data.

Concrete type hints retain, for example, model `'O2Ring SP'`, SDK ID221, family `'oxy2'`, profile `'oxy2-automatic-sdk139-plaintext'` and INFO header `'oxy2-info38-sdk139'`. `getProfile()` returns cached native metadata without draining the FIFO. Only selected common getters appear; native automatic handles do not expose demand `getRawPpg()` or `listFiles()`. Full native tools live on the canonical `.api.connection()` property.

## Complete expected feed shapes

The SDK dispatcher uses the same `doad.final`, `doad.throw`, `doad.super` and `doad.class` classes already audited for the shared automatic engine. There is one decoder/projection, not copied per model. [Exact shared field layouts](VIATOM-OXY-S3.md) remain authoritative; their source-preserving types are also used by S2/Si. The wrapper adds model/profile/family typing, not renamed payload aliases.

| Command decimal / hex | Native `data.kind` | Expected data and common handles |
| --- | --- | --- |
| 17 /11 | `parameters` | Duration unsigned/signed views, run/sensor state, SpO2, pulseLE16, PI raw/percent, complete flags/bit0, motion, battery state/percent and interval validity fields; HR/SpO2/activity/events/sleep getters |
| 18 /12 | `wave` | Source offsetLE32 and signed SDK view, countLE16, unaltered `Uint8Array` values, marker mask, separate SDK display values and signed inverted display values; `ppg:true` |
| 19 /13 | `ppg` | CountLE16, paired infrared/red `Uint32Array`, zero-copy `Int32Array` SDK views and motion `Uint8Array`; `ppg:'raw-optical'` |
| 20 /14 | `accelerometer` | CountLE16 followed by signedLE16 X/Y/Z tuples, returned as separate `Int16Array` channels; `getAccelerometer()` |

Parameter bodies require at least 15 bytes because the shared class reads byte 14, despite the SDK dispatcher's weaker14-byte guard. `intervalFlagsRaw` splits into2-bit invalid/SpO2/HR/vector states. A body shorter than 80 bytes returns `sleep:null`, never fabricated zero sleep. At 80 bytes the vendor summary retains unsigned start/end words at 28/32, awake/deep/light/total words at 36/40/44/48, wake count 52, quiet68 and sleep state69. These are native words:epoch/timezone/duration units and clinical validity are unestablished. Reserved/extension bytes remain in full `raw`.

Display wave bodies require exact `6+count` bytes. Original156/246 codes are preserved. SDK156-only neighbor interpolation and `127-displayValue` are separate arrays; negative inverted values remain signed. No code 246 interpretation, rate, calibration or continuity is inferred.

Optical bodies require exact `2+9*count` bytes:IR LE32, red LE32, u8 motion per row. Zero rows are valid data, unlike classic short acknowledgements. Both signed and unsigned channel views retain all 32 source bits; the signed view shares the unsigned buffer, while complete raw payload/frame snapshots remain independent. `nominalSampleRateHz:null`, `cadenceVerified:false`, `unit:'native-count'` and `continuity:'not-established'` prevent an invented sample clock. No wavelength, unit conversion, derived SpO2/HRV or filtering is applied.

XYZ bodies require exact `2+6*count` bytes, including valid zero rows. All signed 16 values are retained; `unit:'native-count'`, `sampleRateHz:null`, `calibration:'not-established'`. The reviewed SDK constructs and logs this payload in its automatic branch; this API exposes the received rows directly rather than depending on its event-bus publishing behavior. No accelerometer cadence/scales or acquisition time are guessed.

Every native reading includes `kind:'oxy2'`, `source`, discriminated `data`, complete `frame`, `receivedTimeMs`, `index`, per-feed `startIndex`, `clock` and `clockBasis:'host-receipt'`. Host-provided safe-integer receipt times are retained. Native packet counters are separate from delivered-row indexes. Neither establishes loss continuity or acquisition time.

## One bounded FIFO and shared lifecycle

`read()` is a nonblocking pull of one queued native packet, or `null`. Parameter packets count one row; other feeds count their declared rows. Getters consume this **same FIFO**, and common getters skip/count unrelated packets while seeking their selected data. They do not retain a separate replay cache per metric. Use native `read()` or common `getEvents()` when the application must preserve every packet and correlate fields within it. Separate HR/sleep/PPG calls consume separate observations.

An explicit mask may be pending while sensor pushes arrive; each retains its own command/status/counter and clock. Controls remain exclusive. Queue overflow, malformed layouts, bad framing, deadline/fault/abort close the session and clear retained allocations instead of silently evicting old data. Partial trailing bytes are reported at close. Closing removes only the owned connection/queue; it does not claim that the independently operating oximeter stopped measuring or restore an unknown prior stream mask. `nativeAcquisitionStopped:false` states that limit.

Default frame capacity8192 bytes, max 65535; at least 38 bytes is required. FIFO defaults 128/max 4096 frames, retained allocation defaults 1 MiB/max 64 MiB. Retained byte accounting includes frame bytes, payload and decoded arrays and counts shared signed optical views once. Exact lengths precede channel allocation; all parsers are linear and FIFO enqueue/dequeue isO(1). The default 8192-byte optical body allows910 rows; at 65535 it allows7281. XYZ defaults 1365 rows and maximum 10922. Display maximum count follows the same exact frame bound. There is no unbounded concatenation, background drain, replay or filtering worker started implicitly.

Command deadlines default 5s/max 300s, close2s/max 30s and inter-write pause0/max 1000 ms. Native GATT writes remain bounded 20-byte chunks and notifications65536 bytes. One shared command/GATT/ownership/pull/HTTP engine provides late-open fencing, cancellation and owned cleanup across S2/S3/Si and these OxyII selections. A slow consumer controls FIFO draining; exceeding the explicit bounds fails rather than fabricating backpressure at the sensor.

## Workers, evidence and remaining coverage

Use the same definition in an [existing worker/demo HTTP factory](../../../api/SERVER.md): `{ring:{device:viatomOxy2AutomaticDevice(mapping,options),setup:{}}}`. Acquisition, decoding and HTTP can run in the chosen worker; typed arrays, native fields and raw clocks survive the existing authenticated wire format. Open host/native links within their worker where available; DOM/plugin device objects are not assumed transferable. No native SDK, BLE plugin, cipher backend or server dependency is downloaded on import. Target-user access and host authorization remain explicit.

Pinned evidence is in `viatom-coverage.json#sourcePins.oxy2Automatic`: LepuDemo commit `c6b54051b44bf4cbc106d03477f252e7964a0b5c`, SDK1.3.9 AAR SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. Static inspection traced registry219/220/221/226, `doab.dof` feeds, `doad.this` mask bits/commands and the shared payload classes. The encrypted dispatch branches confirm encryption is a separate session condition; this plaintext facade does not implement that setup. No SDK execution, installation, redistribution or key/signing extraction occurred.

Validation:12 new focused main tests plus 52 affected S2/S3/Si/OxyII-demand regressions; one new authenticated separate-worker HTTP check plus four worker regressions; strict positive/negative type consumers. Tests cover nine exact structural GATT selections, all 16 masks, all 28 four-feed fragmentation widths, stable/volatile INFO, raw words/sleep/XYZ, interleaved controls, counters/receipt clocks, frame/allocation bounds, exclusive ownership, deadlines/abort and cleanup. Physical/current-firmware/mobile/sustained recovery acceptance remains priority 1, last.

The [pinned35/9 model tables](VIATOM-OXY-MODEL-COVERAGE.md) are now complete, including the final12 classic/five OxyII selections. The declared key-reply encrypted automatic baseline is implemented separately; unknown/private-key firmware and alternate radio/file body contracts remain explicit boundaries. These are selected source-contract policies, not physical acceptance claims.

[Encrypted automatic acquisition](VIATOM-OXY2-ENCRYPTED.md) now shares this same native/common FIFO engine via explicit crypto hooks. This plaintext factory/profile retains synchronous receive admission and rejects authentication/cipher setup. Choose the declared encrypted factory when its independently established key-reply contract applies.

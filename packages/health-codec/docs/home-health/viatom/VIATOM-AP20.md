# AP-20 / AP-20-WPS local sensor API

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Use](#use)
- [Typed common and native handles](#typed-common-and-native-handles)
- [Protocol/data coverage](#protocoldata-coverage)
- [Ownership,resources and workers](#ownershipresources-and-workers)
- [Evidence and validation](#evidence-and-validation)

</details>
<!-- end guide navigation -->

<img src="../../../assets/icons/viatom.svg" width="24" height="24" alt="Wellue AP20"> Selected plaintext BLE protocol for SDK labels **AP-20 (41)** and **AP-20-WPS (100)**. Implementation baseline complete; physical/current-firmware/mobile acceptance remains priority1,last. This is a local integration,not a cloud service.

## Use

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomAp20Device } from 'health-codec/local/viatom/ap20';

// selectedDevice is your authorized Web Bluetooth/Capacitor device handle.
// These pins are complete previously known native response bodies,not Bluetooth names.
const board = createHealthApi({
  ap: viatomAp20Device(
    { respiration: true, ppg: true, oxygenSaturation: true },
    {
      profile: 'ap20-sdk139',
      model: 'AP-20',
      device: selectedDevice,
      expectedDeviceId: selectedDevice.id,
      expectedInfoPayload: knownInfoBody,
      expectedSerialPayload: knownSerialBody,
      source: {
        transport: 'ble',
        targetUserId: userId,
        connectionId: sessionId,
        deviceId: selectedDevice.id,
      },
      streams: {
        oxygenParameters: true,
        oxygenWave: true,
        breathParameters: true,
        breathWave: true,
      },
    },
  ),
}).device('ap');
await board.start({});
const next = await board.getRespiration();
if (next.status === 'ok') {
  const r = next.data.respiration;
  if (r.kind === 'breath-wave') consumeCounts(r.flowRaw, r.snoreRaw);
  else consumeRate(r.respirationRate, r.noBreathing);
  saveNative(next.raw); // source,full frame,host receipt time and unchanged payload
}
await board.api.connection().setStreaming('breathWave', false); // explicit device command
await board.disconnect();
```

Use `openLink(signal,fail)` instead of `device` for an authorized existing host BLE link. Exactly one is required. [Command GATT](../../../src/transports/bluetooth/command-gatt.ts) uses the same structural device handle for Web Bluetooth and the existing Capacitor BLE route. Grant FFB0 service access before connection; commands and notifications share FFB2. Characteristic UUIDs do not prove a product or firmware identity. Both full native INFO and serial pins and the selected link ID are checked before optional feed writes; bytes are snapshotted before asynchronous I/O. Metadata/getInfo/getSerial return isolated copies.

Omitting `streams` performs **only serial then INFO**. No auto clock synchronization, heartbeat, settings change or measurement polling. Enabling/disabling any feed is explicit. The SDK's generic realtime/file-list operations are stubs; this API does not invent demand polls or history access.

## Typed common and native handles

Only selected common methods appear in completion. Native methods are available through **`.api.connection()`**. All common sensor/event getters consume one bounded FIFO; they do not retain independent copies for each getter. A getter skips unmatched packets until a matching retained reading or no data. Use `getEvents()` or native `read()` for an ordered mixed stream, and use the paired `parameters` object when SpO2/HR/PI/status must come from the same packet. Calling separate getters does not replay a packet. Native `read()` is nonblocking and returns `null` if empty; apply consumer backoff rather than a busy loop.

| Common selection | Getter | Data |
| --- | --- | --- |
| `oxygenSaturation` | `getOxygenSaturation()` | `Uint8Array values`, invalid/outside-range flags, `%`, complete correlated oxygen parameters |
| `heartRate` | `getHeartRate()` | `Uint16Array values`, invalid/outside-range flags, `bpm`, same complete parameter shape |
| `ppg` | `getPpg()` | Source bytes, low7 amplitudes, high bits, SDK alternate inverted samples, extensions, native-count unit, host retained sample index |
| `respiration` | `getRespiration()` | Discriminated `breath-parameters` or `breath-wave`; rate/sign or both nasal flow/snore words |
| `events` | `getEvents()` | Canonical event batch plus complete original native reading; unknown messages remain opaque |
| `profile` | `getProfile()` | Model/SDK ID, pinned serial/INFO frames, selected feed policy, no polling/clock-sync and unestablished continuity |

`createViatomAp20(options)` exposes native `ready`, `getInfo()`, `getSerial()`, `getBattery()`, `getConfig(0|1|2|3|4)`, `setStreaming(stream,boolean)`, `read()`, `metadata()`, `stats()`, `close()` and `closed`. Query results are `{data,frame}`. Stream names distinguish `oxygenParameters`, `oxygenWave`, `breathParameters`, `breathWave`. There is no second native-tools property.

## Protocol/data coverage

Strict AA55/type/u8-length/message/payload/CRC8 framing reuses the canonical PC-oximetry engine. Length counts message+payload+CRC; payload0..253, physical frame6..259. CRC8 is reflected polynomial8C/init0. Fixed 259-byte parser scratch, at most 1 MiB input and 256 complete frames per push. Arbitrary notification splitting/coalescing is supported; bad headers/CRC/length/known-prefix shapes fail closed without scan/resync. `reset()` erases partial parser bytes; native close uses that same canonical reset.

| Response | Minimum prefix | Preserved fields |
| --- | --- | --- |
| F0/01 INFO | 3 | Two software bytes, hardware byte, exact uppercase hexadecimal nibble strings, remaining name bytes, printable ASCII or null, and SDK signed Java byte-to-char name view |
| F0/02 serial | Native pinned body | Exact bytes, printable ASCII or null, and signed Java character view; not UTF8 or automatically trimmed |
| F0/03 battery | 1 | All bytes, SDK signed 32-bit little-endian OR/shift folding, unsigned view and quarter-level range only when0..3 |
| 0F/01 oxygen parameters | 6 | SpO2 u8, full LE16 pulse, PI raw byte and /10%, probe-off/search flags, full flag bytes, battery top2 bits; extensions retained in `raw` |
| 0F/02 oxygen waveform | 5 | First five source bytes, `byte&127` samples, high bits and `127-(byte&127)` SDK alternate view, remaining extensions |
| 2D/02 nasal parameters | 2 | Respiratory rate u8, zero-invalid/documented6..60 flags, native `signRaw`/no-breathing source bit0, full status byte and extensions |
| 2D/01 nasal waveform | 4 | Full unsigned LE16 flow and snore words, exact two-byte slices, above4095 flags and extensions |
| F0/04 backlight | 1 | Value byte, selector0 in typed result, full native body/extensions |
| 0F/11 configuration | 2 | Echoed selector, value byte, known setting/range or null, full raw/extensions; native query enforces the requested selector |
| 0F/04, 05 and 2D/03, 04 | Any | Raw stream acknowledgement bytes; no fabricated enabled/success field |
| Other type/message | Any | Opaque raw bytes and original numeric type/message |

Oxygen/raw nasal waveform magnitudes have **native-count** units. No L/min, dB, calibrated PPG, derived apnea score or clinical validity is inferred. Source zero-invalid markers and documented ranges do not discard/clamp outlying values. The original source describes oxygen and nasal parameters at 1 Hz, waves at 50 Hz. Those are nominal sample rates, not measured notification cadence or verified timing. Each nasal packet contains one flow/snore pair; each oxygen waveform contains five samples. No device counter, UTC, sample-loss or continuity is attested. Host receipt milliseconds and independent retained oxygen/nasal waveform indices remain explicit; they are not interpolated into device timestamps.

### Queries and controls

| Operation | Request / response | Body |
| --- | --- | --- |
| Serial | F0/82 → F0/02 | Empty |
| INFO | F0/81 → F0/01 | Empty |
| Battery | F0/83 → F0/03 | Empty |
| `getConfig(0)` backlight | F0/84 → F0/04 | Empty; distinct source dispatcher route |
| `getConfig(1..4)` | 0F/91 → 0F/11 | Requested selector |
| Oxygen parameters | 0F/84 → 0F/04 | Boolean0/1 |
| Oxygen waveform | 0F/85 → 0F/05 | Boolean0/1 |
| Nasal parameters | 2D/83 → **2D/04** | Boolean0/1; source ACK ID is swapped |
| Nasal waveform | 2D/84 → **2D/03** | Boolean0/1; source ACK ID is swapped |

Settings read selectors:0 backlight0..5; 1 alarm switch0..1; 2 low SpO2 85..99; 3 low pulse30..99; 4 high pulse100..250. Unknown/out-of-range values remain visible. No settings writer, clock writer, reset, factory command, history/file operation or encryption/key provider is exposed. Stream acknowledgement preserves the native response only; it does not assert future samples or prove acquisition started/stopped.

## Ownership,resources and workers

One command/public transaction at a time; overlap reports `busy`. Config selector or repeated identity mismatches close the session. Unsolicited query/control acknowledgements are rejected instead of satisfying later requests. Unknown data messages stay inspectable; unsupported encryption messages are not treated as plaintext sensors.

One O(1) queue defaults to 128 packets, hard 4096, and 1 MiB of retained typed-array backing bytes, hard 64 MiB. `maxBufferedFrames` and `maxBufferedBytes` bound different resources. Frame/payload/raw copies, wave projections and extension arrays are counted. Overflow closes visibly; no silent overwrite. Delivered packets release queue accounting. `stats()` reports retained bytes/frames, received/delivered/discarded packets, pending bytes and independent waveform sample counts. Abort/fault/close clear retained queue/parser data. Idempotent close returns native link evidence, discarded frame count and partial bytes; `nativeAcquisitionStopped:false` accurately reflects that disconnect sends no automatic stop command. Explicit stop ACK still does not prove physical acquisition state. Forced backend close retains shared ownership quarantine.

Timeout defaults 5s/hard 300s, close2s/hard 30s, optional write pause0..1000 ms. Writes follow the granted link's packet bound. Processing is synchronous and bounded for these small low-rate packets; no per-packet worker or promise is introduced. Existing [worker demo/server](../../api/SERVER.md) can own acquisition and serve the same typed common handles over authenticated HTTP/socket routes. Imported browser code has no Node/vendor runtime or downloads. Worker HTTP test demonstrates all four feeds, profile/source ownership, raw frames and typed arrays through a separate acquisition worker. Full native controls stay on the owner and are not remotely exposed by default.

## Evidence and validation

Pinned [manufacturer API documentation](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#ap-20-bluetoothmodel_ap20) and the [public SDK archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), archive SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `viatom-coverage.json#sourcePins.ap20` records static class hashes and reviewed contracts. Public protocol classes inspected with javap only; SDK not installed, executed, linked or redistributed. Private keys/resources were not used.

14 new main checks +48 focused shared regressions =62; one new authenticated acquisition-worker HTTP +two worker regressions =3. Strict public consumer hints include discriminated nasal I/O, all selectors/feeds, model identity and rejected unsupported methods. Independent Python struct/reference parity covers196608 scalar executions (all 65536 pulse, flow and snore words), 16 request packets and 256 CRC entries; all 256 rate/status/PPG/version values, config values, split/coalesced frames, grant GATT, byte/count bounds, cancel/deadline/busy/close/identity checks are exercised. No physical/current-firmware/phone/sustained-recovery acceptance claimed. That remains priority 1, last.

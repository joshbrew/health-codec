# Wellue/Viatom PC60 family

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact common workflow](#compact-common-workflow)
- [Selected models and identity](#selected-models-and-identity)
- [Native API and output contracts](#native-api-and-output-contracts)
- [Startup,streaming,heartbeat and ownership](#startupstreamingheartbeat-and-ownership)
- [Bounds and integration](#bounds-and-integration)
- [Evidence,checks and remaining limits](#evidencechecks-and-remaining-limits)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/pc60` implements the selected **SDK1.3.9 plaintext PC60 live-data baseline**. The aggregate `health-codec/local/viatom` exports the same factories and error class. [Owned sources](../../../../src/integrations/viatom/pc60/README.md), [remaining model queue](../VIATOM-SUPPORT.md).

The six model selections below describe reviewed SDK routing, not six physical-device acceptances. Choose the model, authorized link and exact expected native identity fields explicitly. A shared Bluetooth UUID or advertising name does not identify the payload edition. Other devices listed in the same SDK API section are queued separately.

## Compact common workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomPc60Device } from 'health-codec/local/viatom/pc60';

const oximeter = createHealthApi({
  finger: viatomPc60Device(
    { oxygenSaturation: true, heartRate: true, ppg: true, events: true },
    {
      profile: 'pc60-sdk139',
      model: 'PC-60FW',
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
      streams: { parameters: true, wave: true }, // Explicit opt-in stream writes after identity reads.
      // heartbeatIntervalMs:5000, // Optional owned timer if this firmware needs it.
    },
  ),
}).device('finger');
await oximeter.start({});

try {
  for await (const reading of oximeter.stream('events'))
    await consume(reading.raw);
} finally {
  await oximeter.disconnect();
}
```

Only selected getter methods appear in type hints. `getOxygenSaturation()` returns a one-point `%` array; `getHeartRate()` returns a one-point `bpm` array. Both retain the **complete correlated native parameter object**, including perfusion index, probe/search flags, battery bits and out-of-documentation-range values. `getPpg()` returns five SDK seven-bit samples alongside the full original sample bytes, high bits, extensions and nominal 50 Hz metadata. `getEvents()` yields every passive native packet, including working status, battery, optical-frequency and opaque messages. Add `profile:true` for `getProfile()` and setup metadata.

All sensor getters consume **one shared FIFO**. They do not replay a cached parameter result or duplicate the same packet across SpO2 and pulse calls. To correlate quantities, use the complete `parameters` object on either result, or consume native events once. Profile reads are independent of that sensor cursor. Nonmatching packets are visibly skipped with a4096-reading limit; there are no independent unbounded per-getter queues.

Provide exactly one already granted browser/Capacitor-compatible `device` or an owned `openLink(signal,fail)` host byte-link. Definitions snapshot identity buffers, source and stream options before connecting. There is no implicit chooser, scan, driver download, account login or SDK install. The host owns device/patient authorization and target-user association. PC60 packets do not authenticate an application account.

## Selected models and identity

| Model selection | Service / write / notify | INFO / serial behavior |
| --- | --- | --- |
| `PC-60FW`, `PC-60NW-1` | Nordic UART `6E400001` / `6E400002` / `6E400003`, suffix `-B5A3-F393-E0A9-E50E24DCCA9E` | Explicit F0/02 serial read, then F0/01 INFO; both complete bodies must match the supplied pins |
| `PC-60NW_SN`, `PC-60NW`, `PC-60NW_BLE`, `PC-60NW-WPS` | `0000FFF0` / `0000FFF2` / `0000FFF1`, suffix `-0000-1000-8000-00805F9B34FB` | Explicit0F/03 INFO; no established serial query for this selected SDK path |

`viatomPc60Profiles` exposes the frozen service and dialect policies. `expectedInfoPayload` is the entire native INFO body, including name bytes. F0 models additionally require `expectedSerialPayload` as complete native serial-reply bytes; 0F model options reject that field. This requirement is also expressed in the options union for editor hints. The `_SN` marketing/SDK label does not authorize inventing a serial field in the 0F INFO body.

F0 INFO requires at least three bytes:software bytes 0/1, hardware byte 2, then name bytes.0F INFO requires two:software byte 0, hardware byte 1, then name bytes. Version strings preserve the SDK's decimal nibble expansion, including nibbles10–15; they are not semantic-version comparisons. `nameBytes` is authoritative, `deviceName` is printable ASCII or null, and `sdkDeviceName` retains the SDK's unusual Java signed-byte-to-char view. The advertised Bluetooth name never replaces source name bytes. No null trimming, UTF-8 assumption or serial normalization changes the identity pin.

Metadata reports `selected-link-info-and-serial` or `selected-link-and-info`. Neither is cryptographic hardware attestation. Store known expected native identity buffers in application configuration obtained from an authorized source; the library does not auto-accept whichever reply arrives first.

## Native API and output contracts

```js
import { createViatomPc60 } from 'health-codec/local/viatom/pc60';

const connection = createViatomPc60(options);
await connection.ready;

try {
  const info = await connection.getInfo();
  const branch = await connection.getBranch();
  await connection.setStreaming('wave', true);
  await connection.heartbeat(); // Manual request;no timer is created by this call.
  const packet = await connection.read(); // One packet,or null immediately.
} finally {
  await connection.close();
}
```

The same native connection is accessible through `oximeter.api.connection()`. `.api` is the canonical native entry; there is no duplicate alias. `getInfo()`, F0-profile `getSerial()`, `getBranch()`, `setStreaming()` and `heartbeat()` return typed `{data,frame}` responses. INFO/serial re-reads enforce the original pins. `getSerial()` rejects on 0F profiles without sending a command. Metadata reads do not send a device request.

| Message | Complete selected body / interpretation |
| --- | --- |
| F0/01 INFO | Software2 bytes, hardware1 byte, name remainder; raw bytes and SDK nibble/character views |
| 0F/03 INFO | Software1 byte, hardware1 byte, name remainder |
| F0/02 serial; F0/41 branch | All original bytes and printable-ASCII-or-null view; no guessed trimming or product auto-selection |
| 0F/01 live parameters | Minimum 6 bytes:SpO2 byte 0, pulse LE16 at 1, PI byte 3 divided by 10 for percent, flags byte 4, battery/status byte 5, all extensions retained |
| 0F/02 waveform | Minimum 5 bytes:first 5 full source bytes, `source&127` SDK samples, high bits separately, remainder preserved |
| F0/03 battery | Minimum 1 byte:quarter code 0–3 maps to a25-percentage-point range; other codes retained with null range |
| 0F/21 working status | Minimum 4 bytes:mode, step, parameter1, parameter2; mode 1 spot-check, 2 continuous, 3 menu, otherwise null; reserved/extensions retained |
| 0F/20 optical frequency | 4–7-byte bodies use LE16 red at 0 and infrared at 2; 8+ use LE32 infrared at 0 and red at 4. Unsigned words, SDK signed 32 views and extensions retained |
| 0F/00 heartbeat | Original reply body; no inferred sensor measurement |
| 0F/04 /0F/05 stream ACK | Parameter/wave ACK with original body; receipt is not a proof of future sample arrival |
| Other pairs | Typed opaque data with original type, message, body and frame; no guessed decoder |

The inspected SDK reads the full16-bit pulse word despite documenting0..511 bpm. The implementation preserves all 0..65535 values and exposes `pulseOutsideDocumentedRange`; it does not mask the word to nine bits. SpO2 outside0..100 similarly remains visible. Zero is reported invalid for SpO2, pulse and PI per the public documentation. Probe-off and pulse-searching flags are byte 4 bits 1 and 2. Battery quarter comes from byte 5 bits 6–7; lower bits remain available. Out-of-range flags and device diagnostics are source facts, not a clinical-validity decision.

The SDK exposes five waveform values after stripping bit7; we retain that high bit without inventing its meaning or presenting stripped values as the original ADC word. The documented nominal rate is 50 Hz, parameter updates1 Hz. Neither packet contains an established device counter or timestamp. Raw readings use host-receipt UTC milliseconds; `waveStartIndex`/common `startIndex` counts **host-retained** waveform samples only. It does not prove continuity, measure cadence or reconstruct losses. `cadenceVerified:false` and `continuity:'not-established'` remain explicit. There is no implicit filter, resampling, HRV calculation or gain calibration.

Working-status step meaning depends on mode. For spot-check, step 0 is idle, 1 preparing, 2 measuring with parameter1 showing a countdown, 3 result with SpO2/pulse parameters, 4 analysis-result with a device-authored result code, and 5 finish. Unknown codes remain raw. Optical-frequency replies do not establish calibrated wavelengths, units or an fNIRS/NIR measurement API.

## Startup,streaming,heartbeat and ownership

Default setup subscribes and reads selected identity only. `streams:{parameters:true,wave:true}` explicitly enables those feeds **after all identity pins pass**. Supplying false explicitly disables that stream. Missing properties send no corresponding write. Native `setStreaming(stream,enabled)` offers the same operation with retained ACK. There is no automatic measurement start, clock sync, serial/branch-code change, reset or unbounded generic register writer.

`heartbeat()` sends the reviewed0F/80 request with native interval byte 5 by default; the optional argument is a raw0..255 byte. Its device-side timing semantics are not inferred beyond the inspected SDK behavior. The SDK schedules another request five seconds after a reply on selected0F paths. For hosts that need that behavior, `heartbeatIntervalMs:5000` opts into an owned bounded timer using native byte 5. The host interval accepts1000..60000 ms. The timer starts after readiness, schedules again only after the previous operation settles, skips busy command ticks visibly, and stops on abort, disconnect or fault. A failed heartbeat closes the session; it does not retry/reconnect or keep the device alive after ownership ends. `automaticHeartbeats` and `skippedHeartbeatTicks` are reported in `stats()`.

Use explicit heartbeat configuration appropriate to accepted firmware; omitting it creates no idle timer. Timer-based host scheduling is not a sensor sampling clock. Disabling a feed does not claim to stop physical acquisition. `close()` returns `nativeAcquisitionStopped:false`; it closes the owned link without silently sending stream/control writes.

Native queries and control requests share one exclusive operation slot. Passive packets can arrive during a request and enter the bounded ring. Duplicate/unsolicited identity and stream-control replies are ownership failures. An encrypted handshake reply is unsupported; there is no plaintext fallback, key guessing or bundled vendor decryption backend.

## Bounds and integration

The strict AA55 frame has type byte 2, length byte 3, message byte 4, body and a reflected CRC8 with polynomial8C/init0. Length counts message+body+CRC, so2..255 gives total6..259 bytes. The PC80 CRC primitive is reused; PC80 framing and payloads are not substituted. Requests set the message high bit; responses use selected low-bit message IDs. The decoder uses one fixed 259-byte scratch buffer, handles fragmentation/coalescing, limits each push to 1 MiB and 256 frames, and fails after corruption rather than silently resynchronizing/discarding bytes.

The native queue is a fixed-capacity O(1) ring, default 128 frames, hard 4096. Overflow fails instead of overwriting results. No drain/prefetch task or second common-layer queue is added. Requests and writes default to 5 seconds, hard 300 seconds; cleanup defaults to 2 seconds, hard 30 seconds. Writes respect the smaller of 20 bytes and the selected link limit, with optional bounded inter-chunk pauses. The shared command/GATT lifecycle handles cancellation, late providers, exclusive link ownership, settled writes and forced-close quarantine across aggregate/isolated entries.

The ordinary [worker/demo server](../../../api/SERVER.md) composition accepts this same device definition:register `finger:{device:viatomPc60Device(mapping,options),setup:{}}` in a worker-owned module. Keep browser/Capacitor BLE permission acquisition on its platform; inject a host BLE provider when running in Node. HTTP/socket clients receive typed common/native data through the existing wire format, including typed arrays. There is no separate PC60 server/backend download and no added runtime dependency.

## Evidence,checks and remaining limits

The source audit uses the pinned [manufacturer example and PC60 API section](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md) and its public SDK1.3.9 class constructors/dispatch. Dispatcher, requests, frame, CRC, INFO, parameter, wave/status/optical bodies and radio-selection classes are hashed in `viatom-coverage.json#sourcePins.pc60`. Static inspection only; no vendor SDK execution, installation or redistribution. The existing representative Wellue icon is reused.

Validation:20 focused checks, independent forward-polynomial CRC vectors, all 65536 native pulse words, all 256 waveform/status/PI/battery byte values, both structural GATT services, small host-write chunks, snapshots, identity mismatch, malformed input, overflow, exclusive operations, cancellation/deadline/late-open/forced-close ownership, ring wrap, heartbeat scheduling, strict selected-method hints and an actual worker/authenticated HTTP check.60 affected BPM188/PC80 regression checks and an additional BPM188 worker/HTTP regression pass. Package checks keep the public entry inert and exclude SDK/build/test artifacts and credentials.

This selected plaintext live-data baseline is implemented. Physical/current-firmware/mobile-driver acceptance is pending. Historical files/log retrieval is not documented by the inspected PC60 section and is not invented. Encrypted editions/authentication, other model labels/serial/WPS radio branches, unknown waveform-bit semantics, optical calibration, loss detection, sustained performance and recovery remain explicit limits. PF/POD/OxySmart/SP20 stay separate model-queue work; PC68 has its own implemented selected baseline; PC66 has its own implemented selected baseline; a shared SDK parser does not automatically complete them. **PC66 selected live data is implemented; PC68 selected live/query/stored data is implemented; PF/POD selected data-access baseline is implemented; OxySmart selected live data is implemented; SP20 selected sensor/query data is implemented; ring/overnight variants are next; priority 2 remains active.**

PC60 now delegates its reviewed frame/data/type/native/common implementation to `src/integrations/viatom/pc-oximetry`, shared with the separately selected [PC66](VIATOM-PC66.md) policies. Existing PC60 family/profile/metadata and public entry points remain concrete; there is one engine and representation.80 affected regressions and the PC60 worker/HTTP check passed after extraction.

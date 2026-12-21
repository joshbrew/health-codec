# Wellue/Viatom PC-68B

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact live workflow](#compact-live-workflow)
- [Native API and complete live outputs](#native-api-and-complete-live-outputs)
- [Common getters](#common-getters)
- [Complete native directory and recording transfer](#complete-native-directory-and-recording-transfer)
- [Compact finite stored readers](#compact-finite-stored-readers)
- [Controls,bounds and worker composition](#controlsbounds-and-worker-composition)
- [Evidence and acceptance limits](#evidence-and-acceptance-limits)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/pc68` implements the selected **SDK1.3.9 plaintext PC-68B live/query/directory/recording baseline**. The aggregate `health-codec/local/viatom` exports the same factories. [Owned sources](../../../../src/integrations/viatom/pc68/README.md), [remaining model queue](../VIATOM-SUPPORT.md).

PC68 shares reviewed AA55 framing and basic waveform/scalar primitives with PC60/PC66. It has its own duplex Bluetooth characteristic, hexadecimal version strings, probe/voltage fields, heartbeat/config/time replies and stored-recording transfer. Those contracts remain explicit; PC68 is not registered as a PC60/PC66 model alias.

## Compact live workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomPc68Device } from 'health-codec/local/viatom/pc68';

const oximeter = createHealthApi({
  finger: viatomPc68Device(
    { oxygenSaturation: true, heartRate: true, ppg: true, events: true },
    {
      profile: 'pc68-sdk139',
      model: 'PC-68B',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      expectedInfoPayload: knownNativeInfoBody,
      expectedSerialPayload: knownNativeSerialReplyBody,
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

Provide exactly one already granted browser/Capacitor-compatible `device` or owned `openLink(signal,fail)` host byte-link. `viatomPc68Gatt` declares service `0000FFB0-0000-1000-8000-00805F9B34FB` and **the same `0000FFB2` characteristic for both writes and notifications**. The shared GATT owner supports that duplex case. No chooser, scan, driver/backend installation, account login or sampling timer starts on import.

The host selects/authorizes the physical link and participant. `source.targetUserId` is an explicit application association; the sensor does not authenticate an application/Google account. Setup snapshots expected identity buffers, source and stream options, subscribes, reads F0/02 serial, then F0/01 INFO. Both complete bodies must match their pins before optional feed writes. Serial pins must be nonempty; empty-serial editions are outside this selected baseline. There is no name/UUID-based decoder selection or hardware-attestation claim.

## Native API and complete live outputs

The connection is available directly through `createViatomPc68(options)` or on the common handle's canonical `.api.connection()`:

```js
const native = oximeter.api.connection();
const config = await native.getConfig();
const time = await native.getTime();
await native.setStreaming('wave', false);
const heartbeat = await native.heartbeat();
const directory = await native.listFiles();
const file = await native.readFile(directory.entries[0].index);
```

`getInfo()`, `getSerial()`, `getConfig()`, `getTime()`, `setStreaming()` and `heartbeat()` return typed `{data,frame}`. INFO/serial re-reads enforce the original pins. Metadata/profile reads do not send a command. Native hints include the selected PC68 methods and their full output structures; there is one `.api` property and no duplicate native alias.

| Native message | Selected expected body and interpretation |
| --- | --- |
| F0/01 INFO | Minimum 3 bytes:software bytes 0/1, hardware byte 2, name remainder. Full bytes, printable-ASCII-or-null name and exact SDK signed-byte-to-character name view |
| F0/02 serial | Complete original bytes, printable-ASCII-or-null view; no trimming or name-derived serial |
| 0F/01 live parameters | Minimum 6 bytes:SpO2 byte 0, pulse LE16 at 1, PI byte 3 divided by 10, status byte 4, voltage/battery byte 5, extensions preserved |
| 0F/02 waveform | Minimum 5 bytes:first 5 full source bytes, SDK low-seven-bit samples, high bits and extensions separately |
| 0F/00 heartbeat | Minimum 4 bytes:native interval byte 0, probe/search/check flags byte 1, voltage/battery/wave-enable flags byte 2, parameter-enable flags byte 3, extensions retained |
| 0F/06 time | Minimum 7 bytes:BE16 full year, month, day, hour, minute, second. Gregorian-valid flag and original bytes; device-civil clock with no inferred timezone |
| 0F/0C config | Minimum 6 bytes:alert code, SpO2 low, pulse low, pulse high, pulse-beep code, sensor-alert code, extensions. Boolean views are true only for native code 1; unknown codes remain available |
| 0F/04 /0F/05 stream ACK | Parameter/wave ACK with complete original body; receipt does not guarantee future samples |
| 0F/0A /0F/0B transfer | Context-owned directory/metadata and content frames; not unsolicited live samples |
| Other pairs | Typed opaque native body/type/message/frame without a guessed decoder |

PC68's INFO versions use **hexadecimal nibble characters**:nativeAB becomes `A.B`, not PC60/PC66's decimal-nibble `10.11`. `versionEncoding:'hex-nibble-text'` makes that difference visible. These strings are not semantic-version comparisons. Original native name bytes remain authoritative; the advertised Bluetooth name never replaces them.

The parameter reader retains all 16 pulse bits despite the README's0..511 bpm description. It exposes out-of-documentation-range flags instead of masking values. SpO2 outside0..100 is also retained. Zero-invalid flags for live SpO2, pulse and PI follow the public documentation. Probe-off, searching and check-probe are byte 4 bits 1/2/3. Battery quarter comes from byte 5 bits 6–7; the complete flag byte survives. The voltage code is byte 5 low5 bits divided by 10, so the inspected encoding yields0..3.1V even though the README says0..3.2V. No endpoint correction is invented. Voltage code, bits and decoded volts all remain accessible.

The heartbeat keeps its own flags and voltage fields:byte 1 bits 1/2/3 identify probe/search/check, byte 2 low5 bits give voltage, bits 6–7 battery quarter, bit5 waveform enabled, and byte 3 bit0 parameters enabled. These are source-authored states, not clinical-validity conclusions.

Waveform `sourceSamples` preserves all 8 bits, `samples` preserves the SDK's `source&127` view, and `highBits` retains the unestablished high-bit meaning. The README documents nominal 50 Hz waveform/1 Hz parameter updates. There is no established device sample counter/timestamp. Host-receipt UTC milliseconds and host-retained waveform indexes do not reconstruct loss or prove continuity. `cadenceVerified:false` and `continuity:'not-established'` remain explicit. No implicit filter, resampling, gain calibration or HRV computation changes raw data.

## Common getters

`viatomPc68Device(mapping,options)` offers only selected methods in editor hints:

- `oxygenSaturation:true` → `getOxygenSaturation()`:one-point `Uint8Array`, percent unit, live invalid/out-of-range masks and complete correlated PC68 parameters, including voltage/check-probe.
- `heartRate:true` → `getHeartRate()`:one-point `Uint16Array`, bpm unit, the same complete parameter object and source masks.
- `ppg:true` → `getPpg()`:full-source/SDK waveform views, high bits, extensions, host-retained start index and nominal 50 Hz metadata.
- `events:true` → `getEvents()`:passive native packets with canonical event clock/code plus original frame/data. Query replies return through their owned native methods; they are not replayed into this FIFO.
- `profile:true` → `getProfile()`:checked model/identity/behavior metadata without consuming a sensor packet.

Sensor getters share one bounded cursor; they consume new packets and do not replay a cached result or duplicate one parameter packet across separate SpO2/HR reads. Use the complete `parameters` object on either result, or consume native events once, to correlate quantities. Nonmatching packets are visibly counted/skipped, up to 4096 per requested reading plus common deadlines/cancellation. Profile reads are independent.

## Complete native directory and recording transfer

`listFiles(options?)` sends0F/8A with BE16FFFF. A0F/0A header carriesFFFF plus aBE16 entry count. Every following row must have the next contiguous BE16 index and a complete seven-byte native calendar. All original row frames and date extensions are retained. Empty count 0 completes explicitly at the header. Missing headers/rows, duplicate or out-of-order rows, truncated calendars, extra rows and budget/deadline/cancellation failures cannot yield partial success.

The result contains `requestRaw`, `header`, `declaredEntries`, `entries`, `receivedWireBytes`, `complete:true`, completion `declared-contiguous-index-count`, integrity `frame-crc-only` and snapshot `not-established`. Each entry has its native `index`, `calendar` and original `frame`. Calendars use a BE16 year and remain device-civil; invalid calendar values are retained with `valid:false`. No timestamp-derived filename or UTC date is invented.

`readFile(index,options?)` accepts explicit indices0..65534; FFFF is reserved for listing. It sends the same0F/8A request with the selected BE16 index. The first owned0F/0A metadata body must contain at least four bytes; the inspected dispatcher takes the **last four bytes as aBE32 sample count**. Other header bytes remain opaque. The SDK allocates count×2 bytes. The implementation checks that size against bounds before allocating, then requires exactly that many0F/0B content bytes. Odd chunk boundaries are supported; the complete payload still consists of even byte pairs. Empty declared count 0 completes at metadata. Empty chunks, content before metadata, duplicate metadata, overshoot, truncation, excess frames/wire bytes and cancellation/deadline faults fail explicitly.

The returned `ViatomPc68FileDownload` retains the original request, selected index, metadata header, all original response frames, full body bytes, full unsigned declared count and separate SDK signed 32 count view. Completion is **`declared-byte-count`**, not a fabricated END/ACK receipt. There is no established whole-file checksum, counter, transfer snapshot or echoed index/time identity in the opaque metadata prefix. `association:'caller-selected-directory-index'` states the host's selection without pretending that the payload proves it. Refresh the directory and manage index changes in host policy; the library does not hide a filename cache or stale-index retry.

Both operations are exclusive with other native commands, but the separate bounded live FIFO remains readable. If firmware continues live feeds during a long transfer, explicitly disable the desired feeds before transfer or drain native live data concurrently. Overflow stays visible; bulk transfer never silently drops a live result. No automatic feed toggle/re-enable, delete or clock write accompanies a download.

## Compact finite stored readers

The inspected stored body is interleaved **unsigned SpO2 byte, pulse byte** per record. It is not the live LE16 pulse structure. No historical cadence, timestamp, sentinel/clinical-validity or PPG trace is established by that body.

```js
import { viatomPc68RecordingDevice } from 'health-codec/local/viatom/pc68';

const stored = createHealthApi({
  recording: viatomPc68RecordingDevice(
    { oxygenSaturation: true, heartRate: true, profile: true },
    {
      native: {
        ...options,
        fileIndex: selectedDirectoryIndex,
        streams: { parameters: false, wave: false },
      },
      batchRecords: 512,
    },
  ),
}).device('recording');
await stored.start({}); // Identity,complete transfer,clean native close,then finite readiness.
try {
  for await (const r of stored.stream('oxygenSaturation')) await consume(r);
} finally {
  await stored.disconnect();
}
```

The native branch does not expose a finite reader until complete transfer and clean link close both succeed. Forced/unsettled close prevents readiness. `.api.connection().acquisition()` returns the retained native metadata/download/close receipt. The application owns authorization for those raw identity/recording details. No request/close state is falsely described as stopping physical acquisition.

For already acquired body bytes, use `viatomPc68RecordingDevice(mapping,{bytes,source,batchRecords:512})` or `openViatomPc68Recording(bytes,{source,requestedIndex,maxBytes})`. This is an explicit body reader, not format sniffing of arbitrary vendor exports. It snapshots bytes, rejects odd length and shared mutable backing, decodes bounded blocks without expanding the whole file into record objects, and releases its body on close. Returned blocks own their raw byte slice and typed arrays. `readBlock()`/`bytes()`/`profile()` reject after close; EOF is a stable empty final block.

Stored common SpO2 and pulse getters return `Uint8Array` values with record-index clocks, unknown cadence and validity `not-specified`. They share one finite record cursor; profile reads do not consume it. Correlated byte-pair values remain together in `raw.block`. There is no invented stored PPG/ECG/sleep method or forced1 Hz/50 Hz history clock. The pure-file branch's acquisition receipt is null.

## Controls,bounds and worker composition

Default setup reads identity only. `streams:{parameters:true,wave:true}` explicitly enables feeds **after pins pass**; false disables a feed, and an omitted key sends no corresponding write. `getConfig()` uses the reviewed0F/8C **seven-zero-byte read request**; it never writes alarm thresholds. `getTime()` reads native civil time and never synchronizes the device clock. Delete-file, time-set, config-set and measurement/reset controls are excluded from the finite public encoder/native vocabulary.

`heartbeat(intervalByte?)` sends0F/80 manually with default native byte 5. Its raw interval argument is 0..255, not an inferred unit conversion. `heartbeatIntervalMs:5000` opts into the shared owned host timer, valid1000..60000 ms. Only one heartbeat settles at a time; busy command/bulk ticks are visibly skipped. The timer starts after readiness and stops on abort, disconnect or fault. It does not retry/reconnect or continue after ownership ends. Sensor sampling and this host timer have different clocks.

AA55 framing uses the shared fixed 259-byte decoder and reflectedCRC8(8C/init0). Length counts message+body+CRC:2..255 gives6..259 total bytes. Each push is bounded to 1 MiB/256 frames; corruption is terminal without scan/resync. Native live ring default 128, hard 4096, uses O(1) push/read and never overwrites a result. Request/write timeout defaults 5 seconds, hard 300; cleanup defaults 2 seconds, hard 30. Writes obey the smaller of 20 bytes and link capacity, with optional bounded pauses. Link ownership, settled writes, late providers and forced-close quarantine use the existing shared command/GATT engine.

Transfer limits:body bytes default 4 MiB/hard 64 MiB; original response wire bytes default 8 MiB/hard 64 MiB; response frames default 8192/hard 65536 including metadata; whole operation default 120 seconds/hard 1 hour. Directory entry cap defaults 4096/hard 65535 and permits explicit0 for an empty-only expectation. Directory payload bytes also count against its body cap. A missing last row/chunk never completes because of an idle interval. Every retained response is budgeted. The finite reader uses the same default 4 MiB/hard 64 MiB body cap and block size default 512/hard 16384 records.

Register live or recording definitions in an ordinary [demo-server worker module](../../../api/SERVER.md) as `{device:definition,setup:{}}`. Host registration owns selected device, pins, file index, user and provider; HTTP/socket clients use ordinary common start/getter/stream handles and the existing canonical typed-array wire. Native controls remain trusted host logic. Browser/Capacitor permissions stay on their platform; Node hosts inject their chosen BLE provider. No PC68 backend/runtime dependency is installed or loaded on import.

## Evidence and acceptance limits

The pinned [manufacturer PC-68B API section](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md) establishes service and live events. SDK1.3.9 `Bluetooth` defines `MODEL_PC_68B=54` (the README spells the constant differently); registry `doa.doac` maps54 to dispatcher `doab.dofg`, using `doab.doai` duplex FFB0/FFB2. Request/frame/INFO/parameter/wave/config/time/heartbeat/directory/stored-body constructors and byte helpers were statically inspected. The stored methods are present in that dispatcher even though the README section omits them. Exact class/source hashes are in `viatom-coverage.json#sourcePins.pc68`. No SDK execution, installation or redistribution.

Validation:25 focused checks, all 65536 live pulse words, all 65536 stored byte pairs, all 256 version/voltage/flag/PI/wave projections, independent request/CRC vectors, every frame split, duplex structural GATT, identity pins, complete/malformed/partial/empty/budgeted directory/file transfer, finite/raw/common data, cancellation/cleanup/ownership and heartbeat behavior. Strict concrete-method hints and an actual separate worker/authenticated HTTP check cover live plus complete native stored acquisition.94 affected PC60/PC66/BPM188/PC80 regressions and three existing worker/HTTP regressions pass after sharing ring/heartbeat/frame primitives. Package checks exclude SDK/test/temp artifacts and credentials; the representative Wellue icon is reused.

The selected plaintext live/query/stored baseline is implemented. Real hardware, current firmware/mobile-driver acceptance, sustained throughput/recovery and other protocol/firmware/auth/radio editions remain pending. Whole-file integrity, transfer snapshot/echoed identity, stored cadence/timezone, unknown waveform/flag semantics and clinical interpretation are not inferred. **PF/POD selected data-access baseline is implemented; OxySmart selected live data is implemented; SP20 selected sensor/query data is implemented; ring/overnight variants are next; the broader Wellue target and priority 2 remain active.**

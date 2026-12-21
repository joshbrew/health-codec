# BBSM BS1 read-only data

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact use](#compact-use)
- [Native and common handles](#native-and-common-handles)
- [GATT and container](#gatt-and-container)
- [Complete live prefix](#complete-live-prefix)
- [Battery and configuration](#battery-and-configuration)
- [INFO text, identity and clocks](#info-text-identity-and-clocks)
- [Ownership, budgets and gateway](#ownership-budgets-and-gateway)
- [Stored directory and complete files](#stored-directory-and-complete-files)
- [Finite common file handle](#finite-common-file-handle)
- [Encrypted-session audit and explicit gate](#encrypted-session-audit-and-explicit-gate)
- [Source and validation](#source-and-validation)

</details>
<!-- end guide navigation -->

<img src="../../../assets/icons/viatom.svg" width="24" height="24" alt="Wellue / Viatom"> Independent browser-compatible **BBSM BS1 / SDK185 / target1187** live respiration, categorical posture, temperature, battery, configuration and INFO. This is a distinct source handler from **BBSM S1 / SDK64**. Explicit profile: `bbsm-bs1-sdk139-plaintext-readonly`. Read-only stored directory/download/source FileContent access is now implemented. The public SDK leaves file content uninterpreted; no stored sensor-row schema is claimed. The final access/inventory audit is complete for this selected plaintext,read-only baseline. Native encrypted sessions remain explicitly unimplemented. All15 selected Wellue model groups are reconciled;this is not all-firmware/device acceptance. Physical/current-firmware/mobile acceptance remains priority1,last.

## Compact use

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomBs1Device } from 'health-codec/local/viatom/bbsm-bs1';

const bs1 = createHealthApi({
  baby: viatomBs1Device(
    { respiration: true, temperature: true, events: true },
    {
      profile: 'bbsm-bs1-sdk139-plaintext-readonly',
      device: selectedDevice,
      expectedDeviceId: selectedDevice.id,
      source: {
        targetUserId: userId,
        connectionId: sessionId,
        deviceId: selectedDevice.id,
        transport: 'ble',
      },
    },
  ),
}).device('baby');
await bs1.start({}); // Subscribe only: no protocol writes.
const result = await bs1.getRespiration(); // Exactly one explicit live query.
if (result.status === 'ok') {
  save(result.data.respiration, result.raw); // Complete correlated source data.
}
const native = bs1.api.connection();
const info = await native.getInfo();
const config = await native.getConfig();
const battery = await native.getBattery();
saveInfo(info.data, config.data, battery.data);
await bs1.disconnect();
```

Pass exactly one already selected structural Web Bluetooth/Capacitor device or host-owned `openLink(signal, fail)` returning a `CommandGattLink`. The shared GATT engine handles either route without a vendor SDK. Request permission with the service below in your host's usual device chooser. The injected link must identify itself as `expectedDeviceId`. Source and options are snapshotted. `targetUserId` is host-supplied ownership metadata, not a verified patient identity; the host is responsible for authorization. Reported INFO serial/deviceType do not authenticate the link or equal SDK model185 by assumption.

Only use this selected profile for a caller-established **plaintext** source. Encrypted startup/key exchange is not implemented here. There is no automatic firmware detection, login, key discovery, clock synchronization, live start/stop command, alarm/configuration write, reset or background polling. An incoming0xFF access-control reply closes the session, erases its owned frame copies and clears pending unsolicited data. It never triggers bootstrap. This is a data-access implementation, not an alarm/clinical monitoring service.

The source SDK's combined INFO method additionally requests battery and its connection workflow can synchronize time. Here those actions are separate: INFO is one query, battery another, and no clock writer is exposed. Unknown connection options are rejected before I/O. The completed access audit below records the explicit encrypted-session gate.

## Native and common handles

| Handle | I/O and behavior |
| --- | --- |
| `createViatomBs1(options)` | Native read-only connection; await `.ready`, then explicit getters or passive FIFO. |
| `getRtData()` | Empty command 0x02; `ViatomBs1Reading<ViatomBs1Realtime>`; complete20-byte prefix required. |
| `getConfig()` | Empty0x00; `ViatomBs1Reading<ViatomBs1Config>`; complete12-byte prefix required. |
| `getInfo()` | Empty0xE1; `ViatomBs1Reading<ViatomBs1Info>`; complete38-byte prefix plus available serial/extension bytes. |
| `getBattery()` | Empty0xE4; `ViatomBs1Reading<ViatomBs1Battery>`; complete4-byte prefix. |
| `read()` / `readBatch(limit=64)` | Nonblocking unsolicited FIFO, one cursor, batch1..256; no additional writes. |
| `metadata()` / `stats()` | Selected profile/model185, unauthenticated link identity, limits, host counters and retained-byte/frame counts. |
| `close()` | Idempotent bounded transport disposal, queue clear and partial-byte report; `nativeAcquisitionStopped:false`. |
| `viatomBs1Device(mapping, options)` | Select only `respiration`, `temperature`, `events`, `profile`; familiar getters through `createHealthApi`. |
| `getRespiration()` | One live query; full correlated `ViatomBs1Realtime` at `.data.respiration`, complete native reading at `.raw`. |
| `getTemperature()` | One live query; `Float64Array` Celsius values with `unit:'Cel'` and complete `.realtime`; native reading at `.raw`. |
| `getEvents()` | Passive source records wrapped as events, including configuration/INFO/battery, unsupported bodies and source errors. Full reading remains `.raw`. |
| `getProfile()` | Static selected metadata, zero native query. |

Select only the common getters your application needs. Each respiration or temperature call makes its own explicit live query; use the correlated realtime data from a single result when you need both together. No second copy/polling stream is created by the common layer. Posture is a categorical code, so this adapter does not pretend it provides raw accelerometer samples. No PPG, ECG, oxygen, sleep or raw respiratory waveform is invented. The source's specific functions remain accessible only through `.api.connection()`.

The explicit native query failure is `ViatomBs1QueryError` with its complete `.response`. Truncated known data produces a format error; gated source failure produces a device error. The canonical operation owner closes after a failed operation; create a fresh connection after resolving the cause. Common/HTTP failures are sanitized and do not serialize the native error response. Standalone decoding returns short known bodies as typed `opaque` records. Unsupported unsolicited commands remain byte-exact opaque data and do not acquire a writer.

## GATT and container

| Purpose | UUID |
| --- | --- |
| Service | `e8fb0001-a14b-98f9-831b-4e2941d01248` |
| Command/write | `e8fb0002-a14b-98f9-831b-4e2941d01248` |
| Response/notify | `e8fb0003-a14b-98f9-831b-4e2941d01248` |

The BS1 handler scans **A5** containers: `A5 command inverse packageType counter lengthLE16 body crc8`. CRC8 polynomial0x07 covers all preceding bytes. The BS1 source handler does not scan0x55 even though a shared SDK response DTO recognizes it. File F2/F3/F4 responses require packageType1; body parsing success alone does not establish clinical validity. The adapter shares one canonical A5 framer/validator with other reviewed users; payload semantics remain BS1-owned.

`encodeViatomBs1Query('info'|'battery'|'config'|'realtime'|'file-list', counter=0)` exposes five empty queries. The native file path adds only fixedF2/F3/F4 read commands. `createViatomBs1Decoder(maxPayloadBytes=8192)` accepts arbitrary notification fragmentation/coalescence, with bounded buffering and poison-on-failure semantics. `decodeViatomBs1Data(frame, maxFiles=255)` independently revalidates raw header/inverse/length/CRC; a substituted `.payload` cannot override the wire body. `decodeViatomBs1Battery(bytes)` is also available for the independent four-byte battery body.

Header rules are deliberately **per command**: configuration and battery require `packageTypeRaw===1`; other values return source `response-error` data. The source INFO, live and file-directory handlers do not gate on this byte, so their decoded data retains it in `.frame` for every value. Successful parsing does not establish measurement validity. The source dispatcher correlates by command without enforcing a counter echo; the owned session allows one active public operation/query and retains the received counter unchanged. It cannot prove freshness against replayed same-command data.

## Complete live prefix

All words below are little-endian. Every raw byte and unrecognized extension remains available.

| Body offset | Field | Interpretation |
| --- | --- | --- |
| 0..3 | `durationSecondsRaw`, `sdkDuration` | Full unsignedLE32 duration seconds plus SDK signedInt32 view; not UTC. |
| 4 | `deviceStatusRaw` | Documented0 not worn, 1 worn, 2 charging, 0x70 test, 0x80 abnormal. Unknown codes preserved. |
| 5 | `attitudeRaw`, `attitudeAlarm` | 0 supine, 1 right, 2 left, 3 prone, 4 sitting; SDK derives alarm exactly `attitude===3`. |
| 6 | `leadOffRaw`, `leadOff` | SDK boolean true only for exactly 1, not any nonzero byte. |
| 7 | `respiratoryRateRaw` | Unsigned byte, breaths/minute. No interpolation or assumed sampling rate. |
| 8 | `breathAlarmRaw` | Documented0 normal, 1 low, 2 high; others raw. |
| 9..10 | `temperatureRaw` | **SignedLE16**, Celsius/10, exact `temperatureCelsius` and separate source-f32 `sdkTemperatureCelsius`. |
| 11 | `temperatureFlagsRaw` | Bits 0..1 `tempAlarmRaw`; bit2 `temperatureBit2`/`sdkKickQuiltAlarm`; bits 3..7 `unknownTemperatureBitsRaw`. |
| 12..15 | `battery` | The complete four-byte battery structure below. |
| 16..19 | `startupRaw`, `sdkStartup` | Additional unsignedLE32/source-signed counter omitted by the README; meaning and unit not established, not a timestamp. |
| 20+ | `extensions` | Byte-exact unrecognized suffix. |

The SDK live constructor reads20 bytes although its dispatcher checks only 17. This adapter requires the complete20-byte prefix and preserves17..19-byte replies as opaque/error data instead of padding or reading past the body. `validity:'not-established'` remains explicit.

The source DTO calls temperature bit2 `kickQuiltAlarm`, while the README describes a temperature drop greater than 3°C within15 minutes. Both source observations are documented; raw bit2 is authoritative and no physical alarm meaning is resolved by inference. That flag is not the same field as the configuration's `kickQuiltOn` enable bit.

## Battery and configuration

Battery: byte 0 `stateRaw` (0 normal, 1 charging, 2 charged, 3 low-battery; otherwise `state:null`), byte 1 `percentRaw`, bytes 2..3 full unsignedLE16 `millivoltsRaw`. `volts` is exact JS/1000; `sdkVolts` is its float32 view. Percentage is not clamped, sentinels are not converted to healthy values, and suffix bytes remain available. Embedded live battery owns exactly bytes 12..15; the surrounding live suffix is not misclassified as battery extensions.

| Configuration offset | Field | Interpretation |
| --- | --- | --- |
| 0 | `lampSwitch` | Full original byte and four enable bits. |
| 1 | `beepSwitch` | Same bit layout, independent byte. |
| 2 | `remindSwitch` | Same bit layout, independent byte. |
| 3..4 | `tempLowRaw` | **UnsignedLE16**, threshold Celsius/10; exact and source-f32 views. |
| 5..6 | `tempHighRaw` | Same unsigned threshold encoding. |
| 7 / 8 | `rrLowRaw` / `rrHighRaw` | Unsigned breaths/minute thresholds. |
| 9 | `warningSensitiveRaw` | Documented1..3; unknown bytes retained. |
| 10 | `lampWorkTimeRaw` | 0 always on, 255 off, 1..254 minutes. Tagged `.lampWorkTime` uses null duration for on/off sentinels. |
| 11 | `dropTempCelsiusRaw` | Unscaled source byte, documented Celsius. |
| 12+ | `extensions` | Byte-exact suffix. |

All three switch bytes expose bit0 `kickQuiltOn`, bit1 `tempOn`, bit2 `rrOn`, bit3 `lieDownSleepOn`, and bits 4..7 `unknownBitsRaw`. Configuration thresholds are unsigned while live temperature is signed; these distinct source encodings are not unified by coercion. Advertised ranges do not suppress raw data. The SDK's configuration guard checks9 bytes while its constructor reads12; the adapter requires12.

## INFO text, identity and clocks

BS1 uses the same source `doae/dofa` INFO constructor as the reviewed ventilator profile. The one shared38-byte parser preserves hardware byte/Java signed-byte-to-char view; reversed four-byte software/bootloader versions; all eight untrimmed branch bytes; file version; reserved18..19 and 33..36; LE16 deviceType; both unsigned and SDK signed-byte-to-UInt protocol strings; seven civil calendar bytes at 24..30; and LE16 protocol maximum length 31..32.

Byte 37 declares the serial length. The SDK caps it at 18; the adapter separately reports capping and body truncation, retains available capped bytes, and does not pad a partial serial. Strict UTF8 text is nullable, the replacement view is labelled `replacementBasis:'web-textdecoder'`, BOMs remain, and only serial edges U+0000..U+0020 are trimmed. Malformed replacement grouping may differ from Android; raw bytes are authoritative. No branch-name matching is used to infer features.

Every native reading carries a **host receipt** UTC clock and its complete source/frame. INFO's calendar is **device-local civil time with unspecified zone**, with independent Gregorian validity and raw fields. Live duration and startup fields are source counters. None is silently converted to UTC or used as a measurement timestamp; there is no host-timezone subtraction, fabricated Hz or continuity claim.

## Ownership, budgets and gateway

Default/hard directory cap255 (`maxFiles`), checked before per-name allocation. Default payload maximum 8192 (hard 65535); unsolicited queue128 frames (hard 4096), retained-array/generated-UTF16 text budget1 MiB (hard 64 MiB). Every retained wire/payload/data/battery/text/suffix allocation is charged. Admission fails closed; no drop-oldest or unlimited collection. Reading releases its queue charge. Fragmented notifications use the shared bounded framer. Setup/request timeout defaults 5s (hard 300s); close defaults 2s (hard 30s). Close clears FIFO, resets partial buffering and reports partial bytes. The shared owner excludes contenders across isolated/aggregate device imports and quarantines links after an unacknowledged forced close. A host callback that never returns cannot be forcibly terminated in-process; the optional acquisition worker provides a process/thread boundary.

The common definition is directly usable in a `health-codec-node/server` host's `createDevices()` return: `{ bs1:{device:viatomBs1Device(mapping, options),setup:{}} }`. Create the selected/injected link inside that acquisition worker, rather than attempting to clone a Bluetooth device/link across threads. HTTP/socket framing, typed-array serialization, session ownership and host authorization are the existing gateway's responsibilities. No BS1-specific server, vendor runtime, Node module or backend download is pulled into the browser entry. The focused gateway fixture exercises authenticated loopback HTTP on an actual Node acquisition worker; it is not a hardware test.

## Stored directory and complete files

The source API returns **`FileContent{fileName,content:byte[]}`**. Its internal `doad/dobg` constructor only stores those two fields. It supplies no stored respiration/temperature/posture row decoder, timestamp, cadence, compression declaration or whole-file integrity algorithm. The adapter implements that complete native I/O contract and exposes `layout:'sdk139-uninterpreted-content'`, `clockBasis:'not-established'` and `integrity:'not-established'`. It does not reinterpret arbitrary file bytes as the 20-byte live packet or infer dates from filenames. Sensor-level stored decoding requires an independently established file specification/sample.

```ts
const native = bs1.api.connection();
const directory = await native.getFileList(); // One empty0xF1 request.
const selected = directory.data.files[0];
const result = await native.readFileContent(selected, {
  maxBytes: 4 * 1024 * 1024,
});
saveOriginalBytes(result.data.fileName, result.data.content);
// result.download retains source, declared size, chunks, original START/END frames.
// result.data.content and result.download.bytes share one authoritative file buffer.
```

| Native/codec handle | Exact behavior |
| --- | --- |
| `getFileList()` | `ViatomBs1Reading<ViatomBs1FileList>`; complete directory/header/host receipt/source/suffix, not an automatic file download. |
| `decodeViatomBs1FileList(bytes,maxFiles=255)` | Standalone bounded directory parser, snapshotted bytes, full unsigned-count entries and SDK signed-count/text views. |
| `readFile(nameOrEntry,options)` | Complete bounded `ViatomBs1FileDownload`; absolute byte offsets, raw start/end, `complete:true` only after successful END. |
| `readFileContent(nameOrEntry,options)` | Same single download plus complete source `ViatomBs1FileContent` DTO; no second full-file copy. |
| `decodeViatomBs1FileContent(fileName,bytes,maxBytes=4194304)` | Snapshotted opaque FileContent, 1..maxBytes; no interpreted sensor data. |
| `metadata().fileReadClosed` | null before transfer, true only after native END acknowledgment, independent of overall file success or transport closure. |

The directory body is byte 0 count followed by **count×16 raw name bytes**, plus any unknown suffix. The source treats count as a signed Java byte:128..255 becomes negative and its loop silently skips all entries. This adapter separately exposes `countRaw`, `sdkCountSigned`, `sdkWouldSkipEntries`, all unsigned-count `files`, and the exact source-loop `sdkFileNames` projection. All declared rows must fit before allocation; an incomplete directory remains opaque/error data, even when the SDK would skip a negative-count loop. Count 0 is a valid empty directory. Duplicate/empty names and source order remain visible; repeated queries return separate snapshots rather than accumulating stale names in the SDK's long-lived list.

Each entry retains all 16 `raw` bytes, original `index`, `size:null`, source `sdkName` and a separate `utf8` view. Source names use Java **signed byte→char** followed by U+0000..U+0020 edge trim, not UTF8/Latin1/NUL termination. Bytes 80..FF therefore map to FF80..FFFF characters. The nullable strict UTF8/replacement view is explicitly Web-decoded, with raw bytes authoritative. No Bluetooth-name prefix, file extension, size or timestamp is added.

Pass the directory entry directly to `readFile(entry)` for exact byte selection, including nonUTF8 names or noncanonical padding. The entry's name bytes are snapshotted before awaiting I/O; display fields cannot replace them. String names use strict round-trippable UTF8, maximum 16 **bytes**, rejecting overflow/unpaired surrogates rather than the SDK's silent truncation. Strings reject control/path characters. Raw entries are opaque **wire selectors**; their display labels are not filesystem paths or authenticated identity. The adapter never writes files to disk.

| Command | Request body | Success body |
| --- | --- | --- |
| F1 directory | empty | count byte +16-byte names; source does not gate packageType. |
| F2 START | 16 filename bytes, zero-padded for strings, plus zeroLE32 initial offset | At least 4 bytes: unsignedLE32 declared length; separate signed SDK view and original suffix. |
| F3 DATA | Absolute LE32 byte offset from start of file | Complete data chunk; packageType1 required. |
| F4 END | empty | packageType1 required; complete original response body retained. |

Only F1 and the three fixed read commands are exposed. The source SDK's userId is for its local cache/storage workflow, not a wire authentication field; this adapter leaves ownership to `source.targetUserId` and the host. It starts every download at zero, uses one file allocation, copies chunks before awaited `onChunk` callbacks, and does not preload, resume, cache, delete or automatically poll files. Limits: default 4 MiB/hard 64 MiB `maxBytes`, default 8192/hard 65536 `maxChunks`, default 120s/hard 3600s total timeout, plus the selected session's per-request deadline and caller abort signal. Zero sizes, oversize allocation requests, empty/overshoot chunks and exhausted chunk budgets fail before publishing complete data. Packet CRC does not imply a whole-file checksum or freshness guarantee.

Failures attempt END while the owned session is still usable; aborted/closed/unacknowledged exchanges never claim a successful END. Native `ViatomBs1QueryError.response` retains full status/body. Failed END may receive a final bounded cleanup attempt; no successful download is returned until END succeeds. Interleaved live/directory reports use the same bounded unsolicited FIFO and cannot steal a file response or run a competing query. After a failed operation, the canonical session closes. A close timeout may make a final disposal attempt and quarantines the link rather than claiming cleanup.

## Finite common file handle

```ts
import { viatomBs1FileDevice } from 'health-codec/local/viatom/bbsm-bs1';

// Close any earlier connection owning this selected link before starting a new one.
const stored = createHealthApi({
  recording: viatomBs1FileDevice(
    { events: true, profile: true },
    {
      native: { ...connectionOptions, fileName: selectedDirectoryEntry },
    },
  ),
}).device('recording');
await stored.start({}); // One download, acknowledged END and clean close before readiness.
const result = await stored.getEvents(); // One finite uninterpreted-file event.
if (result.status === 'ok') saveFileContent(result.raw.data);
const acquisition = stored.api.connection().acquisition; // Full native receipts, or null for saved bytes.
await stored.disconnect();
```

For saved bytes use `{bytes,fileName,source,maxBytes?}` instead of `{native:...}`; bytes/source are snapshotted at definition time. Native options can include `download:{maxChunks,timeoutMs,onChunk}`; the common workflow owns its cancellation signal and root `maxBytes`. Mixed modes/unknown options are rejected. Native readiness requires both successful END and acknowledged, unforced link close; otherwise data is withheld. Getters and the one-element finite event stream reuse the same file buffer and do not redownload during that active common session. A fresh setup is a new acquisition.

Only `getEvents()` and `getProfile()` are selected for stored files. Events have `done:true`, no invented measurement clock, and complete FileContent in raw data. Profile reports filename, length and the explicit layout/clock/integrity limits. `.api.connection()` also exposes the source file and optional original download/metadata/close acquisition receipts. No `getRespiration()`, `getTemperature()`, `getSleep()` or PPG samples are manufactured from unknown content. The same definition plugs directly into the existing acquisition-worker HTTP/socket gateway without a separate BS1 backend.

## Encrypted-session audit and explicit gate

`viatomBs1Access` is the canonical deeply frozen access descriptor. It is returned at native/common profile `metadata().security`, and retained in native stored-file acquisition metadata. It declares `payloadMode:'explicit-plaintext'`, `plaintextAssurance:'caller-selected-not-cryptographically-verified'`, `nativeHandshake:false`, `automaticEncryptionDetection:false` and `encryptedSession:{status:'requires-session-contract',implemented:false}`. This API does not establish plaintext merely because a packet parses, and does not authenticate the physical device or patient through a selected link/host user ID.

The pinned public SDK handler has a **conditional encrypted branch**, including per-command encrypted replies and commandFF. Its FF success path gates packageType1, calls its crypto helper, checks at least 4 decrypted bytes, then passes that body to `doad/ifgd`. That public DTO reads type byte 0, length byte 1, reserved bytes 2..3 and a key slice at 4..4+length. A minimum 4-byte check alone does not validate the declared key extent, type, reserved fields, key size or authenticity. The SDK then installs that returned key and sets an encrypted flag. This is evidence of a different session workflow, not permission to treat FF as an ordinary data packet or assume the OxyII session contract.

The source branch is insufficient to define a caller-controlled bootstrap for a particular BS1 firmware. No bootstrap keys/tokens/private resources were inspected or copied, no SDK code was executed, and no cryptographic provider is loaded by the plaintext entry. Algorithm/mode/padding, bootstrap identity/authorization, returned-key validation and exact encrypted error/empty-body rules require an explicit specification and independent authorized known-answer vectors. The API does not infer an additional manufacturer-approval requirement; this is an implementation/specification gate.

The six tracked prerequisites are:

1. Exact BS1 model, branch and firmware contract.
2. Caller-controlled bootstrap key, token and identity policy.
3. FF status, decrypted type/length/reserved fields and returned-key validation.
4. Per-command encrypted/error/empty-reply rules.
5. Bounded provider ownership, key erasure and acknowledged cleanup.
6. Independent authorized known-answer vectors.

Native encrypted sessions remain unimplemented until those prerequisites are resolved. See `viatom-coverage.json#sourcePins.bs1AccessAudit` for 8 public class pins and `docs/health-codec-integration-backlog.json#priority_plan.access_followups` for the follow-up. A plaintext-only device/firmware claim must still be established by its caller; no general fresh-device plaintext compatibility is asserted.

All unknown connection options are rejected **before I/O**, including undefined, hidden and symbol properties. The native/common/file wrappers share one accepted-key set. Stored wrappers validate their original native/root/download properties before copying them, so unsupported security options cannot silently disappear or have their getters evaluated. Direct native file calls use the canonical shared transfer option boundary as well. No `authentication`, `createCipher`, key/token, cipher, poll setting or arbitrary command setter is accepted by this profile.

Every incoming **commandFF** native reply fails with `access-required` before event/query/file publication, clears the unsolicited FIFO, erases the session's owned protected frame copies and closes the owner. An active file transfer does not report a complete file or confirmed END after that fault. Coalesced/fragmented FF is covered. Command 1 remains a configuration ACK/opaque source record and command 2 remains live data; they are not borrowed OxyII key commands. A header/data byteFF alone is not a security command. Common/HTTP errors retain the sanitized error code without source key-bearing bodies. The standalone low-level framer intentionally returns raw validated frames; the data decoder rejects FF without modifying caller-owned input. No provider/bootstrap or automatic cipher fallback runs.

The BS1 source data surface is reconciled:five explicit read-only queries, complete live/config/battery/INFO/directory formats, F2/F3/F4 files and the SDK's uninterpreted FileContent; native/common/finite/worker contracts remain typed and bounded. Clock/config/reset/alarm/control writes are outside this selected read-only baseline. Native encryption, unknown stored sensor schema, other firmware/radios and physical acceptance remain explicit limits rather than implicit implementation claims.

## Source and validation

Static public API/protocol inspection: [manufacturer README and SDK1.3.9](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c), commit `c6b54051b44bf4cbc106d03477f252e7964a0b5c`. SDK185→registry1187→`doab/doaj`; GATT manager `doab/dofm`; live constructor `doad/dobh`; query builder `doad/dobf`/`doad/ifgj`; configuration `doae/doac` and its nested flag/threshold structures; battery `doae/doeh`; INFO `doae/dofa`; numeric/CRC helpers and public DTOs. Exact archive, classes.jar and selected class hashes are in `viatom-coverage.json#sourcePins.bs1ReadonlyLive`. Stored references additionally pin12 public handler/DTO/helper/registry classes at `sourcePins.bs1StoredRecords`, including `doae/doei`, `doad/dobg`, `doad/ifgj` and public `FileContent`.

The SDK was never executed, installed, linked or redistributed. Only public protocol/DTO/handler structure was inspected; no private resource/key material was extracted. Reproduce the archive/class checks with the caller-supplied pinned source files using `scripts/audit-viatom-inventory.py` as documented in [the inventory](VIATOM-MODEL-INVENTORY.md).

Validation covers all 65536 live signed-temperature/config-threshold/battery words, all 256 flags/categories/header values/counters, every known short prefix and fragmentation boundary, raw/extension/text/calendar preservation, passive setup, native/common I/O, exact retained-byte admission, busy/deadline/abort/close, shared ownership/quarantine and actual worker HTTP. Public declarations and the strict consumer verify concrete method/output hints and absence of unsupported setters/sensor/file handles. Synthetic peers establish protocol contracts only; no real BS1/current firmware, encrypted native session, mobile permission/MTU or medical alarm acceptance is claimed.

[Main Viatom guide](VIATOM.md) · [Original model ledger](VIATOM-MODEL-INVENTORY.md) · [Supported routes](VIATOM-SUPPORT.md)

Stored increment validation:20 new stored checks plus 85 focused live/shared-transfer regressions and 3 actual acquisition-worker HTTP checks (108 total), strict typed consumers, independent public class/archive audit and package boundaries. Covers all 256 directory counts/name-byte/header values, signed-count divergence, every incomplete directory, lossless names, limits/cancellation/cleanup, single-buffer native/saved finite files and raw typed wire receipts. Final access/inventory reconciliation is complete for the selected baseline; native encryption remains gated.

Final access/closure validation:9 new BS1 access checks plus 112 focused live/stored/shared-transfer/access regressions and 3 acquisition-worker HTTP checks (124 total), strict public consumer hints, original127-label/38-additional registry/export/source/guide reconciliation and archive boundaries. All 126 original human labels now have explicit selected bindings; Vetcorder remains separately scoped. No physical/current-firmware acceptance or native encrypted implementation is claimed.

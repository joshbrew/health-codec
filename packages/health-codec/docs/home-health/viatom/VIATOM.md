# Wellue / Viatom oximetry

[Original127-label inventory](VIATOM-MODEL-INVENTORY.md) is reconciled:126 selected human bindings,1 separate veterinary label,38 additional SDK selections. All15 selected Wellue groups complete. BS1 [live/stored/access](VIATOM-BBSM-BS1.md) is explicit plaintext only;native BS1/ventilator encryption and unknown stored sensor schemas remain gated/unspecified. Active queue advances to priority3 ResMed;physical acceptance priority1,last.
[Ventilator data](VIATOM-VENTILATOR.md) has a reconciled selected plaintext telemetry/metadata/stored-data baseline (5/5 resolved);native encryption remains a separate gated follow-up;[LPM311](VIATOM-LPM311.md) provides native lipid panels and getLipids;[LEM1](VIATOM-LEM.md) provides readonly status/battery and observed settings;[VTM 20F](VIATOM-VTM20F.md) adds passive oxygen/pulse/PI/PPG with full native records and bounded batches;[VCOMIN](VIATOM-VCOMIN.md) adds native HR with full source tuples;[FHR-666(BLE)](VIATOM-FHR666.md) provides native status/unedited audio,and [MD1000AF4](VIATOM-MD1000.md) has its own duplex transport over the shared AD5 engine. See the [support audit](VIATOM-SUPPORT.md) for the current ordered queue.

Current additional home-vitals routes include [VTM AD5](VIATOM-AD5.md) and [PoctorM3102](VIATOM-POCTOR.md),each in its own protocol folder/isolated entry with full native I/O and explicit source limits. Current ordered progress is reported in the support audit linked above.

`health-codec/local/viatom` implements independent Oxy/OxyII live reads,transfers and finalized readers with selected Bluetooth/host links and [O2Ring-S USB HID](VIATOM-HID.md). BLE and USB have distinct opt-in preparation profiles and typed transport receipts. Explicit [key-reply/cipher sessions](VIATOM-CIPHER.md) use caller-pinned firmware and an injected provider. [ER1/ER2 ECG](ecg/VIATOM-ECG.md) and [ER3/Lepod monitors](monitors/VIATOM-MONITOR.md) use the canonical ECG factories with family-specific readonly live/opaque-download profiles on the shared envelope/transport. Other ECG/file profiles and physical/platform acceptance remain;the selected Wellue/Viatom priority2 scope is reconciled and its remaining access/firmware limits are tracked separately.

No runtime dependencies,SDKs,background polls or implicit downloads. Choose one granted Bluetooth device,USB HID selection or explicit host provider. See [VIATOM-HID.md](VIATOM-HID.md) for report/descriptor/identity limits,USB-specific setup,raw tracing and Node/worker use.

[Explicit classic ring/overnight model selections](oximetry/VIATOM-OXY-MODELS.md) add required stable native INFO pins and literal model/SDK-ID hints over this same engine. Classic generic clients may also supply optional `expectedInfo` pins;dynamic battery/time/file-list fields are not identity pins.

## Compact live use

```js
import { createHealthApi } from 'health-codec/api';
import { viatomDevice, viatomGatt } from 'health-codec/local/viatom';

// Run the chooser from a browser user gesture. Match the actual device's name.
const family = 'oxy2';
const device = await navigator.bluetooth.requestDevice({
  filters: [{ namePrefix: 'O2' }],
  optionalServices: [viatomGatt[family].service],
});
const ring = createHealthApi({
  ring: viatomDevice(
    { oxygenSaturation: true, heartRate: true, ppg: true, profile: true },
    {
      family,
      device,
      expectedDeviceId: device.id,
      // expectedSerial: 'your independently known native serial',
      source: {
        targetUserId: 'user-123',
        deviceId: device.id,
        connectionId: 'ring-1',
        transport: 'web-bluetooth',
      },
    },
  ),
}).device('ring');

await ring.start({});

try {
  const oxygen = await ring.getOxygenSaturation();
  if (oxygen.status === 'ok') {
    console.log(oxygen.data.oxygenSaturation); // {values:Uint8Array,invalid:Uint8Array,unit:'%',clockBasis}
    console.log(oxygen.raw); // complete native replies,fields and host receipt clocks
  }
  const config = await ring.api.connection().getConfig(); // OxyII only,read-only
} finally {
  await ring.disconnect();
}
```

The chooser is illustrative, not model discovery. Some devices advertise no service UUID; a service-only filter can hide them. Name prefixes vary by firmware/model. Grant a device deliberately, confirm the family against its specification, and optionally pin INFO serial. An O2Ring-S can expose both GATT services without responding to classic Oxy commands. No automatic probing, name-first selection or fallback is performed. `source.deviceId` is set to `expectedDeviceId`; user/connection routing comes from the host.

For classic Oxy, pass `family:'oxy', waveform:true` when selecting `ppg`. Literal family types expose only that family's native tools. Construction of `viatomDevice` is inert; `start({})` claims the link and reads identity. Direct `createViatom(options)` starts immediately; await `.ready` and close in `finally`.

Classic `ppg:'raw-optical'` explicitly selects command1C paired raw IR/red32-bit words plus motion instead. Native `.api.connection().getRawPpg()` exposes the same typed demand response,including short acknowledgements,full raw frame and receipt/delivered-row clocks. See the [raw optical contract](oximetry/VIATOM-OXY-MODELS.md#raw-optical-ppg-demand-path). This selection does not require `waveform:true`,does not enable automatic feeds. OxyII now has its own [typed05/0701 raw optical contract](oximetry/VIATOM-OXY2-MODELS.md);finite recording handles do not expose raw optical acquisition.

## Common and native handles

| Selected metric    | Common handle           | Exact data                                                                             |
| ------------------ | ----------------------- | -------------------------------------------------------------------------------------- |
| `oxygenSaturation` | `getOxygenSaturation()` | `%`, `Uint8Array` source values and independent invalid mask                           |
| `heartRate`        | `getHeartRate()`        | `bpm`, `Uint16Array` source values and independent invalid mask                        |
| `ppg`              | `getPpg()`              | Original waveform chunks for `true`,or explicit classic raw optical data/acknowledgement for `'raw-optical'`;live only |
| `activity`         | `getActivity()`         | Native live or recording reading with motion,steps,status and raw fields where present |
| `events`           | `getEvents()`           | Canonical event batch plus native live sensor-state/recording reminder-flag codes      |
| `profile`          | `getProfile()`          | Cached native INFO for live handles or exact recording header/trailer/summary          |

Choose only the metrics the application wants to expose. Unsupported selections fail before transport setup; recording handles reject PPG at both type and runtime boundaries. Getters and `stream(metric)` consume **one shared exclusive cursor**; they do not independently sample/cache the same measurement. A second concurrent read reports busy. To obtain several common fields from the same observation, acquire one native `.api.connection().read()` batch and use its typed fields, or keep the full returned `raw`. Calling several getters acquires several observations. Cached `getProfile()` does not advance acquisition.

Native `.api.connection()` methods are `ready`, `closed`, `metadata()`, `read()`, `getInfo()`, `getBattery()`, `listFiles()`, `readFile(name,options)`, `stats()` and `close()`. Both families expose `getRawPpg()` with distinct typed protocols:classic1C/00 and OxyII05/0701. OxyII additionally exposes `getConfig()`,which is absent on classic handles. `getInfo()` rereads and rechecks configured serial/stable INFO pins. `getBattery()` returns OxyII's `{state,percent,millivolts,raw}` or classic Oxy's parameter snapshot. Native methods obey the same serialization/deadlines and remain inside their owned session. There is one native-tools property, `.api`.

`ViatomError.code` is a bounded classification: `input`, `format`, `unsupported`, `capacity`, `busy`, `closed`, `aborted`, `deadline`, `transport`, `ownership`, `device`, or `access-required`; device failures retain numeric `nativeStatus` without copying payloads into exception text. Native F2 error status means access required here; it is not permission to guess authentication or decrypt bytes as plaintext.

## Live protocol boundaries

All integers below are little endian. Response parsing is original JS based on the pinned sources below; it is not the vendor SDK.

| Family | Requests / replies                                                                                        | Read commands implemented                            |
| ------ | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `oxy`  | AA command/complement,u16 packet,length,payload,CRC8 /55 status/complement,u16 packet,length,payload,CRC8 | 14 INFO,17 parameters,1B waveform and1C raw optical(both payload00) |
| `oxy2` | A5 command/complement,status,u8 sequence,length,payload,CRC8;reply echoes command/sequence                | E1 INFO,00 configuration,E4 battery,04 live          |

CRC8 polynomial07,init0,no reflection/xorout covers the complete frame except its trailing CRC;`123456789` produces F4. Classic Oxy non-file commands use packet0 because their responses lack an echoed command; only one exchange is outstanding. OxyII sequences wrap modulo256 and responses must match both command and sequence. Native success is0 for Oxy and1 for OxyII. The fixed-capacity incremental parser fails closed on bad prefix/complement/CRC/size instead of guessing resynchronization.

GATT UUIDs are exported in `viatomGatt`:

| Family | Service                              | Write                                | Notify                               |
| ------ | ------------------------------------ | ------------------------------------ | ------------------------------------ |
| Oxy    | 14839ac4-7d7e-415c-9a42-167340cf2339 | 8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3 | 0734594a-a8e7-4b1a-a6b1-cd5243059a57 |
| OxyII  | e8fb0001-a14b-98f9-831b-4e2941d01248 | e8fb0002-a14b-98f9-831b-4e2941d01248 | e8fb0003-a14b-98f9-831b-4e2941d01248 |

Native live layouts retained:

| Reply   | Expected fields / offsets                                                                                                                                                               |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Oxy17   | minimum12 bytes:SpO2@0,pulse u16@1,steps u32@3,battery%/state@7/8,motion@9,PI@10,flags/lead-bit@11                                                                                      |
| Oxy1B   | minimum12:SpO2@0,pulse u16@1,battery%/state@3/4,PI@5,runStatus@6,wave count u16@10,exactly count bytes@12                                                                               |
| OxyII04 | minimum20:reported duration u32@0,runStatus@4,sensor@5,SpO2@6,PI@7,pulse u16@8,flags@10,motion@11,battery state/%@12/13;optional wave offset u32@20,count u16@24,exactly count bytes@26 |

SpO2 invalid sentinels are0/127/255;pulse invalid sentinels are0/255/511/65535. The original values stay in their arrays; the channels' validity is independent. No valid-range clipping is applied. `piRaw` and `piScale:10` retain the native perfusion-index encoding without conflating it with waveform counts. Unknown tail/reserved bytes remain in `raw`.

PPG `values` are raw unsigned native counts. Values156/246 stay unchanged and set a corresponding1 in `marker`;regular samples have marker0. `sampleRateHz:null` states that this profile does not establish a reliable waveform rate. OxyII `sourceOffset` stays an exact u32 native word; no unwrap, UTC conversion or continuity promise is made. No interpolation/smoothing/filtering is applied.

Classic Oxy with waveform performs **two distinct polls** (17 then1B). Both replies and their different measurement snapshots stay in `readings`/`frames`;common SpO2/pulse arrays include both. No silent deduplication or merging occurs. Frame `receivedTimeMs` is GATT callback-completion or final HID report receipt time. The batch's UTC clock is the final reply's receipt time, **not a sensor acquisition timestamp**. Native reported durations are separate and are not used to manufacture UTC.

INFO typing follows the SDK-oriented field layout. Classic Oxy JSON exposes expected string-or-number keys and retains all additions in `.json` plus complete UTF8 bytes. It rejects malformed JSON/control framing rather than deleting internal characters. OxyII retains hardware/firmware/bootloader words,branch bytes,fileVersion,projectId,deviceType,protocol bytes,local calendar,maxPacketLength,serial bytes and raw payload. Some empirical references name these offsets differently;the original bytes remain authoritative. Serial is bounded printable ASCII,not lossy replacement text. OxyII configuration retains switches,thresholds,motor,buzzer,display,brightness,storageInterval,raw UTC-offset byte and all remaining bytes. No settings are written.

## Native recording downloads

On an active classic Oxy handle, the complete workflow is:

```js
const native = ring.api.connection();
const list = await native.listFiles();
if (list.files.length) {
  const file = await native.readFile(list.files[0].name, {
    signal: controller.signal,
    onChunk: (chunk) => persistOrForward(chunk.raw, chunk.offset),
  });
  // file.bytes is the complete original file,not a transformed measurement table.
  const reader = openViatomRecording(file.bytes, { family: file.family });
}
```

`openViatomRecording` is imported from the same public entry. The optional chunk callback is awaited before another request is sent. It can retain the complete unedited response envelope/payload,offset,total,block,index completion and pinned source identity. The full output buffer is copied before invoking it,so callback mutation cannot corrupt the returned file. No chunk history is retained internally;there is one bounded full-file allocation plus transient responses. `done` on a chunk marks final byte coverage;only the returned `complete:true` confirms the final END acknowledgement.

| Native operation       | Classic Oxy                                              | OxyII                                                |
| ---------------------- | -------------------------------------------------------- | ---------------------------------------------------- |
| `listFiles()`          | 14 INFO,serial recheck,strict string `FileList` parsing  | F1 count followed by exactly count16-byte name slots |
| `readFile(name)` start | 03,exact ASCII name plus NUL                             | F2,16-byte padded name plus u32 file type0           |
| Content                | 04 with increasing u16 block number starting0,no payload | F3 with current u32 byte offset                      |
| Completion             | 05,empty request,ack required                            | F4,empty request,ack required                        |

Both lists return `{source,family,files,raw}`. Entries retain native name,order,index and `size:null`;OxyII also retains each original16-byte slot. Duplicate names remain separate. Classic lists accept unquoted comma-separated names,optionally enclosed in brackets;empty string/`[]` means no files. A missing/non-string `FileList` is unsupported rather than an invented empty list. OxyII rejects short/extra slots,empty names,embedded NUL/nonzero trailing padding and malformed ASCII. Names are never interpreted as dates or reformatted.

The selected filename profile allows ASCII letters,digits,underscore,hyphen and period;names`.`/`..` and all path separators/control characters are rejected. Classic names are limited to64 bytes;OxyII to16. No lossy encoding,truncation,extension insertion or local filesystem write occurs. Only oximetry file type0 is requested;the SDK's PPG/reserved file-type constants do not establish stored PPG support.

START must return at least four bytes containing a nonzero u32 file size;extra native metadata stays in `start`. Every chunk must be nonempty and fit entirely within that advertised size. Oversized final replies are rejected rather than silently truncated. Classic block numbers must echo exactly and never wrap. No speculative retries,offset skipping or duplicate-block suppression occurs. A completed result contains `{source,family,name,bytes,declaredBytes,chunks,start,end,complete:true}`. It does not implicitly parse the recording,calculate scores or save a file.

Default download limits are4MiB,8192 chunks and120 seconds for the complete transfer after setup,including callbacks and END. Explicit maxima are64MiB,65536 chunks and3600 seconds. Per-command deadlines still apply. A consumer callback is also bounded by the session's per-operation deadline. Cancellation works while initial setup is pending as well as during transfer. Other reads share the exclusive owner and report busy during a download.

Malformed size/chunk data or callback failure triggers END while the link remains usable,then session cleanup. A protocol fault,timeout,abort or failed END can leave remote file state uncertain;the connection is closed and success bytes are withheld. `close().fileReadClosed` is `null` when no open/reset was attempted,`true` after acknowledged closure,or`false` when remote closure was not acknowledged. BLE disconnection alone is not treated as evidence that the remote file handle closed. `nativeAcquisitionStopped` remains false.

### OxyII preparation boundary

OxyII file operations require an explicit setup contract. With no `fileAccess`,ordinary setup remains read-only;list/download calls fail with `access-required` before writing file commands and leave the live connection usable.

The native setup mode runs once during normal `start({})` / `.ready`:

```js
const ring = createHealthApi({
  ring: viatomDevice(
    { heartRate: true, oxygenSaturation: true, profile: true },
    {
      family: 'oxy2',
      source,
      expectedDeviceId,
      expectedSerial,
      openLink: openOwnedTransport,
      fileAccess: {
        mode: 't8520-no-reply',
        expectedBranch: '2D010002',
        transport: {
          deviceId: expectedDeviceId,
          attMtu: 517,
          notificationMode: 'notification',
        },
        autoRtSwitch: 0,
        clearFileReadState: true,
      },
    },
  ),
}).device('ring');
await ring.start({});

try {
  const receipt = ring.api.connection().metadata().preparation;
  const list = await ring.api.connection().listFiles();
} finally {
  await ring.disconnect();
}
```

The imports are `createHealthApi` from `health-codec/api` and `viatomDevice` from `health-codec/local/viatom`. Supply a granted `device` instead of `openLink` if its transport conditions are already established. This mode is an explicit request for the following native operations:

1. Read INFO and check selected id,optional serial and the **exact** expected branch. Only `2D010001` and `2D010002` are accepted by this profile. A branch pin is not automatic model detection or physical acceptance.
2. Send FF with a16-byte XOR token using the pinned SDK's bit shifts0/1/2/3,not desktop-style byte extraction0/8/16/24. Default prefix is exactly`0000`;an explicit prefix must be four printable ASCII characters. `unixSeconds` optionally fixes token time;the default is current Unix seconds. No device clock is written.
3. Observe a bounded no-reply window,default1000ms,configurable100..5000ms. Any FF reply is `access-required`,including a possible encryption-key reply. Other complete frames or a partial frame also fail closed. Late FF replies remain fatal later in the session. No partial bytes are discarded and a timeout is never treated as permission to assume plaintext.
4. Send native AUTO_RT_SWITCH10 with byte00 and require an empty acknowledgement;then read/validate the configuration. `autoRtSwitch:0` makes this state-changing native command explicit. Its prior value is unknown and is not restored. The public receipt says `zero-acknowledged`,not that a sensor measurement stopped.
5. Only with `clearFileReadState:true`,send F4 and require an empty acknowledgement to clear the reported stale-handle condition before listing. This is an explicit reset of remote read state and can affect a pre-existing file handle. Default is false.

`transport` is a **host-confirmed receipt**,not a request to negotiate MTU. It must identify the exact selected device,use notification mode,and declare a negotiated ATT MTU247..517 for this conservative profile. Establish that condition before discovery/handshake in the host provider. Browser Web Bluetooth does not generally expose a negotiated-MTU getter;do not substitute a desired MTU for an observed one. A compatible native adapter can report its negotiated value. Firmware with lower-MTU behavior or a different setup sequence needs a separate declared route.

`transport` may instead be an async readback callback,called once after selected-link/INFO identity checks and before any auth command:

```js
transport: async ({ deviceId, signal }) => ({
  deviceId,
  attMtu: await nativeBluetooth.getMtu(deviceId),
  notificationMode: 'notification',
});
```

This lets an explicitly installed native adapter supply its actual connected value during the normal setup workflow. The callback receives the owned cancellation signal,has the session deadline,and must observe cancellation for its own native work. Its returned receipt is checked identically to a static receipt;no function is exposed in metadata. The callback reads an already established condition;it cannot retroactively perform a before-discovery MTU negotiation.

The quiet window is added to the session's write deadline for the FF stage. There are no idle polling loops or background token refreshes. The16-byte token is generated once per setup using a fixed public protocol salt;no MD5 library,account key or crypto backend is loaded. Owned token/frame buffers are cleared after transmission;no token,key or raw FF response is retained in metadata or exceptions. `encodeViatomOxy2Auth(unixSeconds,prefix,encoding)` is available for independent host/protocol tests and returns fresh bytes;encoding defaults to `sdk-bit-shifts`,with `desktop-u32le` selected explicitly for the USB profile.

`metadata().mode` is `file-sync-plaintext` when file setup is selected,and `read-only-plaintext` for ordinary live setup. Native preparation adds an independent snapshot in `metadata().preparation`:profile,branch,host transport receipt,`auth:'no-reply-observed'`,quiet duration,`autoRtSwitch:'zero-acknowledged'`,typed configuration and its full raw response,optional F4 raw receipt,and host completion time. The auth field describes the observed protocol condition,not a cloud login or a cryptographic proof of device identity.

`close().autoRtSwitch` records `not-written`,`possibly-zero` or `zero-acknowledged`. It preserves uncertainty if10/00 was sent without acknowledgement. `nativeAcquisitionStopped` stays false,and no unverified restoration command is issued. Configuration/reset failures withhold readiness and close the owned session. Cancellation during setup clears the quiet timer and fences later stages. Common factory construction is inert and snapshots nested branch/transport configuration before setup.

For other already-prepared plaintext host providers,the alternate transport contract remains:

```js
const connection = createViatom({
  family: 'oxy2',
  source,
  expectedDeviceId,
  expectedSerial,
  openLink: openOwnedPreparedPlaintextLink,
  fileAccess: { mode: 'host-prepared-plaintext', maxChunkBytes: 512 },
});
await connection.ready;
```

`createViatom` is imported from `health-codec/local/viatom`. The provider must own the selected connection and establish the exact firmware's handshake,plaintext mode and transport/MTU conditions before returning a ready link. The flag is a host assertion,not an authentication implementation or an MTU negotiation. `maxChunkBytes` is a payload cap1..512;it does not describe an ATT packet size. Native ownership and serial checks still apply. Do not pass a link owned by another app or keep a second writer active.

This host-prepared mode does not send FF/10/config/F4 automatically. It remains appropriate when the host implements a separately specified plaintext workflow. Neither mode negotiates AES or accepts encryption-key replies by silently falling back. Encrypted sessions,other branch profiles and actual transport negotiation remain explicit follow-up work.

For common getters after a download,use the existing `viatomRecordingDevice` provider;there is no parallel downloaded-recording API:

```js
const imported = viatomRecordingDevice(
  { oxygenSaturation: true, heartRate: true },
  {
    family,
    source,
    open: async (signal) => {
      const c = createViatom({ ...pinnedDeviceOptions, signal });
      try {
        await c.ready;
        return (await c.readFile(selectedNativeName, { signal })).bytes;
      } finally {
        await c.close();
      }
    },
  },
);
```

Keep the provider and selected name pinned on the server when exposing this pipeline remotely. The browser-worker and authenticated acquisition-worker HTTP proofs exercise both families through native transfer,END acknowledgement,record parsing and common getters using synthetic prepared-session fixtures.

## Finalized recording imports

```js
import { createHealthApi } from 'health-codec/api';
import { viatomRecordingDevice } from 'health-codec/local/viatom';

const recording = createHealthApi({
  recording: viatomRecordingDevice(
    {
      oxygenSaturation: true,
      heartRate: true,
      events: true,
      profile: true,
    },
    {
      family: 'oxy2',
      batchSamples: 256,
      source: {
        targetUserId: 'user-123',
        connectionId: 'import-1',
        transport: 'file',
      },
      open: async (signal) =>
        new Uint8Array(await selectedFile.arrayBuffer()),
    },
  ),
}).device('recording');
await recording.start({});

try {
  for await (const r of recording.stream('oxygenSaturation')) {
    if (r.status === 'ok')
      console.log(r.data.oxygenSaturation, r.raw.block, r.raw.metadata);
  } // exact EOF;no fabricated empty sample or background read
} finally {
  await recording.disconnect();
}
```

`open` supplies complete **already downloaded,finalized,decrypted** native file bytes. It is not a device download method. The supplied `signal` allows a host provider to cancel its own I/O. `openViatomRecording(bytes,{family})` provides direct `metadata()`, `readBlock(start,count)` and `bytes()` tools without a common handle. All outputs are copies;mutating them cannot alter subsequent reads. `recording.api.connection().bytes()` returns the original file copy.

| File profile             | Accepted structure                                                                                                            | Preserved timing and integrity                                                                                                                                        |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Oxy v3/v5                | 40-byte header,mode0;whole5-byte records:SpO2 u8,pulse u16,motion u8,flags u8                                                 | Validated local Gregorian fields;duration/count retained as a rational nominal interval;declared byte count retained even if different from actual;no source checksum |
| OxyII finalized v1/type3 | 10-byte header with reserved2..7 zero;2-byte SpO2/pulse or3-byte SpO2/pulse/flags records;48-byte trailer with magic DA5A1248 | Native trailer word8 preserved as ambiguous wall-clock word;interval byte,count,width checked;sum32(header+body) required by default                                  |

OxyII channelType0 requires2-byte records;channelType1 requires3. Trailer declared count must equal the actual whole-record count;interval must be nonzero. `{checksum:'preserve'}` permits an explicit mismatch while labeling `integrity:'sum32-mismatch'`;default is rejection. Unknown dialects and incomplete/unfinalized files fail explicitly. Header word8 is `headerTag`;references conflict over its interpretation,so it is not automatically a model id or interval.

Sample indices are exact native record indices. Duplicate pairs remain present. No nearest1/2/4-second rounding,missing-time default,timezone conversion,UTC inference or score/ODI recomputation is performed. Oxy local calendars must be valid1970..9999;an invalid calendar is a format error. OxyII time words remain source-profile-specific even when they resemble Unix time. Full raw headers/trailers and original summary values are returned with every recording batch;they are not interchangeable with independently derived sleep stages or clinical results.

Blocks expose SpO2 `Uint8Array`,pulse `Uint16Array`,independent invalid masks,`Uint32Array` sampleIndices,flags,motion,raw bytes and `done`. Three-byte OxyII samples use the lower6 flag bits for native motion;higher2 bits remain native reminder flags. Oxy uses its separate motion byte and high3 reminder bits. Two-byte OxyII files have `motion:null` and a zero placeholder flags array because no flag byte exists. Native events keep original flag words rather than interpreting them as diagnoses. The source summary retains asleepSeconds,average/minimum SpO2,drops3/drops4,below90 fields,raw oxygen score,steps and OxyII averagePulse exactly as encoded.

## Ownership,threads and efficiency

- Setup claims exactly one Bluetooth `device`,USB `hid`,or host `openLink` result,verifies id,subscribes,reads INFO and optionally pins serial. A borrowed/already-connected link is rejected without closing its owner's session. A newly opened wrong-id link is closed. Shared GATT ownership is reused with other command-based device integrations.
- No idle timer pulls data. The consumer determines acquisition demand. Stop consuming to stop issuing queries;`disconnect()` releases the owned link. A passive read session does not claim the independently operating oximeter has stopped measuring:`nativeAcquisitionStopped:false`.
- Bluetooth writes are bounded to20 bytes or the smaller host limit;selected USB HID writes use63 stream bytes per64-byte report;default inter-chunk pause is20ms for Oxy and0 for OxyII. Default payload capacity8192 bytes,maximum65535;notification maximum65536;at most64 complete frames per decoder push. More than64 unsolicited frames closes the session.
- Per-stage/command deadline defaults5s,max300s. Close defaults2s,max30s. Aborting releases the caller promptly even if a native write is blocked;late/pending work stays tracked for owned cleanup. A forced/unconfirmed close does not advertise successful release.
- File input defaults4MiB/1million samples;explicit maxima64MiB/8million samples. Each read block is at most4096 samples;common batches default256. Only the requested block is decoded into typed arrays. Native file bytes are held once;returned raw bytes and metadata are snapshots. SharedArrayBuffer input is rejected to prevent concurrent mutation.
- Reuse the existing acquisition-worker HTTP/socket server. Register `viatomDevice` or `viatomRecordingDevice` with pinned server-side options. Remote setup must not select a different user/device or supply executable providers. See [SERVER.md](../../api/SERVER.md). The worker HTTP proof exercises both native families and file routes with exact typed-array transport and authentication.
- Browser Web Bluetooth is generally a window-owned permission surface. A worker can run the codec/file reader or a host-provided bridge;do not assume `navigator.bluetooth` exists inside every worker. A previously granted structural Capacitor BLE facade can use `device`;the native Capacitor plugin/platform still needs explicit installation and physical acceptance. No new Node BLE library is selected or downloaded for the host.

## Evidence and remaining work

Primary manufacturer API/model guide:[LepuDemo pinned commit](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c). Additional empirical wire research:[MIT O2Ring-S protocol](https://github.com/nglessner/o2ring-s-protocol/tree/8a1d60367f79f97af68177242657954b0462963a),[MIT classic O2Ring transfer notes](https://github.com/farolone/wellue-o2ring-protocol/tree/b2694237a63f0ae620f11126202d8cfba5c32b45),[independent browser implementation/protocol notes](https://github.com/khromov/wellue-o2ring-web-ui/tree/90f238f56239b2432ae2426417b922be0f657aa2). The latter has no license in the audited tree;only protocol facts informed this original implementation. No third-party source,SDK,AAR,recording or secret is redistributed. Different sources/firmwares disagree on parts of INFO and finalized-file metadata;this guide states the chosen profile and preserves raw bytes rather than claiming universal Viatom compatibility.

Current focused checks:10 new Pro names +24 Pro lists +35 Pro native +20 Pro recordings +21 LE lists/files +25 Pod =135 core,+1 authenticated acquisition-worker HTTP =136. Strict core/Node types,browser-worker/list-derived native lookup/HTTP and239976 independent Gregorian rows/119988 names;current188 isolated imports/46 HTTP proof hosts/3 installed packages,zero optional backends/downloads. No full integration suite rerun. See [Pro names](monitors/VIATOM-CHECKME-PRO-NAMES.md) and [support audit](VIATOM-SUPPORT.md). Next BP2W→LP-BP2W;Wellue remains in progress.

Before this target is complete:

- Additional native file-list/download dialects,including non-echoing classic counters,other filename encodings or padded replies,only against exact specifications.
- Exact encrypted product/firmware acceptance,alternative key/auth/ack policies,additional branch/handshake profiles and actual transport/MTU negotiation. [Key-reply/cipher contracts](VIATOM-CIPHER.md) are implemented without claiming verified encrypted product models.
- Other HID VID/PID/report/firmware profiles and actual browser/native USB driver/permission/throughput acceptance;no implicit native HID backend.
- Other ECG families/variants,additional INFO/config layouts and other stored ECG dialects. Explicit ER1/ER2 recording decoding is described in the [recording guide](ecg/VIATOM-ECG-RECORDINGS.md). [ER1/ER2 live/opaque downloads](ecg/VIATOM-ECG.md) are implemented with distinct protocol/data contracts.
- Further finalized/unfinalized firmware dialects only against pinned usable specifications or authorized sample files.
- Physical device,firmware,current mobile/native/BLE/HID providers and sustained-rate/recovery acceptance,tracked under deferred priority1.

No whole priority or vendor target is marked complete for these oximetry increments.

[Modern ER3/Lepod sessions](monitors/VIATOM-MONITOR.md) use the existing canonical ECG factories with mandatory branch/firmware pins,typed common vitals,mode/config and known-name opaque downloads. The [pure codecs](monitors/VIATOM-MONITOR-CODECS.md) remain independently usable;raw waveform preservation is default.

[ER1/VBeat heart-rate and ER2 analysis logs](ecg/VIATOM-ECG-LOGS.md) now provide exact fixed-row readers and finite HR/activity/canonical-event handles. Native result flags and record-index clocks survive without inferred cadence,validity or UTC.

[PC80 packet codecs and common host feeds](ecg/VIATOM-PC80.md) use a separate CRC/header/payload branch under `pc80/`. Host-feed mode keeps provider-owned ACKs. The same factory now supports [explicit native continuous sessions](ecg/VIATOM-PC80-NATIVE.md);explicit [fixed SCP recording transfer/reading](ecg/VIATOM-PC80-RECORDINGS.md) is available;other SCP dialects remain open.

[BP2 realtime/status codec](blood-pressure/VIATOM-BP2.md) adds selected typed native payloads and shared A5 framing. It preserves unsigned pressure,all32-bit fields and original32767 waveform markers. Explicit modern pulse semantics;selected [native/common access](blood-pressure/VIATOM-BP2-NATIVE.md) is now implemented. Selected [stored BP/ECG recordings](blood-pressure/VIATOM-BP2-RECORDINGS.md) are now implemented too;BP2W/LeBP2W and other editions/integrity remain open.

[BP2 native/common API](blood-pressure/VIATOM-BP2-NATIVE.md) now adds pinned INFO,demand08/status06/raw-config00 and typed ECG/HR/BP/events/profile getters. BP2 and ER1/ER2/ER3/Lepod share canonical `request-session.ts`;family data/file policies remain separate. [Stored BP/ECG](blood-pressure/VIATOM-BP2-RECORDINGS.md) is now implemented;[Pro names](monitors/VIATOM-CHECKME-PRO-NAMES.md) are now implemented;remaining family audits start BP2W→LP-BP2W.

[BP2 stored API](blood-pressure/VIATOM-BP2-RECORDINGS.md):BP19 prefix/ECG48 header125Hz,raw local seconds and diagnostic flags,finite ECG/BP/summary-HR getters,loader or compact native END/close. Canonical `file-transfer.ts` is shared by BP2/ER clients.

[Support audit](VIATOM-SUPPORT.md) separates implemented selected routes from127 manufacturer SDK labels and records remaining mainstay/research families. [Pro recording names](monitors/VIATOM-CHECKME-PRO-NAMES.md) now connect ECG/daily-check/sleep lists to body downloads;shared civil validation performs no per-row Date/Intl work.

[Selected newer OxyII model bindings](oximetry/VIATOM-OXY2-MODELS.md) now cover exact SDK219/220/221/226 policies over the same canonical client. Optional generic `expectedInfoPayload` pins stable binary hardware/version/branch/file/device/protocol/serial fields,excluding changing calendar,packet/reserved/extension fields. The model facade requires this independently known payload;setup,prepared readback,INFO and pinned file-list refresh share the check.

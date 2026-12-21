# S2 and Si native files and finite recordings

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact Si classic workflow](#compact-si-classic-workflow)
- [Compact modern S2 sleep workflow](#compact-modern-s2-sleep-workflow)
- [Expected native and common output](#expected-native-and-common-output)
- [Acquisition,limits and threading](#acquisitionlimits-and-threading)
- [Source and completion boundary](#source-and-completion-boundary)

</details>
<!-- end guide navigation -->

Public imports:`health-codec/local/viatom/oxy-s2` and `health-codec/local/viatom/oxy-si`; the aggregate `health-codec/local/viatom` exports the identical factories. These are explicit readonly file workflows, separate from the [S2 automatic](VIATOM-OXY-S2.md) and [Si dual-channel automatic](VIATOM-OXY-SI.md) sessions. No backend download, scan, implicit polling, auth/clock/config/measurement write or radio fallback occurs.

| Product/route | File identity and wire | Stored body | Common finite factory |
| --- | --- | --- | --- |
| BBSM S2/model65, classic | JSON INFO14, classic14839, 03/04/05 | Oxy40 header/5-byte rows, selected v3/5 mode 0 | `viatomS2RecordingDevice` |
| BBSM S2/model65, modern | Binary E1, declared host-prepared E8FB, F1/F2/F3/F4 | Shared `dofc` four-byte sleep format, explicit header80/trailer88 | `viatomS2SleepRecordingDevice` |
| Si PO6/120, Si PO2/130, Si PO4/174 | Normal JSON INFO14, classic14839, 03/04/05 | Oxy40 header/5-byte rows, selected v3/5 mode 0 | `viatomSiRecordingDevice` |

This matrix is a selected SDK1.3.9 protocol baseline, not physical acceptance of every shipping/current firmware. File identity is independent of the SDK model ID:required native serial/software/hardware or binary INFO pins must come from the selected device. Native recording bodies do not establish a person/account association.

## Compact Si classic workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomSiRecordingDevice } from 'health-codec/local/viatom/oxy-si';

const ring = createHealthApi({
  ring: viatomSiRecordingDevice(
    { heartRate: true, activity: true, profile: true },
    {
      profile: 'oxy-si-classic40-stored-sdk139',
      model: 'Si PO2',
      expectedVersion: 3,
      source: {
        targetUserId: 'owner',
        connectionId: 'night',
        deviceId: granted.id,
        transport: 'web-bluetooth',
      },
      native: {
        profile: 'oxy-si-files-sdk139-plaintext',
        model: 'Si PO2',
        wireFamily: 'oxy',
        device: granted,
        expectedDeviceId: granted.id,
        expectedInfo: {
          SN: knownSerial,
          SoftwareVer: knownSoftware,
          HardwareVer: knownHardware,
        },
        fileName: exactNativeName,
      },
    },
  ),
}).device('ring');
await ring.start({});

try {
  const metadata = (await ring.getProfile()).data.profile;
  for await (const reading of ring.stream('activity'))
    consume(reading.data.activity, reading.raw);
} finally {
  await ring.disconnect();
}
```

Use `bytes:authorizedNativeBytes` instead of `native` for a pure-file source. Exactly one acquisition source is required. Supplied bytes, pins, model/name/download options are captured at definition; no I/O occurs until start. For S2 classic, use `viatomS2RecordingDevice`, stored profile `oxy-s2-classic40-stored-sdk139`, native profile `oxy-s2-files-sdk139-plaintext`, model `BBSM S2` and `wireFamily:'oxy'`. Its model is fixed; Si requires a literal selected model even for supplied bytes, and native/outer models must agree.

## Compact modern S2 sleep workflow

```js
import { viatomS2SleepRecordingDevice } from 'health-codec/local/viatom/oxy-s2';

const definition = viatomS2SleepRecordingDevice(
  { sleep: true, profile: true },
  {
    profile: 'oxy-s2-sleep-stored-sdk139',
    layout: 'trailer88',
    expectedVersion: knownVersion,
    expectedType: knownFileType,
    expectedDeviceModel: knownNativeModelWord,
    expectedChannelType: knownChannelType,
    expectedChannelBytes: knownChannelWord,
    checksum: 'preserve',
    source,
    native: {
      profile: 'oxy-s2-files-sdk139-plaintext',
      model: 'BBSM S2',
      wireFamily: 'oxy2',
      device: granted,
      expectedDeviceId: granted.id,
      expectedInfoPayload: knownBinaryInfo,
      fileAccess: { mode: 'host-prepared-plaintext', maxChunkBytes: 512 },
      fileName: exactNativeName,
    },
  },
);
```

Use the existing `createHealthApi({device:definition})` start/getter/stream/disconnect workflow. `layout:'header80'` instead takes only required version/type pins; trailer-only checksum/model/channel options reject. [Full shared body offsets and row grammar](VIATOM-OXY-S3-RECORDINGS.md) remain authoritative. S2 modern END invokes that same `dofc` parser; there is no duplicate decoder or relabeling of S3 output. `openViatomS2SleepRecording(bytes,options)` is the pure S2 reader.

The selected metadata is S2/model65/profile `oxy-s2-sleep-stored-sdk139`. `deviceModelRaw` is an independently pinned native header word, not an inferred SDK ID. It need not equal65. Native raw reading kind is the single canonical `oxy-sleep-data`/`oxy-sleep-profile` across S2/S3; product identity is explicit in metadata. No alternate kind alias is retained.

## Expected native and common output

`createViatomS2File` / `createViatomSiFile` start a readonly native session. Await `ready`, use `metadata()`, `getInfo()`, `getBattery()`, `listFiles()`, `readFile(name,options)`, `stats()`, and always `close()` in finally. They expose no realtime `read` or automatic mask methods. Metadata retains concrete model/SDK ID/profile/product family/radio, complete INFO response and the exact `recordingProfile` cue. Literal Si and S2 wire selections retain the appropriate JSON/binary INFO hints.

Classic INFO uses exact native scalar SN/software/hardware pins plus optional branch/native Model. A5 uses a snapshotted complete binary INFO and rechecks stable hardware/firmware/bootloader/branch/file/device/protocol/serial bytes; calendar/packet length/reserved fields remain volatile. The selected A5 INFO decoder retains its established strict ASCII subset. A5 requires explicit `fileAccess:{mode:'host-prepared-plaintext',...}`; the host must already establish quiescent plaintext access. Manufacturer private authentication, automatic feed coexistence, HID and other dialects are not inferred. The SDK also contains encrypted/prepared behavior; this does not attest every product accepts plaintext A5.

Si's SDK `getFileList` helper is a no-op. Our `listFiles()` refreshes normal INFO14 and reads the native JSON `FileList`; it does not send unsupported F1. A missing/invalid FileList fails explicitly. Si box INFO1D/binary identity and dual automatic services belong to the separate live workflow and cannot replace file pins. Si files open only the classic service/characteristics; no unnecessary second service or A5 notification subscription is acquired.

Classic finite getters are selected SpO2, heart rate, activity and profile. Metadata is `{profile,model,sdkModelId,recording}`, where `recording` is the full existing Oxy40 header/summary/native timing. Blocks retain16-bit pulse, SpO2, motion, flags, canonical source sentinel masks, sample indices and unmodified five-byte-row `raw`. The explicit `expectedVersion:3|5` and existing mode 0 grammar are checked. No sleep-stage or raw optical getter is invented for this format; summary information stays in the profile. Existing Oxy duplicate/declared-length/source-clock decisions remain unchanged.

S2 sleep getters are selected sleep, SpO2, heart rate, activity and profile. Complete vendor summary and packed rows survive with separate motion/reminder/quiet/sleep projections. `getSleep()` returns `{summary,samples,interpretation:'vendor-summary-and-codes'}`; byte-wide pulse and native sleep codes are not normalized into clinical stages. Full header/trailer/reserved bytes, unresolved seconds/calendar/duration units and `integrity:'unverified'` remain explicit. Trailer checksum preservation must be selected; no S2/S3 file checksum algorithm is guessed.

Both formats use one cursor shared by getters/streams and `.api.connection().readBlock()`. Different sequential metric calls advance through different blocks. Use activity (classic) or sleep/activity (modern) for correlated channels. Profile reads do not consume data. Returned bytes/metadata/blocks are isolated snapshots. Close releases the owned reader references; normal iterator return leaves it available until disconnect. Empty EOF emits no fabricated measurement or replay.

## Acquisition,limits and threading

The finite native composition snapshots setup, downloads the exact known filename, requires complete declared bytes plus END, and awaits clean owned link/file close before exposing parsed rows. Failed END, forced cleanup, cancellation, invalid identity/body pins and bounds withhold data. `.api.connection().acquisition()` returns native metadata, START/END/chunk information and close receipt, or null for supplied files. No complete native byte buffer is retained solely by that receipt.

The shared compact acquisition uses strict ASCII1..16 native names and the canonical awaited chunk observer; standalone native classic/A5 filename limits remain64/16. No path, extension insertion, truncation or filename-to-clock/person inference occurs. Definitions retain their supplied-byte snapshot for later starts. Native backend loading and target-user authorization remain the host's responsibility.

Defaults/caps:4 MiB/64 MiB full file, 1M/8M rows, 256/4096 output rows per block. Classic maxSamples accepts1..8M (empty files may still decode under a positive cap); modern sleep accepts0..8M. Byte/row/alignment/pin limits are checked by the authoritative readers. Session5s/300s operation, 2s/30s close and transfer120s/3600s, 8192/65536 chunk limits remain canonical. Block processing is linear, without a second decoder, whole-file row history or implicit background drain. Shared sleep reader and classic finite wrapper release their file references on close.

The definitions compose directly with the existing [worker/demo HTTP/socket server](../../../api/SERVER.md). Host-owned providers and finite decoding may run inside its worker; granted browser/Capacitor objects are not assumed transferable. Typed arrays, raw fields/source ownership and independent model identity survive the existing authenticated wire representation. No runtime dependency, backend installation or new package import is added.

## Source and completion boundary

Evidence is pinned to the [manufacturer example](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c), SDK1.3.9 AAR SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `doah.doad` classic END uses `dofd`, modern END uses `dofc`; `doah.doah` normal INFO14 parses JSON and classic END uses `dofd`, while box INFO1D and its no-op file-list helper are distinct. Request/INFO/END/manager/registry evidence and class hashes are in `viatom-coverage.json#sourcePins.oxyS2SiFiles`. Only static pinned artifact inspection occurred; SDK code/private keys were not executed, installed, redistributed or extracted.

One parent `oxy-file.ts` now owns readonly selected S3/S2/Si file policy/session composition; model/allowed-wire/body policies stay in their device folders. `oxy-classic-device.ts` owns the finite classic projection around the existing Oxy reader. `oxy-sleep-device.ts` and the one native sleep reader supply S2/S3 without fake model metadata or copied formats. The classic/A5 transfer/identity/GATT/lease/acquisition/pull/worker implementations remain canonical.

Validation:13 new main checks plus 88 affected S3 stored, S2/Si automatic, classic/common-A5/file/PPG regressions; one new authenticated separate-worker HTTP check with six sources and three worker regressions. Both S2 sleep layouts, classic S2, all three Si models, INFO-only startup/INFO-derived lists, raw typed outputs, stable model/body hints, source snapshots/ownership/cancel/END/forced-close and strict positive/negative consumer hints pass. Physical/current-firmware/mobile/recovery acceptance remains priority 1, last.

This closes group 12's selected ring/overnight protocol baseline. Unknown private auth, other firmware/radio/filename/body/checksum/clinical-clock contracts remain explicit unsupported limits, not inferred integrations. The overall Wellue target continues with group 13 additional human ECG/monitor variants, then groups14–15.

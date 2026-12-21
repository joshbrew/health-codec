# Checkme Pro native file access

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Native tools](#native-tools)
- [Protocol and shared implementation](#protocol-and-shared-implementation)
- [Bounds,cancellation and receipts](#boundscancellation-and-receipts)
- [Sources,checks and remaining work](#sourceschecks-and-remaining-work)

</details>
<!-- end guide navigation -->

`createViatomCheckmePro` implements the selected `checkme-pro-classic-v1` file/control dialect on a granted GATT device or explicit host byte link. The [same nine-list factory](VIATOM-CHECKME-PRO.md) accepts `native` configuration instead of a byte loader. No SDK, backend, scan, automatic clock change, measurement start, background poll or dependency download is added.

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeProLogDevice } from 'health-codec/local/viatom';

const glucose = createHealthApi({
  glucose: viatomCheckmeProLogDevice(
    { glucose: true, profile: true },
    {
      profile: 'checkme-pro-fixed-records-v1',
      checksum: 'preserve',
      selection: { kind: 'glucose', deviceUserId: selectedDeviceUserId },
      source,
      native: {
        profile: 'checkme-pro-classic-v1',
        device: selectedDevice,
        expectedDeviceId: selectedDevice.id,
        expectedInfo: selectedInfoPins,
        responseCounter: 'preserve',
        sizeReplyBytes: 4,
      },
    },
  ),
}).device('glucose');
await glucose.start(); // INFO pins → selected03/04/05 file → END → owned link close
try {
  const result = await glucose.getGlucose();
  if (result.status === 'ok') console.log(result.data.glucose.records);
  console.log(glucose.api.connection().acquisition());
} finally {
  await glucose.disconnect();
}
```

The host supplies `source`, its authorized selected device, user mapping and exact INFO pins. `selectedInfoPins` requires **SN, Model, SoftwareVer, FileVer, SPCPVer, BranchCode**, all nonempty printable strings with exact equality. There are no product/branch/firmware defaults. `deviceUserId` comes from an explicitly authorized mapping to the device's `usr.dat` IDs; it is not the signed-in app account or `source.targetUserId`. File selection remains `caller-selection-not-verified`, even after device identity is pinned. Unscoped lists do not prove person attribution.

For Node/native/Capacitor hosting, replace `device` with `openLink(signal,fail)` returning the existing `CommandGattLink` contract. Exactly one is required. A caller-provided bridge owns its platform permissions and native byte plumbing; the Pro session owns protocol framing, request serialization, deadlines and cleanup. Real provider/platform/firmware acceptance remains separate. This profile never asks for devices automatically.

## Native tools

```ts
import { createViatomCheckmePro } from 'health-codec/local/viatom';

const pro = createViatomCheckmePro(nativeOptions); // also supplies source
try {
  await pro.ready;
  const users = await pro.readLog({ kind: 'users' });
  const glucose = await pro.readLog({ kind: 'glucose', deviceUserId: 7 });
  const bytes = await pro.readFile(explicitRecordingName); // opaque original bytes
} finally {
  await pro.close();
}
```

Native options add `source` to the compact `native` configuration above. `getInfo()` rereads and repins INFO; `metadata()` gives copied cached INFO/source/profile/native response/counter policy/file state. `readLog(selection,options?)` transfers the exact checked [list filename](VIATOM-CHECKME-PRO.md), then validates its row/byte caps with the canonical list preflight. It returns the original download plus typed selection/list metadata. [Recording factories/readers](VIATOM-CHECKME-PRO-RECORDINGS.md) now decode explicitly selected ECG/sleep files through the same compact acquisition. The validation allocates no duplicate full-file buffer and no record objects.

`readFile(name,options?)` accepts an explicitly selected native name:1..64 ASCII letters, digits, underscore, dot or hyphen, excluding `.`/`..`. This native readFile method preserves opaque bytes; the [recording readers/factories](VIATOM-CHECKME-PRO-RECORDINGS.md) now decode selected ECG/sleep bodies separately. Voice/unsupported file dialects remain opaque. It does not invent a recording name from an unzoned calendar. `readLog` rejects invalid selection/record limits before any file request; malformed file rows are rejected after a successful transfer/END. That distinction remains visible in close/file-state receipts.

`syncTime({year,month,day,hour,minute,second})` is manual only. It validates the Gregorian civil calendar and sends command 0x16 with `{"SetTIME":"YYYY-MM-DD,HH:mm:ss"}` after identity pins. `acknowledgement:'status-zero'` means a successful reply; it is not clock readback or a UTC offset claim. No ping-first or clock-before-INFO fallback is performed. Firmware requiring a different startup order is outside this explicit profile.

The native connection exposes `ready`, `closed`, `getInfo`, `readFile`, `readLog`, `syncTime`, `metadata`, `stats`, `close`. It has no live `read()`, ECG/sleep waveform decoder or speculative07/08/09 measurement methods. `.api.connection()` on the **common finite handle** exposes the finite list reader and `acquisition()` evidence, not an already closed native radio session. The same compact pattern is now used by the selected ECG/sleep recording factories.

## Protocol and shared implementation

Inspection of SDK1.3.9 established that Pro file/control messages share the existing classic engine with Checkme LE/Pod:

| Field | Native contract |
| --- | --- |
| Request | AA, command:u8, command XOR FF, counter:u16LE, payload length:u16LE, payload, CRC8 |
| Response | 55, status:u8, status XOR FF, counter:u16LE, payload length:u16LE, payload, CRC8 |
| CRC | Polynomial0x07, initial0, over all preceding bytes; exactly matches all 256 inspected SDK table constants |
| INFO | 0x14; strict UTF8 JSON, only whitespace/NUL outside the object; all six selected pins required |
| Read start | 0x03; NUL-terminated ASCII name; exactly 4-byte unsigned LE size response |
| Read content | 0x04; empty payload, counter starts0 and increments per chunk without wrap |
| Read end | 0x05; counter0, successful status reply required |
| Manual time | 0x16; SetTIME JSON, no implicit sync |

The checked GATT service is `14839ac4-7d7e-415c-9a42-167340cf2339`, command characteristic `8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3`, response characteristic `0734594a-a8e7-4b1a-a6b1-cd5243059a57`, exported as `viatomCheckmeProGatt`. Shared UUIDs alone do not establish family compatibility; explicit profile and exact INFO pins do.

Pro's separate A55A **live** stream is not the 55 control response. This file session rejects unexpected live frames, late/unsolicited replies, corruption and partial-response overlap; it does not silently skip or merge them. The separate [passive live path](VIATOM-CHECKME-PRO-LIVE.md) now implements inspected decoding/ownership without guessed start/stop controls. Simultaneous live/file acquisition is not claimed here.

The response carries status, not an echoed command. One exclusive request owner supplies command context. Choose `responseCounter:'preserve'` when no echo guarantee is established; the native counter remains raw without a correlation claim. `echo-request` additionally requires exact u16 equality. There is no automatic fallback. Nonzero status fails closed. Frame CRC validates transport envelopes only; whole-file integrity remains **unverified**. Exact byte count and successful END do not authenticate medical data or identify a person.

`checkme/classic.ts` is the single framing/INFO/file/clock/deadline/ownership/close implementation for LE, Pod and Pro. `checkme/acquire.ts` is the single compact native acquisition composition. The Pro folder adds policy/types/known-list selection, not another request queue or worker/server. Existing shared calendars, list preflight, pull handles and typed wire remain authoritative.

## Bounds,cancellation and receipts

- Default 5s, hard 300s per open/ready/subscribe/write/reply/callback stage.
- Default 2s, hard 30s close bound. Uncertain cleanup retains native link ownership.
- Default 8192, hard 65535 payload bytes. Writes are split to at most 20 bytes and the provider's smaller write cap; this is not a negotiated MTU claim.
- Default 4 MiB, hard 64 MiB file cap, checked before declared-size allocation. The compact factory applies the tighter native-download and reader byte caps.
- Default 8192, hard 65536 chunks; no u16 request-counter wrap. Empty chunks before EOF, oversized chunks and inconsistent size replies reject.
- Default 120s, hard 1h whole transfer deadline, including awaited chunk callbacks and END.
- Optional `download` on compact native config supplies host-owned transfer caps and `onChunk`. Each callback receives copied source/name/offset/size/counter/raw reply, not a duplicate accumulated file; it is awaited before the next request and can be cancelled.

Cancellation, provider faults or uncertain replies close the owned link and fence late native work. When a transfer fails while command alignment remains known, the engine attempts END before closing. Bad framing, nonzero status or stalled/ambiguous requests do not fabricate a successful END. No retry, resume or silent loss is introduced. A second operation reports busy; shared Viatom link ownership prevents a Pro connection from stealing an LE/Pod/other session's link. Repeated/reentrant close returns the same stable result.

Close reports `{forced,linkClosed,fileReadClosed,nativeAcquisitionStopped:false}`. `fileReadClosed` is null before any file operation, true only after acknowledged END, and false if file closure is uncertain. Closing a file/transport does not claim that the device stopped an independent native measurement.

Compact acquisition publishes a finite reader only after complete transfer, acknowledged END and confirmed non-forced link closure. `acquisition()` retains copied identity/download/END/close evidence **without `download.bytes`**. Raw file bytes live in the reader, which decodes only requested bounded blocks. The loader option still works; loader/native options are mutually exclusive at type and runtime boundaries. Source/selection/pins are snapshotted, and remote setup cannot replace server-owned device/user configuration.

Register this definition with the existing [worker/demo server](../../../api/SERVER.md) for HTTP/socket use. Native work uses that worker; there is no second backend/server protocol and no optional SDK installed. Browser-module-worker and authenticated HTTP proofs exercise all nine native list kinds, host-owned source/selection, typed raw rows and finite EOF. Physical/mobile/Capacitor acceptance is deferred to priority 1, last.

## Sources,checks and remaining work

Primary manufacturer [Checkme sample](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/CheckmeActivity.kt), blob `eae6a551fe76fb5f14ceb359156bbb870bbc7c39`, and [SDK1.3.9](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. Read-only javap inspection pinned command ConstantValue fields, request/response offsets, all 256 CRC constants, INFO fields, GATT UUIDs and transfer sequencing. Classes `doad.doeb/doec/dobm/doeg` and `doab.dobi/dobn` have hashes in [coverage](../../../../evidence/coverage/viatom-coverage.json). No SDK method/class was loaded or executed; no vendor source, SDK binary or recording is redistributed.

The native-file increment had35 new native/compact cases plus selected Pro-list, LE/Pod shared-engine and pull regressions:147 core+1 expanded authenticated worker HTTP=148 focused checks. Strict core/Node types and actual browser-worker/granted-GATT proofs passed. Independent Python envelopes checked20 selected controls, all 65,536 request counters, all 65,536 response counters/all 256 statuses and 196,608 decoded replies across 3 fragmentation widths. All 256 SDK CRC constants matched. The 328,704 independent list-record vectors passed again after no-copy preflight extraction. Device peers are synthetic; these checks do not replace physical/current-firmware/platform acceptance.

[Pro passive live ECG125 Hz](VIATOM-CHECKME-PRO-LIVE.md) is now implemented separately; its start/stop/query controls remain unestablished. [Full500 Hz ECG and two-second sleep-point bodies](VIATOM-CHECKME-PRO-RECORDINGS.md) are now implemented. [Pro recording names](VIATOM-CHECKME-PRO-NAMES.md) and BP2 are now implemented. Next BP2W/LP-BP2W audits; other control/filename-encoding/firmware limits remain explicit. Other Pro/Plus/Lite firmware, startup/size/counter/encryption/auth/streaming dialects and remaining vendor families stay open. Wellue/Viatom stays active in priority 2; this increment completes selected native file access, not the vendor or priority.

[Pro recording names](VIATOM-CHECKME-PRO-NAMES.md):parse a selected ECG/daily-check/sleep list row, check its nullable `recordingName`, then pass that exact name to `readFile` or the compact recording factory. File-type selection concerns body interpretation, not a new filename prefix/wire field.

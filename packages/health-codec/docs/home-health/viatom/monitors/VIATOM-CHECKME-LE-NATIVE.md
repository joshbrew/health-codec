# Checkme LE native file access

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact common setup](#compact-common-setup)
- [Direct native tools](#direct-native-tools)
- [Identity and transport](#identity-and-transport)
- [Counter and transfer contract](#counter-and-transfer-contract)
- [Explicit clock](#explicit-clock)
- [Bounds, cancellation and cleanup](#bounds-cancellation-and-cleanup)
- [Worker/server composition and evidence](#workerserver-composition-and-evidence)

</details>
<!-- end guide navigation -->

Import `createViatomCheckmeLe`, `viatomCheckmeLeGatt` and the existing Checkme LE common factories from `health-codec/local/viatom`. The explicit native profile is `checkme-le-classic-v1`. It uses the canonical classic envelope/CRC, filename encoder, granted GATT facade and shared Viatom link ownership. No vendor SDK, optional backend, implicit scan, background poll or reconnect is added. [File layouts/getters](VIATOM-CHECKME-LE.md) remain authoritative for decoded data.

## Compact common setup

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeLeRecordingDevice } from 'health-codec/local/viatom';

const ecg = createHealthApi({
  recording: viatomCheckmeLeRecordingDevice(
    { ecg: true, heartRate: true, profile: true },
    {
      source,
      profile: 'checkme-le-ecg-21-v1',
      checksum: 'preserve',
      native: {
        profile: 'checkme-le-classic-v1',
        device: grantedDevice,
        expectedDeviceId: grantedDevice.id,
        expectedInfo: reviewedInfoPins, // SN,Model,SoftwareVer,FileVer,SPCPVer:exact strings
        responseCounter: 'preserve', // explicit non-echo/correlation limitation
        sizeReplyBytes: 4, // explicit reviewed four-byte LE size-reply contract
        fileName: selectedRecordingName,
      },
    },
  ),
}).device('recording');

await ecg.start({});

try {
  consume(await ecg.getEcg());
  consume(await ecg.getHeartRate()); // separate finite cursor
  inspect(ecg.api.connection().acquisition()); // native identity,END and close receipts
} finally {
  await ecg.disconnect();
}
```

`start` opens the selected native link, reads/pins INFO, downloads the explicitly selected file, receives END acknowledgement, closes/fences the native connection, then starts the existing pure finite reader. Forced or uncertain native cleanup prevents common readiness. The radio is closed before generic getters return file blocks; the common connection is a file cursor, not an idle radio client.

For fixed lists, use the same `native` option with `viatomCheckmeLeLogDevice` and an explicit list `kind`; no `fileName` is needed. Known names are `ecg.dat`, `oxi.dat`, `2dlc.dat` and `temp.dat`. `open(signal)` remains the offline/provider alternative and is mutually exclusive with `native`. Recording native setup requires `fileName`. Definition creation snapshots pins/provider options and binds source ownership; setup data from a remote client cannot replace them. Each new setup needs a fresh or otherwise reusable authorized provider, rather than returning an already closed host link.

`native.download` accepts host-owned byte/chunk/deadline limits and an awaited `onChunk` callback. The common acquisition signal controls cancellation. The effective download byte cap is the smaller of that option and the file reader's cap, with both defaulting to 4 MiB. `.api.connection().acquisition()` is `null` for an offline source. For native acquisition it returns copied metadata, download control receipts and native close receipt. Its download field excludes `bytes`, so it retains no second full file history. The file reader still exposes its original bytes through `.api.connection().bytes()`.

## Direct native tools

```ts
import { createViatomCheckmeLe } from 'health-codec/local/viatom';

const device = createViatomCheckmeLe({ ...reviewedNativeOptions, source });

try {
  await device.ready;
  const list = await device.readLog('oximetry');
  const recording = await device.readFile(selectedRecordingName);
  saveOriginalBytes(recording.bytes);
} finally {
  inspect(await device.close());
}
```

| Tool | Expected input/output |
| --- | --- |
| `ready` | Selected link/subscription and pinned INFO only; no clock or file write |
| `getInfo()` | Re-reads INFO14 and checks every pin again; typed known strings, original JSON/bytes |
| `readFile(name, options?)` | Native safe ASCII filename, optional bounds/signal/callback; original file bytes, declared size, chunk count, start/end frames, source, `complete:true`, `integrity:"unverified"` |
| `readLog(kind, options?)` | Transfers one known-name list, then validates with the canonical fixed-row reader; adds exact kind and typed list metadata |
| `syncTime(calendar)` | Explicit civil components; returns calendar, formatted text, original response and `acknowledgement:"status-zero"` |
| `metadata()` | Copied profile/source/device identity, INFO response, counter policy, size contract, startup policy and file state; available after successful readiness, including after close |
| `stats()` | Received frames, requests, completed chunks/downloads and partial bytes discarded on close |
| `close()` | Stable lifetime promise; `forced`, `linkClosed`, `fileReadClosed`, `nativeAcquisitionStopped:false` |

`readLog` preserves full original list bytes and validates structure without eagerly decoding every row. Open its bytes with the pure reader or use the common log factory for typed finite getters. It does not return guessed ECG filenames from dates, enumerate users or treat Oxy's INFO `FileList` as a Checkme list. Raw frames retain `family:"oxy"` as the shared classic **wire layout**; the actual device contract is the explicit Checkme LE profile/INFO pins.

## Identity and transport

Choose exactly one granted Web Bluetooth/Capacitor-compatible `device` facade or explicit `openLink(signal, fail)` provider. The selected link ID must equal `expectedDeviceId`. The shared host-link owner is the same one used by Oxy, ER and PC80; an already-owned link cannot be stolen or closed by a second family. The shared GATT layer also rejects borrowing an already connected device.

Required INFO pins are exact, nonempty printable strings for `SN`, `Model`, `SoftwareVer`, `FileVer` and `SPCPVer`. Numbers are not silently stringified. Additional `HardwareVer`, `Region`, `LanguageVer`, `CurLanguage` and `Application` strings are typed when present; unrecognized JSON fields and original bytes remain available. A mismatch closes before file access. These are declared device/format checks, not authenticated patient ownership. The host controls targeted-user authorization and the source mapping; the device's filename/serial does not establish a patient account.

The service/write/notify UUIDs are respectively `14839ac4-7d7e-415c-9a42-167340cf2339`, `8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3`, `0734594a-a8e7-4b1a-a6b1-cd5243059a57`. Complete commands serialize and are fragmented to at most 20 bytes or the smaller host-link limit. This is not an MTU-negotiation claim. There is no transport or backend installation at import.

## Counter and transfer contract

Requests use the existing AA classic header, command/inverse bytes, little-endian u16 counter/length, payload and CRC8/poly07. Replies use55, status/inverse, counter16, length 16, payload and CRC. Status 0 is success. They do **not** echo the command ID. There is exactly one outstanding native request, with no retries, response cache, background drain or speculative recovery. Unsolicited/coalesced extra replies, CRC corruption and a complete response followed by an unsolicited partial frame fail closed.

The required `responseCounter` is a deliberate caller choice:

- `"preserve"`: stores reply counters without claiming request correlation. The manufacturer's interface does not validate counter echo. Correct routing depends on the single outstanding request and the reviewed firmware's request/response behavior; a stale same-shape reply cannot be distinguished by an invented transaction ID.
- `"echo-request"`: additionally requires exact request/reply counter equality, including INFO/control counter0. There is no fallback to preservation on mismatch.

INFO14 sends an empty payload. READ_START03 sends the caller's safe filename plus NUL and counter0. Names use the canonical ASCII policy:1–64 letters/digits/underscore/dot/hyphen, no separators or `.`/`..`, no truncation or automatic extension. This native profile requires a **four-byte little-endian declared-size response**, explicitly acknowledged by `sizeReplyBytes:4`. The public reference converts the response payload to an integer but does not prove every firmware's size width. Other size-reply layouts require a separately reviewed contract; this implementation will reject them.

READ_CONTENT04 sends an empty payload with counters0, 1,…, 65535. The counter resets for each file and is not a byte offset or a continuously increasing session number. No wrap occurs within a permitted transfer. Returned payloads are appended once into one bounded allocation; empty data before the declared size or overshoot fails. Optional callbacks receive independent raw-frame/source snapshots and are awaited before requesting the next chunk. Mutating callback bytes cannot modify the assembled file.

After exactly the declared bytes, READ_END05 uses an empty payload and counter0. Completion requires a validated status 0 response. Empty lists still require start and END. `complete:true` means exact size plus this protocol acknowledgement; it does not certify file checksum, persisted delivery, signal quality or physical measurement state. The Checkme LE file profiles continue to report unverified whole-file integrity. The four fixed lists use03/04/05; declared07/08/09 methods are not speculatively sent.

## Explicit clock

Startup is INFO-only. `syncTime({year,month,day,hour,minute,second})` is an explicit post-pin method. It validates a civil Gregorian calendar and sends command 16hex with compact JSON `{"SetTIME":"YYYY-MM-DD,HH:mm:ss"}` and counter0. It does not read system/local time, infer timezone or reuse PC80's binary clock. A status 0 reply gives `acknowledgement:"status-zero"`; there is no independent readback proof that the clock was applied.

The manufacturer demo automatically synchronizes time as part of its own readiness flow. This API does not silently copy that policy. A firmware that requires a different clock-before-INFO or handshake ordering needs a separately reviewed explicit setup contract. No measurement-start/stop, reset, erase, alarm/configuration or automatic time write is added.

## Bounds, cancellation and cleanup

Defaults/hard caps:5,000/300,000 ms per open/ready/subscribe/exchange/callback stage; 2,000/30,000 ms native close; 8,192/65,535 bytes per reply payload; 4/64 MiB download allocation; 8,192/65,536 chunks; 120,000/3,600,000 ms per download after readiness, including callbacks and END. The original framing input/chunk caps also apply. No full raw chunk history or decoded acquisition history is retained. Each list/recording cursor keeps its existing finite demand limits.

Only one public native operation runs at a time; concurrent control/file calls fail busy. Per-call or lifetime cancellation closes the owned session. If a logical size/callback/cap failure occurs after a fully received response and the channel is still synchronized, the client attempts05 before closing. If a reply is pending, CRC/counter/status failed, the channel contains partial bytes, or cancellation/deadline already closed it, it does not send a speculative END that might consume a stale reply.

`fileReadClosed` is `null` before a transfer, `true` only after a successful END status response, and `false` when remote-file state is uncertain. `linkClosed` describes the native transport acknowledgement, not that remote-file state. Closing never claims that physical acquisition stopped. The stable close promise is published before abort/native callbacks can reenter it. Pending native/provider/callback work is fenced within the close bound; forced/uncertain closure retains ownership. A provider that resolves after cancellation is closed without subscribing or issuing INFO. Closing an unrelated owned host link is forbidden.

## Worker/server composition and evidence

Use the same compact native options in trusted `health-codec-node/server` registrations. The acquisition worker owns the selected provider, pins, source and callbacks; remote clients use normal start/getters/finite streams. No native closures, credentials or arbitrary control methods are serialized as RPC. Signed ECG, u16 HR, native clocks/statuses and original bytes use the existing typed wire. A direct native client can also be held by trusted backend business logic for explicit request/response operations. No additional server/backend package is needed.

Primary pinned sources: [CheckmeLeBleCmd.java](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/cmd/CheckmeLeBleCmd.java), blob `28bbc1f466eeb8a5d47835dbd697982a8ad4208c`; [CheckmeLeBleInterface.kt](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/CheckmeLeBleInterface.kt), blob `a80071b5091d4c9d4dfe94db0cdf89b89f368210`; [StringUtils.kt clock format](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/utils/StringUtils.kt), blob `be816c0a2a839672e59b9cdb93df1848ab68ee7b`. Original implementation uses protocol facts and existing canonical helpers; no vendor source or SDK is executed or redistributed.

27 new native checks cover exact pins, counter policies, frame/write/chunk limits, callbacks, four lists, repeated files, explicit clock, END/error/cancel/deadline behavior, late providers, reentrant/forced cleanup, shared ownership, granted GATT and compact common workflows. Previous full Viatom total:313 focused checks. Strict browser/Node types, actual browser-worker and authenticated worker/HTTP paths cover native downloads and closed acquisition receipts. Independent Python reconstruction verifies349 request vectors, 256 counter values and 90 clock calendars across years1–9999. All peers are synthetic; physical/current-firmware/Capacitor acceptance remains priority 1, last.

[Selected Pod live/list profiles](VIATOM-CHECKME-POD.md) now reuse the same `checkme/classic.ts` session and `checkme/acquire.ts` composition. `readLog` also forwards caller byte/row caps to the strict reader. Checkme Pro live controls/alternate recording editions beyond the [selected native files/list readers](VIATOM-CHECKME-PRO-NATIVE.md), other Pro/Plus/Lite and Pod/WPS firmware, other [Monitor profiles](VIATOM-CHECKME-MONITOR.md) and BP2 workflows remain separate implementation work. Other reply sizes, auth/encryption, counters, clock/startup order and firmware/file profiles are unsupported unless explicitly reviewed. Wellue/Viatom remains active in priority 2; this increment does not mark the vendor complete.

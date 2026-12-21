# PC-80B packets and host feeds

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact common setup](#compact-common-setup)
- [Host feed contract and transport ownership](#host-feed-contract-and-transport-ownership)
- [Framing and pure native tools](#framing-and-pure-native-tools)
- [Typed payload coverage](#typed-payload-coverage)
- [Events,clock and buffer limits](#eventsclock-and-buffer-limits)
- [Sources,evidence and remaining scope](#sourcesevidence-and-remaining-scope)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom` exports `createViatomPc80Decoder`, `decodeViatomPc80Packet`, `encodeViatomPc80Request`, `viatomPc80Crc8`, and `viatomPc80Device`. The explicit `pc80b-150hz-v1` profile implements the audited PC80 packet dialect. It is separate from Oxy/ER envelopes and has no automatic product-name or firmware fallback.

This guide covers pure codecs and the **authorized host-feed workflow**. The same canonical factory now supports [explicit native continuous sessions](VIATOM-PC80-NATIVE.md) with granted GATT, pins and native ACKs. Host-feed mode keeps provider-owned ACKs; [fixed SCP stored transfer/reading](VIATOM-PC80-RECORDINGS.md) is explicit; other dialects remain open. No SDK, radio backend or file reader is installed implicitly.

## Compact common setup

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomPc80Device } from 'health-codec/local/viatom';

const api = createHealthApi({
  ecg: viatomPc80Device(
    { ecg: true, heartRate: true, events: true, profile: true },
    {
      profile: 'pc80b-150hz-v1',
      source: selectedSource,
      expectedDeviceId: selectedDeviceId,
      open: (signal) => authorizedPc80Host.open(signal),
      // Optional explicit calibration;native counts are the default.
      calibration: 'documented-centered-1/330',
    },
  ),
});
const ecg = api.device('ecg');
await ecg.start({});

try {
  const metadata = await ecg.getProfile(); // cached source/packet metadata;no read request
  for await (const result of ecg.stream('ecg')) {
    const counts = result.data.ecg.values; // Uint16Array low12-bit counts
    const originalWords = result.data.ecg.rawWords; // complete unsigned16 words
    // result.raw.packet: typed native status/wave/result variant.
    // result.raw.frame: full command,payload and original CRC-framed bytes.
  }
} finally {
  await ecg.disconnect();
}
```

The mapping selects typed ECG, HR, canonical events and profile handles. All data getters/streams share one demand cursor. Sequential HR and ECG calls consume successive packets; they do not form a simultaneous snapshot. `.api.connection().read()` returns one complete native reading for inspecting all fields from that packet. Metadata reads never consume the feed. Unrelated packets are skipped only within the shared common API's existing bounded skip policy; complete native data is available through the native reading or event route.

The full native connection exposes `metadata()`, `read()`, `stats()` and stable `close()`. Host-feed mode has no native radio control methods; explicit native mode adds the reviewed tools documented in the [native guide](VIATOM-PC80-NATIVE.md). The host provider remains responsible for its native API/workflow.

## Host feed contract and transport ownership

`open(signal)` returns a `ViatomPc80Feed` with:

- `id`: exact caller-selected device identity, matching `expectedDeviceId`.
- `closed`: actual provider state.
- `read(signal)`: one bounded `{ bytes: Uint8Array, receivedTimeMs: number }` notification/bridge chunk, or null while idle.
- `close()`: a promise resolving `{ forced: boolean }`, after native close and pending-work fencing when successful.

The provider owns platform permissions, device selection, subscription, native buffering/overflow and protocol writes. It must honor cancellation and retain native errors/losses according to its own documented contract. The adapter does not invent a browser/native radio implementation or stronger buffering guarantees than the host supplies. A wrong or already-owned feed is rejected without closing a borrowed source.

Framing and packet reads happen only on demand. A lifetime abort closes the owned feed. The adapter waits for native close and in-flight reads before releasing shared ownership. Close defaults to 2000 ms with a30000 ms hard maximum; timeout, forced native cleanup or uncertain closed state returns `forced:true` and retains the ownership guard. A late-open source after cancellation is closed. A provider that ignores cancellation cannot make the adapter claim successful cleanup.

The manufacturer lists service `0000FFF0-0000-1000-8000-00805F9B34FB`, write `0000FFF2-0000-1000-8000-00805F9B34FB`, and notify `0000FFF1-0000-1000-8000-00805F9B34FB`. These are pointers for a separately implemented granted BLE/native provider, not a claim that this factory has opened those characteristics. The existing selected GATT and Capacitor-compatible infrastructure can inform that later direct session.

## Framing and pure native tools

PC80 frames are `A5`, one-byte command, one-byte payload length, payload, and a final CRC8. Total frame length is 4..259 bytes. CRC uses reflected polynomial8C, initial0, over all frame bytes except the final CRC. It differs from the ER/Oxy CRC/layout; the ER decoder must not be used here.

```ts
const decoder = createViatomPc80Decoder();
for (const frame of decoder.push(notificationBytes)) {
  const packet = decodeViatomPc80Packet(frame, {
    transferMode: reviewedMode,
  });
}
decoder.finish(); // explicit end;rejects an incomplete frame

// Pure construction only. Your authorized host owns when/why this is written.
const ack = encodeViatomPc80Request(0xaa, Uint8Array.of(nativeSequence, 0));
```

The decoder accepts fragmented/coalesced frames, keeps at most 259 pending bytes and returns exact original frames. Defaults/hard limits are 16384 input bytes and 64 emitted frames per `push`. A bad marker, CRC, limit or incomplete `finish` fails closed; there is no heuristic resynchronization, noise discard, padding repair or retry. `reset()` explicitly starts a new decoder lifetime; `stats()` exposes frames, pending bytes, failure/end state. Returned arrays own snapshots; later input mutation cannot change decoding.

The pure encoder validates command 0..255 and payload0..255 bytes. It does not send anything. INFO request11 uses six zero bytes in the audited command builder. Native accept/reject55, version 66, data ACK/NAK/REJ AA, heartbeat FF and clock33 have separate workflow implications; none is automatically generated by the common feed adapter.

## Typed payload coverage

| Command | Supported interpretation |
| --- | --- |
| 11 | Exact6/8-byte version INFO, raw software bytes, hardware/algorithm BCD bytes |
| FF | One native battery-level byte; 0..3 map to quarter-percent ranges, other codes remain raw |
| 55 | Exact14-byte transfer declaration, device/filter/mode flags and 12 raw serial bytes |
| AA | Continuous waveform/end or opaque stored chunk, only with a known transfer mode |
| DD | Fast/status/result structures with native header codes and waveform/result bytes |
| Other | Opaque command/payload, preserved without invented fields |

The public reference INFO implementation supplies a hard-coded serial string unrelated to its response. This API deliberately returns `serial:null` from INFO. Actual transfer55 serial bytes remain exact bytes, without trimming, ASCII repair or an identity claim inferred from a dummy value. Caller-selected host identity remains authoritative.

AA is ambiguous between live and recording transfer. Default `initialTransferMode` is `unknown`:AA payloads remain opaque until a native 55 declaration is consumed. A trusted host may explicitly provide `initialTransferMode:"continuous"` or `"recording"` for an already prepared feed. The adapter never guesses from packet length. Transfer state and INFO metadata are copied internally, so caller mutation of previously delivered packets cannot change later metadata.

In continuous mode, AA has 54 bytes:sequence at 0, 25 two-byte wave words at 1..50, HR at 51, and packed voltage/status at 52..53. HR0 is the source-invalid value. Lead-off is status bit7; gain code occupies bits 4..6; the low nibble plus byte 52 gives native voltage in millivolts, also exposed as volts. Gain codes0/1/2/4 mean0.5/1/2/4; unknown codes remain null with the original code preserved. The SDK's fallback of unknown gain to 0.5 is not used. A one-byte AA continuous payload is the source end marker; common streams then end after their checked terminal packet.

In recording mode, AA retains sequence plus opaque chunk bytes. An empty chunk is not presented as a verified completed file. The pure packet layer does not declare file completion. The separate [fixed SCP reader/native coordinator](VIATOM-PC80-RECORDINGS.md) now validates size/sections/CRCs before terminal ACK; other SCP/recovery dialects remain open.

Fast DD has a six-byte header retaining sequence, gain, channel, measurement mode/stage, HR, lead-off and structure codes. Structure0 has no body; structure1 has 25 two-byte samples; structure2 has seven original BCD calendar bytes, two-byte-year first, then a result HR and source result code. Result HR is separate from header HR. Calendar bytes are not interpreted as sensor UTC or timezone. Unknown structure codes retain all body bytes; known structures reject wrong lengths. Raw header bytes preserve every reserved bit.

Waveforms expose complete `rawWords`, low12-bit native `values`, raw bytes and documented nominal 150 Hz. Metadata `sampleRateHz` is null because this feed does not negotiate or verify rate. Native counts are never centered, clamped, filtered or multiplied by display gain. Optional `documented-centered-1/330` adds a separate Float64 array calculated as `(count-2048)/330` millivolts. No diagnostic engine, translation of medical advice, score calculation or missing-sample interpolation runs.

## Events,clock and buffer limits

Canonical `HealthEventBatch` events use code system `viatom/pc80b-command`, native command value, packet-kind channel and final host receipt clock. Full typed packets/frames stay in raw readings. End marker events have `done:true`. Other packets do not imply source exhaustion. Sequence bytes remain native; no duplicate removal, wrap-based sample count or loss-free continuity is inferred.

The host supplies finite nonnegative `receivedTimeMs` in UTC milliseconds. When a frame spans chunks, its final chunk's receipt time is used. Coalesced frames share that chunk's receipt. These are host clocks, not acquisition timestamps. Native result calendars remain separate BCD bytes.

Each native demand read consumes at most 64 source chunks by default, hard 1024, and at most 64 decoded frames remain queued. A partial/no-progress source cannot create an unbounded hot loop. Null idle reads use the existing shared pull backoff; no independent polling/heartbeat timer is added. Buffer overflow/corruption closes the owned source instead of silently dropping packets. `stats()` exposes delivered-reading count, pending frames/partial bytes and frames/partial bytes discarded on explicit close. No full raw/decoded history is retained.

The same factory works in existing browser/Node acquisition workers and the [authenticated HTTP host](../../../api/SERVER.md). Trusted registration owns provider/device/user/profile/calibration and initial mode; remote setup cannot replace them. Typed wire preserves unsigned arrays, Float64 values, source result/calendar bytes and ownership. No new public package entry or optional backend is added.

## Sources,evidence and remaining scope

Pinned manufacturer protocol facts: [response layouts](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/cmd/PC80BleResponse.kt), [command builder](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/cmd/Pc80BleCmd.java), [transfer dispatch](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/Pc80BleInterface.kt), [CRC](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/utils/CrcUtil.java), [wave scale](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/data/PC80DataController.java), and [manufacturer API guide](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md). These trees expose different SDK-era APIs; this implementation selects the stated packet profile, not all current PC80 firmware. Only protocol facts informed original code; no vendor source/bytecode, SDK, patient file or diagnostic binary is redistributed or executed.

Eighteen new focused tests cover request/CRC/splits/coalescing/corruption/caps, payloads/native extremes/ambiguous modes, explicit scale, raw result clocks, shared getters/EOF, metadata isolation, ownership, cancellation and uncertain cleanup. Strict browser/Node type consumers and actual browser-module-worker/authenticated HTTP proofs use synthetic host feeds. Independent Python table-oracle framing verifies256 CRC entries, 256 ACK vectors and all 65536 unsigned words across 2622 waveform packets/four chunk widths, checking262200 decoded samples. Previous full Viatom focused total:313 passing checks.

Remaining:other SCP layouts/compression/lead counts, other version/time/ACK/NAK/retry/handshake dialects, additional firmware and physical/platform acceptance. The [native continuous branch](VIATOM-PC80-NATIVE.md) now implements the selected INFO/serial/ACK/optional-heartbeat/explicit-clock workflow. Checkme routes are still queued within the active Viatom target. The vendor target and priority 2 remain in progress; physical/live-account acceptance stays priority 1, last.

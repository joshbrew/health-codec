# AOJ-20A temperature and history

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Common handle](#common-handle)
- [Native methods and packet formats](#native-methods-and-packet-formats)
- [Ownership, bounds and optional server](#ownership-bounds-and-optional-server)
- [Source, validation and remaining work](#source-validation-and-remaining-work)

</details>
<!-- end guide navigation -->

Import `health-codec/local/viatom/aoj20a`. Selected manufacturer SDK1.3.9 model18, label `AOJ-20A`, uses its own AA01/XOR protocol on FFE0/FFE2/FFE1. It is not an A5 BP/ECG alias. The independent codec reuses the canonical selected-device GATT/Capacitor facade, owned command lifecycle, O(1) queue, common pull/RPC and civil-calendar validation. The main package has no runtime dependencies or automatic native backend downloads.

## Common handle

```js
import { createHealthApi } from 'health-codec/api';
import {
  viatomAoj20aDevice,
  viatomAoj20aGatt,
} from 'health-codec/local/viatom/aoj20a';

const granted = await navigator.bluetooth.requestDevice({
  filters: [{ name: 'AOJ-20A' }],
  optionalServices: [viatomAoj20aGatt.service],
});
const options = {
  profile: 'aoj20a-sdk139-readonly',
  source: {
    targetUserId,
    connectionId: 'thermometer-session',
    deviceId: granted.id,
    transport: 'ble',
  },
  expectedDeviceId: granted.id,
  device: granted,
  // expectedVersionRaw: knownVersionByte, // optional independent pin, not a serial
};
const thermometer = createHealthApi({
  thermometer: viatomAoj20aDevice(
    { temperature: true, events: true, profile: true },
    options,
  ),
}).device('thermometer');
await thermometer.start({}); // D5 INFO only
try {
  const r = await thermometer.getTemperature(); // waits for a native live/error packet
  if (r.status === 'ok') {
    const data = r.data.temperature;
    if (data.kind === 'temperature')
      console.log(data.valueCelsius, data.mode);
    else console.log(data.codeRaw, data.reason); // explicit device report, no fabricated number
  }
} finally {
  await thermometer.disconnect();
}
```

The already granted BLE/Capacitor device must be disconnected and unleased; the adapter owns its new connection and disconnects it on close. Alternatively supply exactly one explicit `openLink(signal, fail)` provider returning the selected id and canonical byte-link interface. Source/settings are snapshotted before opening. No first-device scan or shared-link takeover occurs.

Selected literal getters have thorough native/common I/O hints. `getTemperature()` returns a discriminated `temperature` or `device-error` variant immediately when a packet arrives. Errors are ordinary source reports, not temperature numbers or transport failures. `getEvents()` selects device-error packets; `getProfile()` returns cached startup INFO without a request. All data getters share one exclusive cursor: they do not fan out, replay or separately retain packets for another getter. An events-only reader may skip temperature packets using the shared bounded discard policy. Native `.api.connection()` exposes the full typed supported interface. No heart-rate/PPG/ECG/sleep or mutation methods are invented.

## Native methods and packet formats

`createViatomAoj20a(options)` exposes `ready`, `metadata`, `getInfo`, `read`, `requestTemperature`, `readHistory`, `stats` and idempotent `close`. Startup subscribes and sends D5 only. The source SDK automatically writes the clock in its connection workflow; this adapter does not copy that behavior. D2 clock writes and D4 history deletion are not exposed.

Packets are `AA 01 command declaredLength payload XOR`, with XOR over byte 1 through the last payload byte, excluding AA and the checksum itself. They have no native request counter, serial or generic success/status field. Info uses command-specific reply matching and strict decoded content, without invented echo/status semantics. Unknown commands, invalid headers/checksums and malformed typed payloads fail the owned session.

| Native operation | Request | Response |
| --- | --- | --- |
| Startup / `getInfo()` | D5, empty | C5, minimum 3 INFO bytes; every extension byte preserved |
| Passive `read()` | None | Nonblocking FIFO C1 temperature or CE device-error reading, or null |
| `requestTemperature()` | D1, three zero bytes | Next C1 or CE admitted after the request is armed |
| `readHistory()` | D3, empty | C3 record prefixes8+ until C3 shorter than 8, matching the SDK termination branch |

The C1 payload is physically3 bytes and CE is physically1 byte even when their original header length differs. The decoder follows those two explicit source overrides and retains `declaredLength` unchanged. Other commands use the unsigned header length 0..255, maximum 260 total bytes. It handles arbitrary splits and bounded concatenation without scanning past corruption, clipping fields or repairing tails. Each notification is capped at 65536 bytes and 256 complete frames; scratch is 260 bytes and resets on close/failure.

### INFO

`ViatomAoj20aInfo` retains `raw`, `modeRaw`, typed mode or null, the complete `batteryByteRaw`, high-nibble `batteryLevelRaw`, low-nibble `batteryUnknownBits`, `versionRaw`, `sdkVersion` and `extension`. Documented battery levels1..10 map to 10..100%; other codes remain null. The SDK formats the decimal digits of a single unsigned version byte with dots:255 becomes `2.5.5`, not a BCD/semantic version guess.

The protocol exposes no native serial. Metadata states `identity: "selected-link-no-native-serial"`, literal model `AOJ-20A` and `sdkModelId: 18`. A granted link id does not attest physical hardware identity. Optional `expectedVersionRaw` is checked on startup and every explicit INFO refresh; changing it cannot silently retarget a session. Mode/battery vary and are not treated as immutable identity.

### Temperature and device errors

The C1 body contains unsigned BE16 temperature hundredths at 0..1 and mode at 2. `temperatureRaw`, precise `valueCelsius = raw/100`, `sdkValueCelsius` (the source Java float32 view), `unit: "degC"`, mode and all original bytes survive. No clamp, zero substitution, interpolation, display rounding or inferred validity marker is applied.

| Mode byte | Preserved source description |
| --- | --- |
| 1 | `adult-forehead` |
| 2 | `child-forehead` |
| 3 | `ear` |
| 4 | `object` |
| Other | null; numeric `modeRaw` retained |

CE retains every unsigned `codeRaw`, raw byte and a source-reported reason for E1..E5: ambient outside range, object below/above range, body below/above range. Other reasons remain null. These are device reports, not diagnoses inferred from measured values. Sensor errors do not automatically close the native session.

`ViatomAoj20aReading` includes source, monotonic received live/error index, typed data, full frame and final host receipt clock. `clockBasis: "host-receipt"` never claims acquisition UTC. Native packet index is not a sensor sample counter or loss estimate.

`requestTemperature()` is explicit; common setup/getters never send D1 automatically. It arms one new-result slot before the bounded write and accepts the next C1/CE without replaying a preexisting queued result. Because the source has no request counter, this does not attest causality between D1 and a simultaneously arriving physical measurement. Other packets continue into the bounded passive queue. A timeout/fault closes the session; a CE result returns its typed source report. Applications should invoke D1 only when they intend the vendor's temperature-request workflow; the adapter makes no stronger device-side-effect guarantee.

### Complete native history

```js
await thermometer.start({}); // reconnect after the previous example
try {
  const api = thermometer.api.connection();
  const history = await api.readHistory({
    maxRecords: 256,
    timeoutMs: 30000,
    onRecord: async (record, frame) => {
      // Await storage/backpressure. Callback snapshots cannot alter the returned history.
    },
  });
  for (const row of history.records)
    console.log(row.year, row.minute, row.valueCelsius);
} finally {
  await thermometer.disconnect();
}
```

The eight-byte C3 record prefix is unsigned record number, year-offset from 2000, month, day, hour, minute and BE16 temperature hundredths. `raw` and every byte after the prefix in `extension` survive. Native record numbers may wrap, repeat or arrive out of order; no deduplication or reordering occurs. Dates remain original civil fields with `calendarValid` from the shared Gregorian validator. History has no seconds or timezone, so no UTC timestamp or fabricated seconds field is returned. `clockBasis` is `device-civil-minute`; original C3 frame receipt times remain separate.

The native SDK completes a history list on C3 shorter than 8 bytes. This implementation follows that explicit branch, retains the entire original terminator in `end`, and reports `completion: "source-C3-terminator"`. It does not assume only an empty terminator, infer status meanings for its bytes, trust row-number order as a count, or claim an attested whole-device snapshot. `complete: true` means the selected native request reached that terminator. Missing completion, overflow, checksum corruption, callback failure, abort or deadline never returns partial success. The adapter never deletes records after retrieval.

History defaults 256 records, hard 4096, with one bounded queue of at most maxRecords+1 frames. The protocol's255-byte payload maximum bounds queued/history backing bytes as well; even extended records cannot create an unbounded download. Returned `records`, `frames`, original request and `end` preserve the complete transaction. Record callbacks are awaited, receive independent row/frame snapshots, and run under the shared stage deadline. Only one wake-up promise exists while waiting for further native history packets; incoming packets do not schedule a promise/job each. Live/error packets interleave into their own bounded queue without satisfying history completion.

## Ownership, bounds and optional server

The passive live queue defaults 32 packets/64 KiB, hard 4096 packets/4 MiB. It charges raw envelope, separate payload and decoded snapshot backing stores; overflow fails closed rather than overwriting an older reading. These limits exclude bounded INFO/history/callback objects and the single explicit temperature-request slot. `stats()` exposes received/queued/discarded packets and queued bytes. There is no automatic polling, timer while idle, prefetch, history replay or per-notification async processing.

Command/setup and awaited observer stage deadlines default 5000 ms/hard 300000 ms; history total defaults 30000 ms/hard 300000 ms; close defaults 2000 ms/hard 30000 ms; inter-write pause defaults 0/hard 1000 ms. All native operations share the canonical busy lease. Per-history abort and source abort close the owned session, wake internal readers, release retained queues, fence pending native work and report forced close honestly. `close()` reports discarded packets and `nativeAcquisitionStopped: false`; a disconnect does not establish measurement state.

The same definition can run in the optional [authenticated acquisition-worker server](../../api/SERVER.md). Use owner/device/origin allowlists. To expose history through an application request/response handle, bind `connection.readHistory()` to an explicit `pullDevice` route from `health-codec/api/local`; do not grant arbitrary raw commands. The worker test checks unauthenticated denial, live/info/error data and a complete history route with original typed bytes and source ownership. Browser imports download no Node, mobile or vendor backend.

## Source, validation and remaining work

Pinned manufacturer [LepuDemo AOJ-20A section](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#aoj-20a-bluetoothmodel_aoj20a), commit `c6b54051b44bf4cbc106d03477f252e7964a0b5c`; SDK1.3.9 AAR SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. Static model18 selector/helper → `doab.doaf`, GATT `doab.doag`, requests/XOR `doad.doaj`, frame/info/error/history/temperature `doad.doak` nested classes, unsigned big-endian word helper `doaj.doac`. Exact class hashes are in `viatom-coverage.json#sourcePins.aoj20a`. No SDK execution/install/redistribution or private signing/key inspection occurred.

Validation:19 new focused tests +51 related command/queue/ownership/GATT regressions, one new authenticated worker HTTP test +two worker regressions, strict positive/negative native/common hints, 131072 independent temperature/history scalar executions, 512 fixed-length header vectors and three exact request packets. All 65536 native temperature words, signed-vs-unsigned boundaries, unknown codes, source quirks, every short terminator length, extended rows, 4096-row burst, callbacks, busy/abort/deadline/close and source snapshots are covered.

AOJ-20A's selected read-only live/info/history baseline is implemented. Physical/current-firmware/mobile/recovery acceptance, stronger identity/request correlation, whole-device history snapshot attestation and unknown wire editions remain explicit limits. Clock/deletion/reset/configuration writes are outside this adapter. Group 14 remains in progress for the other home-vitals candidates; next AP-20/AP-20-WPS. Wellue remains13/15 model groups implemented, with physical/account acceptance deferred to priority 1, last.

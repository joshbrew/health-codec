# ER and monitor read-only configuration

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Small developer workflow](#small-developer-workflow)
- [Selected source layouts](#selected-source-layouts)
- [Bounds, transport and backend binding](#bounds-transport-and-backend-binding)
- [Finite group13 read-only audit](#finite-group13-read-only-audit)
- [Pinned source and verification](#pinned-source-and-verification)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/ecg-models` exports the pure `decodeViatomEcgConfig` / `decodeViatomMonitorMode` codecs and the existing selected native/common factories. The brand aggregate exports the same public functions. There is one configuration parser, one ECG request/lifetime engine and one common projection. No backend, vendor SDK, settings write, implicit query or host filter is added.

## Small developer workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomEcgModelDevice } from 'health-codec/local/viatom/ecg-models';

const board = createHealthApi({
  board: viatomEcgModelDevice(
    { ecg: true, profile: true },
    {
      profile: 'ecg-models-sdk139-readonly',
      model: 'ER1',
      source,
      expectedDeviceId: granted.id,
      device: granted,
      expectedSerial: knownSerial,
      expectedBranch: knownEightByteBranch,
      expectedFirmware: knownFirmwareTuple,
    },
  ),
}).device('board');
await board.start({}); // pinned INFO only
try {
  const config = await board.api.connection().getConfig();
  config.data.vibration; // boolean, ER1-specific hint
  config.data.threshold1; // number | null; never an invented zero default
  config.payload; // original unedited configuration payload
  config.raw; // complete original native wire frame
  const reading = await board.getEcg();
} finally {
  await board.disconnect();
}
```

The same typed `getConfig()` lives on `createViatomEcg({ family, ... })` and `createViatomEcgModel({ model, ... })`. Literal family/model selections determine the configuration type: ER1 exposes vibration/thresholds, ER2 exposes sound/motion fields, and ER3/Lepod expose branding fields. Incompatible fields fail TypeScript checks. Modern `getMode()` remains available only for ER3/Lepod. `.api.connection()` provides native methods; there are no duplicate raw/parsed configuration getter names or `.specific` alias.

The configuration result extends the original `ViatomFrame` with `data`, selected `source`, a host receipt `clock` and `clockBasis: "host-receipt"`. Original `family`, `command`, `sequence`, `status`, `payload`, `raw` and `receivedTimeMs` survive. Decoded `data.raw` is an independent owned payload snapshot; reserved/extension views share that snapshot. No configuration history is retained. Treat returned buffers as read-only. Native `getConfig`/`getMode` do not advance the successful ECG/axis data index, poll in the background or change device state. Cached common `getProfile()` does not secretly query configuration.

## Selected source layouts

| Family | Configuration request | Typed response |
| --- | --- | --- |
| ER1 | 00, empty body | Flags byte 0, vibration bit0. Only an exact3-byte payload carries unsigned threshold1 at 1 and threshold2 at 2 |
| ER2 | 00, empty body | Flags byte 0, sound bit0. Only an exact5-byte payload carries signed Java vector byte 1, signed motion-count byte 2 and unsigned LE16 motion-window word3..4 |
| ER3 | 09, empty body | Minimum 2 bytes: low-bit `isEuroStandard` at 0, unsigned `logo` at 1; every remaining byte preserved |
| Lepod | 09, empty body | Same selected two-field configuration contract as ER3, with distinct family/model identity |
| ER3/Lepod filter mode | 00, empty body | Separate unsigned LE1..4-byte code. Known0/1/2 descriptions below; all other codes preserved |

All configuration data retains `flagsRaw`, `unknownFlags` (bits 1..7), `raw` and literal `family`. No clamp, sentinel replacement, flag-bit deletion or assumed clinical unit occurs. Source-specific details:

- ER1 `vibration` follows bit0. `thresholdsPresent` is true only for exactly 3 bytes. Then `threshold1/threshold2` are unsigned bytes; otherwise they are null. A one-byte layout is `switch-only`; other lengths are `unrecognized-extension`, with all bytes after the flag in `extension`. The source SDK leaves Java integer defaults at zero for those other lengths; this codec distinguishes absent settings. `thresholdUnit` stays null. The public guide describes ten-second/two-second vibration intervals, which do not establish the threshold's measurement unit.
- ER2 `soundOn` follows bit0. `motionSettingsPresent` is true only for exactly 5 bytes. `vector` and `motionCount` preserve the SDK's signed Java-byte values−128..127, while `motionWindows` is unsigned 0..65535. All three are null on other length editions; unrecognized extension bytes remain available. These are device settings, not a decoded physical motion/vector stream or a sampling clock.
- ER3/Lepod `isEuroStandard` is the SDK's lead/branding convention flag. It does not establish regulatory certification. `logo` remains the exact unsigned selection without invented names. `reserved` preserves every byte after the first two, including the 18-byte reserved tail used by the SDK serializer when present. The receiving parser only requires those first two fields; no exact20-byte reply is invented.

`getMode()` keeps its existing `family`, unsigned `mode` and original native frame in `raw`, and adds `documentedMode`, `documentedPassbandHz`, selected source and host receipt clock. The pure decoder's `raw` is its owned payload. These source descriptions do not apply any host filtering or assert measured frequency response:

| Native mode | documentedMode | documentedPassbandHz |
| --- | --- | --- |
| 0 | `monitoring` | `[0.5, 40]` |
| 1 | `surgical` | `[1, 20]` |
| 2 | `st` | `[0.05, 40]` |
| Other | null | null |

The pinned modern SDK distinguishes branding09 and filter mode 00. An older README describes ER3 `getConfig` as a mode query; this implementation follows the pinned1.3.9 builders/dispatcher and retains two distinct native operations. It never falls back between commands or reinterprets branding as mode.

## Bounds, transport and backend binding

Pure configuration decoding defaults to 8192 bytes, hard 65535, checked before the owned snapshot. The native decoder additionally enforces the session's selected payload limit. ER1/ER2 require at least 1 byte and modern branding requires at least 2. Mode decoding permits exactly 1..4 bytes. Wrong families/view types, shared buffers, insufficient headers and oversized inputs reject. Unknown extension editions remain opaque except for the established flag bit.

Native requests reuse the existing selected GATT/Capacitor or explicit host byte-link connection, pinned INFO identity, A5/CRC, response matching/status, busy lease, abort/deadlines and close. Malformed configuration cannot return partial settings. A failed request closes the same owned session. There is no first-device discovery, SDK execution, implicit download, clock write, settings restore, reset or automatic acquisition control. Native errors remain sanitized. The complete original reply remains available to a successfully authorized caller.

An application can explicitly bind a native query to its own backend route through `pullDevice` from `health-codec/api/local`:

```js
import { pullDevice } from 'health-codec/api/local';
import { createViatomEcgModel } from 'health-codec/local/viatom/ecg-models';

const device = pullDevice({
  id: 'reviewed-ecg-configuration',
  transport: 'ble',
  connect: (_input, signal) => createViatomEcgModel({ ...options, signal }),
  routes: {
    profile: {
      read: (connection) => connection.getConfig(),
      select: (packet) => packet,
    },
  },
});
```

This is an explicit application profile route, not an implicit change to the stock model factory. The optional [authenticated acquisition-worker server](../../../api/SERVER.md) can host it with owner/device/origin allowlists. Raw frame/payload/reserved arrays, signed fields and receipt provenance survive HTTP/socket wire encoding. Generic remote clients do not receive arbitrary native command access.

## Finite group13 read-only audit

All 23 selected configuration helpers agree with the existing model table: nine ER1, nine ER2, three modern ER3 and two Lepod policies. Modern mode helpers agree for all five ER3/Lepod models. These are source-selected policies, not23 physical acceptance claims.

| Read-only boundary | Result |
| --- | --- |
| ER1 INFO, combined live ECG/parameters, F1/F2–F4 files, config00 and axis09 | Implemented through the existing selected model/common/native factories |
| ER2 INFO, combined live ECG/parameters, F1/F2–F4 files and config00 | Implemented; native configuration signed-byte quirks preserved |
| Modern ER3/Lepod INFO, combined multichannel/parameter payloads, mode 00, config09 and known-name opaque files | Implemented for selected pinned profiles; waveform decode/compression policy remains explicit |
| ER1 standalone01/02 and Lepod standalone02 response branches | Source parser/debug branches do not establish an additional public request helper; existing combined live data retains their selected fields. No invented independent getters |
| Modern ER3/Lepod listing | Inspected SDK public list implementation is a no-op; no F1 listing inferred |
| Pulsebit/HHM4 | Selected native-file/list/recording and finite common baseline implemented separately; no live profile inferred from no-op SDK helpers |
| ECN110 | Separate selected demand, bounded 06/08 push and explicit acknowledged realtime/collection controls implemented; see [ECN guide](../VIATOM-ECN.md) |
| Station34, ER1-SP210, INT_ER2228 | Public-helper admission/registry gaps remain explicit; no guessed model aliases |

This closes the selected additional human ECG/monitor group 13 baseline. Other firmware/radio/recording-body editions, unknown scale/integrity/control contracts and physical/mobile/sustained-recovery acceptance remain stated limits. These are not claims of whole-vendor, clinical or physical completeness. The next numbered Wellue model group is 14: additional human thermometer/glucose/multiparameter candidates, AOJ-20A selected baseline is now implemented, with AP-20/AP-20-WPS next. Wellue is 13/15 model groups implemented; priority 2 remains active.

## Pinned source and verification

Manufacturer [LepuDemo](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c), commit `c6b54051b44bf4cbc106d03477f252e7964a0b5c`; SDK1.3.9 AAR SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. Static public/protocol flow: `BleServiceHelper` → `doab.docd`/`docf`/`doch`/`doef`; ER1 config builder `ifbf.doah`/parser `doad.O`; ER2 `ifbn.doaf`/`doad.F`; monitor builders `ifch`/`ifga`, branding parser `doae.docn`. Exact class hashes and helper IDs are recorded in `viatom-coverage.json#sourcePins.ecgConfigAudit`. No SDK was executed, installed or redistributed; no private signing/key material was inspected.

Validation:11 new focused tests +131 affected ECG/monitor/BP2/ECN tests, one new four-family authenticated acquisition-worker HTTP test +two worker regressions, strict positive/negative native/common/model field hints, and 262144 independent Python struct/scalar executions. The tests cover all 23 model selectors, signed byte/u16 ranges, full flag/logo combinations, presence vs SDK defaults, unknown modes/extensions, raw snapshots, exact GATT, source identity, host clocks, busy/abort/close and no implicit reads/writes. Physical/current-firmware acceptance remains priority 1, last.

# ER1 axis data and additional ECG model selections

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact workflow](#compact-workflow)
- [Exact native payload and output hints](#exact-native-payload-and-output-hints)
- [Shared lifecycle and worker access](#shared-lifecycle-and-worker-access)
- [Pinned registry audit and remaining work](#pinned-registry-audit-and-remaining-work)

</details>
<!-- end guide navigation -->

Import `health-codec/local/viatom/ecg-models` (or its canonical re-exports from `health-codec/local/viatom`). The selected ER1 protocol now exposes native `getAxis()` and the familiar common `getAccelerometer()` handle. Both use the existing owned demand session; no new transport/backend, automatic polling task or SDK is introduced.

Six additional exact SDK policies expand the shared ECG table from 17 to 23. They retain the same independently pinned serial/branch/firmware workflow and family-specific native/common hints described in [ECG model setup](VIATOM-ECG-MODELS.md).

| Exact model | SDK selector | Selected family |
| --- | --- | --- |
| LEPU ER1 | 184 | er1 |
| CMTouch | 165 | er2 |
| LEPU-ER2 | 168 | er2 |
| EZY-HB-01 | 229 | er2 |
| M12 | 152 | er3 |
| M5 | 176 | er3 |

These are declared SDK selections with exact source spelling, not additional aliases or native product IDs decoded from INFO. Required independently known serial/eight-byte branch/displayed firmware pins still identify the selected link/profile. A shared dispatcher does not establish every shipping firmware edition or physical acceptance.

## Compact workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomEcgModelDevice } from 'health-codec/local/viatom/ecg-models';

// nativeOptions contains the reviewed ECG-model profile,selected device/link,
// source and exact serial/branch/firmware pins. Model remains literal in hints.
const board = createHealthApi({
  board: viatomEcgModelDevice(
    { ecg: true, accelerometer: true, profile: true },
    { ...nativeOptions, model: 'LEPU ER1' },
  ),
}).device('board');
await board.start({}); // INFO only
const axis = await board.getAccelerometer(); // one09/empty request
const ecg = await board.getEcg(); // next03/7D request
const nativeAxis = await board.api.connection().getAxis(); // same session/lease
await board.disconnect();
```

Every selected ER1 model admits this explicit axis contract: ER1, VBeat, HHM1, ER1S, ER1-S, ER1-H, ER1-W, ER1-L and LEPU ER1. ER2, ER3 and Lepod model handles do not expose `getAxis()` or accept an accelerometer mapping. TypeScript rejects an incompatible selection and runtime mapping validation repeats the restriction. The generic explicit `createViatomEcg({family:'er1', ...})` / `viatomEcgDevice` APIs use the same implementation and type narrowing.

## Exact native payload and output hints

ER1 command 09 with an empty body requests the selected RT_AXIS response. The existing A5 envelope/CRC/status-one/counter/session policy remains authoritative. Startup does not send this command; each native/common axis call is one deliberate demand request. Other protocol families' command 09 configuration operations are unchanged.

The pure `decodeViatomEr1Axis(Uint8Array)` decoder returns `ViatomEr1Axis`. It uses one bounded owned payload and an `Int16Array`; no per-word objects or history are retained. The exact body is 18-byte header plus 2×the count at byte 17, maximum 528 bytes /255 stored words. Partial words, tails, oversized buffers, other view types and SharedArrayBuffer reject. Count 0 is a valid empty native response whose header is retained by `getAxis()`. Common axis getters use the canonical idle backoff on an empty response before requesting real words, with cancellation/deadline cleanup; they do not emit empty sample batches in a tight loop.

| Field | Expected I/O and meaning |
| --- | --- |
| `values` | Full signed LE16 `Int16Array` source words, including−32768/−1/0/32767; no sentinel substitution |
| `samplingRateRaw` | Unsigned source header byte 0, preserved exactly. No independent Hz/unit/clock interpretation established |
| `samplingNum` | Unsigned native word count at 17 |
| `header`, `reserved` | Original18-byte header and 16 uninterpreted bytes at 1..16 |
| `raw` | Complete exact original payload, independent of caller mutation |
| `unit`, `validity` | `native-count`, `not-specified`; no gain or clinical validity inferred |
| `organization`, `axisOrder` | `flat-axis-words`, `null`; the source does not establish XYZ/channel interleaving or vector count |
| `sampleRateHz` | `null`; the original rate byte remains separately accessible |

The common result is `{status:'ok', data:{accelerometer:axis}, raw:reading}`. `ViatomEr1AxisReading` / native `getAxis()` include `kind:'ecg-axis'`, literal family `er1`, original payload data, full native frame, selected source, demand index and final host receipt clock. Original header/count/status/counter/bytes survive without resampling, filtering, deinterleaving or calibrated acceleration guesses.

ECG and axis demands share a successful data-poll counter and the same busy lease. Native `read()` then `getAxis()` produce indices0 and 1; cached profile reads or explicit INFO/config queries do not consume a data index. `stats().polls` now counts successful ECG **and** axis data demands. This is not a sensor sample counter, packet-loss estimate or continuity guarantee. Every returned word belongs to the exact response; no sample-index-to-UTC timeline is invented.

The parent ECG metadata's125 Hz nominal ECG field does not describe the axis payload. Axis source cadence remains unestablished. Code needing a physical XYZ/calibration/time mapping must supply an independently established device/firmware contract while retaining the raw fields.

## Shared lifecycle and worker access

The shared ECG client owns INFO identity checks, exact selected GATT/host link, one outstanding request, native counters/status/CRC, payload cap, abort, deadline and close. Axis/ECG/control requests cannot run concurrently. Malformed axis data cannot yield partial samples. Clean/forced close semantics remain the existing native receipt; closing transport does not stop an on-device recording. No backend or native library downloads occur on import.

Common sources retain the selected `source.targetUserId`; device family/model metadata does not establish person identity or sharing permission. The same definitions can run in the optional `health-codec-node/server` acquisition worker and authenticated HTTP/socket surface. Configure owner/device allowlists in the host. Signed arrays, raw frame/header/count/rate/order provenance, concrete model IDs and host receipt clocks survive RPC. Default browser consumption remains dependency-free.

## Pinned registry audit and remaining work

Readonly source evidence is pinned to [manufacturer LepuDemo](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c), SDK1.3.9 archive SHA-256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `Bluetooth` constants/labels and registry `doa.doac` select the six models above into existing `doab.docd` / `docf` / `doch` dispatchers. Public helper INFO dispatch agrees for all six. ER1 `er1GetRtAxis` reaches `docd.docj`, request builder `doad.ifbf.doaf` sends09/empty, and `doad.ifbj` reads rate 0/count 17/signed words18+. Class hashes and audit records are in `viatom-coverage.json#sourcePins.ecgAxisAndModels` and `ecgAxisAndModels.registryAudit`. The SDK is not executed, installed or redistributed; private key/signing material is not inspected.

| Audited boundary | Disposition |
| --- | --- |
| 23 selected ER1/ER2/ER3/Lepod policies | Implemented with exact model/family/native/common hints |
| Station34 | Registry maps to ER1, but the inspected public ER1 INFO/axis helpers omit this label. No selected Station data profile claimed |
| ER1-SP210, INT_ER2228 | Constants exist; inspected registry selects its unimplemented/default branch. No inferred ER1/ER2 alias |
| ECN110 | Separate registry/command/data protocol. Selected demand/push/control implemented separately; see [ECN](../VIATOM-ECN.md) |
| Further readonly config/extra-data/recording editions | Selected readonly audit complete; see [configuration audit](VIATOM-ECG-CONFIG.md). Other controls, body/integrity/firmware and physical limits stay explicit |

Validation:13 new checks plus 81 affected ECG/model/monitor/BP2 regressions; one six-model authenticated acquisition-worker HTTP check plus two existing worker regressions; strict positive/negative device/getter/native hints. All 23 selectors pass exact GATT/model/data checks; all nine selected ER1 models pass native axis demand checks. Independent Python vectors verify all 65,536 signed words in 258 bounded native payloads. Source/header snapshots, zero count, strict tails, wrong-family rejection, shared busy/cancel/close and mixed ECG/axis indices are covered.

The shared-label/axis increment is complete. Group 13 selected baseline is now complete, including ECN and the readonly configuration audit. Wellue is 13/15 model groups implemented; next group 14 additional home vitals. Physical/current-firmware/platform/account acceptance stays priority 1, last.

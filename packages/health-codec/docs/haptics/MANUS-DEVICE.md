# MANUS common JavaScript data workflow

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal application workflow](#minimal-application-workflow)
- [Common methods and native access](#common-methods-and-native-access)
- [Host contract and setup mapping](#host-contract-and-setup-mapping)
- [Validation,budgets and cleanup](#validationbudgets-and-cleanup)
- [Completion](#completion)

</details>
<!-- end guide navigation -->

Priority 10, MANUS source stages1–4 are implemented. The selected common **data bridge** is implemented. The [native finite haptic owner](MANUS-HAPTICS.md) is implemented; the [JavaScript command bridge](MANUS-COMMANDS.md) is implemented and the [stock native gateway](MANUS-GATEWAY.md) is implemented; the selected MANUS source baseline is complete. SDK/runtime/model/firmware/OS/license acceptance stays priority 1, last.

## Minimal application workflow

```ts
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { manusDevice } from 'health-codec/local/manus';
import type { ManusHost } from 'health-codec/local/manus';

// An app-owned bridge to the separate health-codec-manus native Service.
// This import does not install/start a native gateway or vendor SDK.
declare const host: ManusHost;
const api = createHealthApi({
  hands: manusDevice({ host, expectedSdkVersion: '3.2.1' }),
});
const hands = await api.device('hands').start({
  gloves: [{ id: 42, familyType: 9, side: 1 }], // your exact discovered glove identity
});
const reading = await hands.getActivity({ stream: 'rawDevices' });
if (reading.status === 'ok') {
  console.log(reading.data.activity); // selected glove data,discriminated by stream
  console.log(reading.raw); // complete owned native source DTO
}
await consumeHealthStream(hands.stream('activity'), async (reading) => {
  // Await storage/app work here;no next read is issued until this completes.
  // Return false to stop this consumer without disconnecting acquisition.
});
await api.close();
```

The identity above is a fixture example, not model discovery or permission. Supply your actual native glove ID, family enum and left1/right2 side. Several selected gloves share this one native context and reader; use one `gloves` list rather than opening the SDK separately for each hand. Selection is application-side projection, not a privacy boundary:the host must authorize the entire native endpoint's raw data.

`manusDevice` construction validates configuration and creates no worker, SDK, transport, poll or timer. `start` enters the host's explicit startup flow, checks its reported exact SDK version and nonzero session ID, then waits for the first checked landscape to match every requested glove. Missing/excluded/mismatched gloves reject startup. No endpoint or first glove is selected automatically. Unknown numeric SDK enum values remain representable; they are not inferred capabilities.

## Common methods and native access

| Handle | Data and ownership |
| --- | --- |
| `getProfile()` | Checked connection, configured streams and selected native glove profiles from the latest consumed landscape. Cached, not a freshness/live-capability probe. |
| `getDevices()` | Selected native glove profiles; full endpoint landscape remains in raw. No hidden SDK polling. |
| `getActivity({stream?,gloveId?})` | Next matching callback for one/all selected gloves. `data.activity` is discriminated by stream; raw retains the whole source record, including unselected entries and native extensions. |
| `stream('activity',request?)` | Same source-paced records with demand-driven iteration. No prefetch, timer cadence or fabricated combined sensor snapshot. |
| `.api.readNative(signal?)` | Next full checked native record and owned raw DTO from any registered callback family. User gestures, retargeted skeletons, tracker/log/system data remain accessible. |
| `.api.native` | Exact inferred application-supplied native API object. This trusted escape hatch retains host-specific tools and policy; it is not executable remote code or a second SDK owner. |
| `.api.connection()` | Current checked native connection metadata. |
| `.api.stats()` | Inspected/selection-skipped records, last sequence, read/closed state. Contains no source payload or identity. |
| `.api.lastCloseResult` | Checked native cleanup receipt or explicit unconfirmed reason. Forced/native status codes are preserved. |

Activity has four native variants: `ergonomics`, `rawDevices`, `rawSkeletons`, `gestures`. Ergonomics retains all 40 native ordered positions and the original publish clock; raw transforms/skeletons retain node identity, quaternion fields, scale and initialization-dependent axes. Gesture chunks retain all native counts/probabilities. Only `isUserID:false` ergonomics/gesture rows are attributed to glove IDs; user IDs are not silently treated as glove IDs. Retargeted skeletons and trackers have no automatic glove mapping, so remain on the native surface. No accelerometer, PPG, sleep or other unsupported getter is synthesized from transforms.

One consumer may read the native queue at a time. Concurrent activity/native reads reject `busy` without entering another native read. Use a single consumer and your own fanout when several downstream applications need the same records. Slower consumers do not cause a JavaScript polling queue; the native source still owns its bounded queue and exposes overflow as terminal failure. Selection intentionally scans unselected callback records; the counter and configured maximum make that explicit. `readNative` and activity are alternatives over the same source, not independent replay cursors.

## Host contract and setup mapping

Implement the exported `ManusHost<YourNativeApi>` using your application's authenticated IPC, HTTP/socket or addon transport:

| Host method | Native mapping |
| --- | --- |
| `open(signal)` | Explicitly configured `Service.initialize()` then pinned `Service.connect(...)`; return `{connection,streams}`. Streams are the actual configured callback list, including landscape and at least one glove activity family. Remote/Integrated mode, coordinate system, auto-user-assignment, host policy and SDK build string belong in host configuration. |
| `read(signal)` | Exactly one `RecordQueue.read(...)`, on a separate reader/transport worker. Decode the existing canonical `health-codec/rpc/wire` DTO and return it. Do not filter/reorder/reset sequence, turn source failures into EOF, or block the SDK-control worker for a consumer wait. |
| `close()` | Reserved terminal `Service.close()` lane, even after failed startup or a blocked reader. Return the actual native `Closed` receipt. Host/process supervision remains responsible if the parent disappears. |
| `signal` | Optional lifetime/transport-loss AbortSignal; aborting it initiates cleanup even while the consumer is idle. |
| `api` | App-owned native functions/types. Preserve the native owner's callback/lifetime/exclusivity rules when using them. |

See [the native owner](MANUS-NATIVE.md) and [C++ build/setup](../../../health-codec-manus/README.md). Core ships no native loader, SDK binary, Node addon or turnkey server. The host interface is independently implementable; the browser cannot load the C++ SDK directly. The existing wire format preserves uint64 bigint, float NaN/infinities/signed zero and binary log bytes. There is one canonical format, no earlier/native framing alternative.

## Validation,budgets and cleanup

`decodeManusNativeRecord` validates all 11 callback families. One bounded own-data snapshot covers the entire envelope, all chunks and unknown fields. It reuses the authoritative SDK field projection rather than recopying every nested struct. Inter-record counts, unique native identities, node counts, gesture chunk totals/identity/order and byte lengths are checked before data returns. Native struct semantics stay in the [data guide](MANUS.md). Raw and known log bytes have separate owned storage; unknown fields and full source data remain accessible without running getters or coercion. Logical byte/value bounds describe payload accounting, not total heap use.

The common workflow rejects replay/gaps in the native queue sequence. New landscapes update battery/status metadata, while glove removal, exclusion, side/family/dongle/net-device reassignment or firmware/hardware identity drift terminate the selected lifetime. This is software attribution, not authenticated patient/device ownership. Cached profiles only reflect consumed source records.

| Option | Default | Maximum |
| --- | --- | --- |
| requestTimeoutMs | 30000 | 300000 |
| closeTimeoutMs | 5000 | 30000 |
| maxSkippedRecords | 256 | 65536 |
| maxBytes/maxValues/maxDepth | 4 MiB/100000/32 | 16 MiB/1000000/64 |

One request budget covers the whole startup/read scan, not a fresh timeout per ignored frame. Clean EOF ends a stream and initiates cleanup once. Source/schema/identity failures, cancellation or an in-flight deadline end this bridge lifetime and initiate bounded cleanup; late results are observed but never delivered/replayed. Invalid requests and pre-aborted calls are inert. A cleanup timeout/rejection/malformed receipt remains explicitly unconfirmed. A reported native `forced:true` receipt stays reported and forced; it is not rewritten into success.

One host object permits one SDK startup attempt, including failed attempts, matching the native SDK's untagged callback constraint. A new wrapper object does not make a reused native context valid:use the native owner's one-lifetime gate and a fresh supervised process when required. JavaScript cancellation/deadlines cannot preempt a blocked vendor function. Source receipts never prove physical stopping or runtime/hardware acceptance.

## Completion

- ✅ Stage 1 SDK contracts and bounded snapshots.
- ✅ Stage 2 optional native acquisition owner.
- Stage 3 implemented:✅ selected common JavaScript data/native record bridge;✅ native finite haptic ownership/receipts;✅ JavaScript output commands;✅ stock native gateway.
- ✅ Stage 4 source/ownership/server/browser/package review.

Development checks: `check-manus-device.mjs --tests`, `check-manus.mjs --tests` / `--bundles`, `check-manus-installed.mjs`, and `check-manus-native.mjs` with existing pinned headers. Native checks use simulated SDK dispatch; the offline core-only proof runs the common workflow in both direct Node and a real module worker. These do not execute a real vendor runtime or hardware.

# MANUS glove setup

[All packages](../README.md) · [Device API](../health-codec/docs/api/API.md) · [Setup guide](../health-codec/src/integrations/manus/README.md) · [MANUS SDK documentation](https://docs.manus-meta.com/)

Use this C++17 code to read glove data with the MANUS SDK 3.2.1 and [health-codec](../health-codec/docs/haptics/MANUS.md). No vendor header, implementation, SDK library, binary, Node addon or backend is included or downloaded. This package is separate from the core data tools. Native/runtime/model/firmware/platform acceptance remains pending; the actual binding is checked with pinned real headers and a simulated SDK.

## Build only what you use

The generic owner and canonical wire writer need the C++ standard library and Threads:

~~~sh
cmake -S packages/health-codec-manus -B build/manus
cmake --build build/manus --config Release
~~~

Opt into your own authorized SDK explicitly:

~~~sh
cmake -S packages/health-codec-manus -B build/manus-sdk \
  -DHEALTH_CODEC_MANUS_WITH_SDK=ON \
  -DHEALTH_CODEC_MANUS_INCLUDE_DIR=/your/sdk/include \
  -DHEALTH_CODEC_MANUS_LIBRARY=/your/platform/ManusSDK-library
cmake --build build/manus-sdk --config Release
~~~

Link `health_codec_manus_sdk` from your application. It includes `health_codec_manus_binding` and `health_codec_manus_owner`. The SDK/platform library and its dependencies remain your deployment responsibility; the build does not fetch them. `HEALTH_CODEC_MANUS_TESTS=ON` builds simulated checks using existing headers and no vendor runtime. See the core `check-manus-native.mjs` harness for the complete per-process scenario run.

## Start one explicit context

~~~cpp
#include <health_codec_manus/sdk_backend.hpp>
#include <health_codec_manus/wire.hpp>
using namespace health_codec_manus;

SdkOptions options;
options.exclusiveSdk = true;
options.endpointRawAccess = true;
options.expectedSdkVersion = "3.2.1"; // exact SDK-reported build string
options.coordinates = Vuh{3, 6, 2, 1.0f}; // explicit SDK view/up/handedness/scale
options.useWorldCoordinates = true;
options.allowedHosts = {{"your-reported-host", "127.0.0.1"}};
options.streams = {Stream::landscape, Stream::ergonomics};

auto records = std::make_shared<RecordQueue>(QueueLimits{});
auto backend = std::make_shared<SdkBackend>(linkedSdkApi(), options, records);
Service owner(backend, records);
owner.initialize().get();
auto hosts = owner.discover(1, true).get(); // loopback only;no auto-selection
// Choose a specific authorized result,matching allowedHosts:
auto connection = owner.connect(chosenHost).get();
auto frame = records->read(Clock::now() + std::chrono::seconds(2));
if (frame) {
  auto wire = encodeHealthWire(recordValue(std::move(*frame)));
  // Send wire over your application's authenticated HTTP/socket/IPC channel.
}
auto receipt = owner.close().get();
~~~

Construction of the queue/backend is inert; constructing Service starts its one owner thread. Native initialization and connection are separate explicit operations. No host is selected from a discovery list automatically. `chosenHost` above is an application-selected Host, not an untrusted remote request. Remote connections must exactly match an allowed hostName/IP pair; empty address components are intentional SDK wildcards and at least one address must be pinned. The connect callback must match every nonempty pinned component. Discovered metadata cannot override version verification. Core compatibility, the exact SDK-reported version string and nonzero SDK session ID are checked before data callbacks are released.

Integrated mode uses `options.mode = Mode::integrated`, an empty allowedHosts list, and an explicit `options.autoUserAssignment = false` or `true`. Call `owner.connect(std::nullopt)` to address that owned in-process SDK context. Optional settings/log locations are host-provided paths; assignment is read back after setting it. Remote mode rejects these Integrated-only settings. Neither mode performs pairing, calibration, firmware/license writes or positive haptics automatically. The SDK itself can have documented startup/settings effects when the application explicitly initializes it.

## Callback data and native access

| Stream | Owned payload |
| --- | --- |
| connected | Complete native ManusHost; connection intent event, not readiness/feature/physical confirmation |
| disconnected | Terminal source loss; the copied native host is retained in close.lastDisconnect |
| log | SDK severity, explicit byte length and owned bytes; NUL/non-UTF8 bytes retained |
| landscape | Complete active Landscape fields; optional callback-local gesture-name dictionary |
| ergonomics | Full ErgonomicsStream, including 40 indexed values, user/glove flag and native clock |
| system | Full SystemMessage |
| trackers | Header plus all announced TrackerData records |
| skeletons | Header, per-skeleton native info and all node transforms |
| rawSkeletons | Raw glove identity/info and nodes; optional callback-local NodeInfo metadata |
| rawDevices | Header plus full native device quaternion and active sensor transforms |
| gestures | Header, source callback index and every native chunk, including user-owned sets |

Only requested data callbacks are registered. Connect/disconnect callbacks are always managed by the owner. An SDK log callback is always registered to drain diagnostics privately; logs are copied/forwarded only when explicitly selected. Initial SDK diagnostics before that registration remain the application's stdout/stderr/file policy. There is no implicit logging of payloads or patient/device metadata. Before compatibility/connection readiness, data records are skipped and counted in `SdkStats.preReadySkipped` instead of being attributed to the selected context.

Transient callback pointers never escape. The binding fetches indexed tracker/skeleton/raw-device/gesture results on the originating native callback thread, then emits independent named-field Value trees. Skeleton node counts, gesture totals/chunk identity and every SDK return code are checked. Missing chunks, identity/count drift, zero-progress partial gestures, getter errors and malformed strings fail visibly. There is no silent partial sensor record. Native publish times, all 40 ergonomics positions, quaternions, scale, license/seat metadata and SDK enum/status fields are preserved. No packet format, physical unit, axis conversion, missing sensor value or percent rescaling is invented.

`includeGestureNames` and `includeRawNodeInfo` are explicit options because those extra getters have a cost. Raw node-info counts/IDs remain separate from transform nodes; no positional correspondence is fabricated. Fixed SDK arrays keep their complete native order; counted arrays copy only active elements. Native inactive padding is not sensor data and is not exported as opaque ABI memory. All 103 structs have checked named-field visitors. SDK/header/source hashes and core DTO parity are recorded in the source manifests.

`onOwner(fn)` supports trusted application extensions on the same SDK-control worker. Cast Backend to SdkBackend and use its `api()` for all 135 exact native function pointers/types. Check pointer availability and the supplied Guard before every SDK operation. This is local C++ code, not executable RPC input or a blanket remote permission. Do not retain callback/native pointers outside their lifetime, replace the owner's callbacks, reinitialize/shut down its SDK behind the owner, or bypass managed finite-output ownership using raw calls. Ordinary extensions reject busy while managed output is active. The full optional `linkedSdkApi()` binds the application's native SDK; custom bindings may leave unused entries null. Native SDK types and detailed vendor function hints come from the application's SDK headers. The common JavaScript data bridge is available from health-codec/local/manus; see ../health-codec/MANUS-DEVICE.md. Native finite haptic commands are implemented with an explicit host policy; see [the finite owner guide](../health-codec/docs/haptics/MANUS-HAPTICS.md). The [JavaScript command bridge](../health-codec/docs/haptics/MANUS-COMMANDS.md) is implemented, including explicit ingress intents. The stock Node/native gateway and final stage 4 source review are implemented; real runtime/hardware acceptance remains separate.

## Scheduling,bounds and cleanup

Service has 64 queued ordinary jobs by default, configurable 1..256, plus at most one executing job. Calls carry a monotonic expiry, maximum 5 minutes. Reentrant jobs reject busy instead of deadlocking. A cancelled/expired job that has not entered the SDK is skipped without poisoning a healthy context. Cancellation/deadline after entry is terminal so a late operation cannot silently become a successful connection. `close()` has a reserved terminal lane and wakes connection/record waits immediately; it never waits for ordinary queue capacity. An atomic per-job token is checked at guard points; use close for immediate session-wide cancellation. The SDK's own blocking functions cannot be safely preempted by this library.

The default RecordQueue holds256 records/16 MiB, with a2 MiB/100000-value budget per callback. Configurable limits are records1..16384, total logical bytes up to 128 MiB, frame logical bytes 1 KiB..16 MiB and frame values1..1000000. Strings/counts/native temporary arrays are charged before allocation where applicable. Logical budgets are not a measurement of allocator overhead or the SDK's memory. At most one collector per selected stream runs at once; overlapping callbacks for the same transient source fail rather than combine two snapshots. Different streams can collect concurrently, so up to 11 per-frame transient budgets are separate from the queue. Move-based handoff avoids another full sensor-tree copy when wrapping/encoding an owned record.

Native callbacks never await application callbacks or consumer credit. Overflow is terminal and visible; frames are not silently coalesced, dropped or overwritten. Read waits happen on the caller's thread, with one consumer at a time. Clean close returns EOF and counts discarded queued frames. Source failures clear queued partial/stale data and throw. Consumer-side read timeout alone does not reconfigure or reconnect the SDK. There is no periodic poll while idle. Blocking native discovery belongs on this worker, not the UI/HTTP thread.

Close revokes new SDK work and callbacks, waits for existing collectors to drain, then attempts native disconnect/shutdown on the SDK owner. SDK return codes and progress flags are retained in Closed. On disconnect, its native host remains available through `lastDisconnect` even though normal data delivery has ended. A drain timeout does not race shutdown against an active SDK getter:it reports forced/unconfirmed cleanup and keeps the callback state alive. A blocked vendor call can delay cleanup/destruction; the destructor joins, it never detaches a live SDK worker. Run the owner in an application-supervised process if a hard process cleanup budget is required.

The callback API has no user context/generation token. One SDK initialization attempt is therefore permitted per loaded binding module lifetime, including failed attempts. A process-lifetime router retains a bounded terminal state and drops late callbacks; it is not repointed at another session. Use one shared context for multiple gloves, or start a fresh isolated gateway process for a new SDK lifetime. The host's `exclusiveSdk` attestation must ensure process-wide exclusivity:another separately linked module or direct SDK client is outside this module's gate. SDK/bridge libraries must remain loaded while callbacks can occur. This is not an OS/distributed lock or evidence of physical ownership.

Failed initialization, callback draining, disconnect or shutdown remains observable through `forced`, native status codes and explicit progress flags. There is no automatic retry, recovery, SDK reset or context reuse. A new process after failure must remain behind the host's external recovery/ownership gate; process restart is not recovery evidence. Source-only acceptance does not establish real SDK quiescence, physical stop, hardware TTL or acquisition shutdown. `physicalConfirmation` stays `not-reported`.

## Existing wire format

`encodeHealthWire` writes the existing health-codec/rpc/wire version 1 envelope. SDK uint64 fields become the canonical bigint atom, native <=32-bit integers stay numbers, float NaN/infinities/signed zero use the existing number tags, and log bytes use the existing u8 typed node. No native memory address, function pointer, SDK object or custom byte framing is serialized. `recordValue`, `connectionValue` and `closedValue` provide typed data envelopes. Transports own authentication, source attribution, consent, framing/body limits and business logic. The C++ writer is not an untrusted request parser or a ready-made TCP/HTTP server.

In JavaScript, use `decodeHealthWire` from health-codec/rpc/wire. `ManusNativeRecord`, `ManusNativeConnectionInfo` and `ManusNativeClose` are exported as types from health-codec/local/manus; stream discrimination keeps exact SDK payload hints. The core import loads no native backend. Native wire tests pass actual generated records through that JS decoder and the canonical MANUS DTO readers.

## Stock process gateway

The optional health_codec_manus_gateway executable and health-codec-node/manus process host are implemented. See [build, setup, limits and cleanup](../health-codec/docs/haptics/MANUS-GATEWAY.md). The SDK-free owner target includes the bounded gateway/request codec; only the explicit SDK target links the app-supplied vendor library. Stage 4 source review is complete. Real runtime/hardware acceptance remains priority 1, last.

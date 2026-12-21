# Optional SenseGlove native source

[All packages](../README.md) · [Device API](../health-codec/docs/api/API.md) · [Setup guide](../health-codec/src/integrations/senseglove/README.md) · [SenseGlove documentation](https://senseglove.gitlab.io/SenseGloveDocs/)

Use this C++17 code to connect a SenseGlove through SGCore. Source only: installing/packing this private package downloads or starts no SDK, SenseCom, SGConnect, binary, Node addon, HTTP server or driver. Obtain the matching platform SDK yourself. See [Use SenseGlove from JavaScript](../health-codec/docs/haptics/SENSEGLOVE.md).

## Build

Generic owner, without any vendor SDK:

~~~sh
cmake -S packages/health-codec-senseglove -B .temp/senseglove-build -DHEALTH_CODEC_SENSEGLOVE_TESTS=ON
cmake --build .temp/senseglove-build --config Release
ctest --test-dir .temp/senseglove-build -C Release --output-on-failure
~~~

For the actual SDK binding also set HEALTH_CODEC_SENSEGLOVE_WITH_SGCORE=ON, HEALTH_CODEC_SGCORE_INCLUDE_DIR to the existing include directory containing SenseGlove/Core, and HEALTH_CODEC_SGCORE_LIBRARY to your platform's existing SGCore library. CMake does not search the network. The app arranges matching compiler/ABI, SDK runtime libraries and SenseCom or explicit SGConnect startup/permissions. Core SDK support is DK1, Nova and Nova2 at the pinned commit in source.json; R1 is not present there.

## Service and request mapping

~~~cpp
#include <health_codec_senseglove/service.hpp>
#include <health_codec_senseglove/sgcore_backend.hpp>
using namespace health_codec_senseglove;

// appProvidedRandomNonce is fresh cryptographic entropy, encoded as 32..128 URL-safe characters.
Service service(makeSgCoreProvider(), appProvidedRandomNonce);
auto inventory = service.devices(); // future; do not wait on a JavaScript/UI thread
~~~

One Service owns one native worker for the entire SDK. Its Provider identity rejects a second concurrent service for the same SDK in this linked module. All SDK calls—including reads, capabilities, native extensions and cleanup—execute on that worker. The SDK is borrowed: service shutdown releases its own gloves/output, never calls global DeviceList. Dispose or shuts down another application's SenseCom. External processes/SDK copies need app resource coordination.

Wire field names match the JS typed request tree in health-codec/local/senseglove:

| RPC method | Source call | Reply |
| --- | --- | --- |
| devices | service.devices() | vector of selected-class Profile |
| open | service.open(OpenRequest) | Opened with private token/profile/limits/nativeWatchdog |
| read | service.read(session) | Frame |
| output | service.output(session, output, expiresAtMs) | Receipt |
| stop | service.stop(session) | Stop |
| close | service.close(session) | Closed; shared future, reserved cleanup |
| calibration | service.calibration(session, action, expiresAtMs) | after successful future, completed:true |
| sensorMode | service.sensorMode(session, mode, expiresAtMs) | sent with the actual native boolean |

Implement this small dispatch table using your selected IPC, native app bridge, HTTP or socket framework. The package does not supply a stock transport or Node binding. Futures must complete asynchronously relative to that framework's event loop. Map std::optional/shared-pointer absence to null, Value.ok to its actual boolean and successful values to their fields; std::variant sensor alternatives have a model discriminator. Raw byte vectors become Uint8Array using a lossless wire codec. Float32 values are promoted exactly to JS numbers; retain NaN/Infinity and do not use ordinary lossy JSON for these values. Keep original SDK text/serialization strings.

The transport authenticates each request, binds tokens to the authenticated principal and chosen device allowlist, and restricts native output/calibration independently of reads. It must reject malformed/oversized requests before C++ type conversion; in particular do not wrap negative/overflow integers into C++ int. Do not expose this table as an unauthenticated network service. On receiver/app loss call service.revoke(ownedToken); use revokeAll only when shutting down this entire owned service. Revocation is thread-safe and has reserved admission even with 64 pending ordinary jobs.

The service allows16 sessions, 64 queued ordinary jobs and 128 recent close receipts. Per-device leases remain quarantined when SDK stop submission cannot be confirmed. Hold expiry requests stop independently of JS; successful expiry preserves a read-ready session. Idle expiry ends it. Stop receipts record SDK submission/connectivity, not hardware acknowledgement. A blocked SDK call cannot be interrupted safely; the worker stops output when it returns, and destruction joins it. Reentry from SDK/native callbacks is rejected rather than deadlocking a future wait; callback-side revoke is available without waiting.

## Native extensions and raw packets

Trusted app-specific native features use the same worker/token:

~~~cpp
auto geometry = service.withNative(token, false, 0, expiresAtMs,
  [](Device& d, const Guard& check) {
    check();
    auto& sdk = dynamic_cast<SgCoreDevice&>(d).native();
    return sdk.GetHandGeometry().GetFingerLengths();
  });
~~~

Expose that result through an app-declared typed RPC extension. createSenseGloveHost retains the concrete RPC object at connection.api.host.rpc, including those extra methods. Callbacks marked mayOutput=true must declare a finite hold1..session maxHoldMs and check Guard before each SDK queue/send. These are trusted fixed native callbacks bound to authorized methods, not executable callbacks supplied by a remote request. Read-only extensions must not actuate. Avoid calling another Service method and waiting on the owner worker.

Stock SGCore protects its IPC address. The source never fabricates it or uses unsafe unbounded SGConnect char buffers. Optional RawSensorReader is a callback for an app that already has a supported raw acquisition route; it runs on the native owner thread and must return ok:false/null when unavailable, or ok:true with at most 1Mi original bytes. Without it rawSensor is unavailable. All public SensorData fields and available SDK serialization methods are already returned, together with HandPose, IMU, DK1 GlovePose and Nova normalization output. profile.ipcAddress remains null.

## Acceptance

The development check at packages/health-codec/scripts/check-senseglove-native.mjs compiles against an explicitly supplied include directory, builds/runs simulated native owner checks with actual worker threads, and never executes vendor code. Its include path must match the pinned normalized header hashes in the core source manifest. Headers downloaded for development stay outside both packages. Real SDK linking/runtime, non-Windows ABI, mobile permissions, model firmware, force/vibration/strap behavior, disconnect recovery and physical output remain priority 1 acceptance.

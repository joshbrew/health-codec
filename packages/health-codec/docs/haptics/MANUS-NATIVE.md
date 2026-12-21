# MANUS optional native owner

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

MANUS stage 2/4 is implemented as the separate source-only [health-codec-manus package](../../../health-codec-manus/README.md). It contains one C++ SDK-control worker, explicit Remote/Integrated initialization, coordinate/session setup, scoped discovery/connection and callback-local copies of all 11 SDK callback families. There is no dependency from core imports to that package, SDK library or native loader.

The [native package guide](../../../health-codec-manus/README.md) owns build/setup examples, stream payloads, host policy, queue/deadline/cancellation behavior, callback lifetime and cleanup constraints. `health-codec/local/manus` retains the pure SDK data tools and exports `ManusNativeRecord`, `ManusNativeConnectionInfo` and `ManusNativeClose` types. All 135 native functions remain available to trusted native owner-thread extensions through canonical `api()`; SDK types come from the application's own headers. The [selected common JavaScript data bridge](MANUS-DEVICE.md) is implemented in stage 3 over an app-owned host. The [native finite haptic owner](MANUS-HAPTICS.md) is implemented. Its [JavaScript command bridge](MANUS-COMMANDS.md) is implemented; the [stock native gateway](MANUS-GATEWAY.md) is implemented.

The native writer uses the existing health-codec/rpc/wire version 1 format. Typed uint64, binary log bytes, native float special values and exact native field names pass through the existing JS decoder/DTO readers. It introduces no alternative earlier/native transport format. Callback data is copied while valid; active arrays retain their SDK counts and unused native padding is excluded from sensor data. Application callbacks, storage and HTTP/socket/IPC policy remain outside SDK callback threads.

Software/reference validation compiles against the exact pinned3.2.1 headers with simulated SDK dispatch. It exercises Remote/Integrated startup, minimal stream selection, context/version/host gates, transient copies/chunked gestures, scheduling/reentry/cancellation, overflow/concurrent callbacks, connection loss/drain deadlines and failed native cleanup. No real SDK library is linked or initialized, no hardware is used, and physical confirmation remains not-reported. Native source/archive details are tracked in `manus-audit.json` and `../health-codec-manus/source.json`.

Source stages1–4 are complete:SDK/data contracts, optional native acquisition owner, common data/finite commands, stock gateway, and final source/ownership/server/browser/package review. Wearable source completions are 4/9. Real SDK/model/firmware/OS/license acceptance remains priority 1, last.

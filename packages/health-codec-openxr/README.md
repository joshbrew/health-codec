# OpenXR PCM haptics

[All packages](../README.md) · [Device API](../health-codec/docs/api/API.md) · [Setup guide](../health-codec/docs/haptics/OPENXR-PCM.md) · [OpenXR SDK](https://github.com/KhronosGroup/OpenXR-SDK)

This standalone C++17 source package attaches to an embedding application's existing OpenXR action/session. [The OpenXR guide](../health-codec/docs/haptics/OPENXR-PCM.md) documents its context, thread, token/transport, focus, native escape hatch and cleanup contracts, plus the typed JS/common-device workflow. [source.json](source.json) pins header evidence. CMake never fetches dependencies. No loader, SDK, runtime or binary is included.

Construct PcmSession on the application's OpenXR owner thread with an explicitly enabled XR_FB_haptic_pcm context and nonzero subaction path. Forward lifecycle on that thread; revoke admission before queuing cleanup, and keep the owner alive until successful native close or confirmed session destruction. Native handles remain app-owned. There is no automatic worker, queue, polling, action binding or XR application creation.

The proof script lives in ../health-codec/scripts/check-openxr-native.mjs. Select HEALTH_CODEC_OPENXR_INCLUDE_DIR explicitly. The checked development proof uses MSVC and pinned real headers with simulated native functions, not a physical runtime. This package is separate from the health-codec dependency-free JavaScript entry.

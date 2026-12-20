# Isolated LSL and BrainFlow acquisition

| File | Responsibility |
| --- | --- |
| [session.mjs](session.mjs) | Starts one owned child process, sends framed requests, and manages deadlines and shutdown. |
| [host.mjs](host.mjs) | Loads the selected native driver in the child. Loads the signal processor when the session requests filtering. |
| [watchdog.mjs](watchdog.mjs) | Expires blocked native calls independently of the child's event loop. |
| [lifecycle.mjs](lifecycle.mjs) | Tracks native sessions owned by the current worker, including sessions still starting, for coordinated shutdown. |
| [device.mjs](device.mjs) | Projects raw and filtered reads into common device getters and closes the owning session on command cancellation. |

Drivers and session factories live in [LSL](../integrations/lsl/) and [BrainFlow](../integrations/brainflow/). Choose `health-codec-node/lsl` or `health-codec-node/brainflow`. Each subpath imports its own factory and the shared session. Starting an operation requires the corresponding host-supplied shared library and Koffi.

[Session APIs, clocks and filtering](../../../health-codec/docs/api/BRIDGES.md)

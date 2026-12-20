# Common HTTP and WebSocket API

| File | Responsibility |
| --- | --- |
| [index.mjs](index.mjs) | Authorizes access, owns session and resource leases, and exposes the HTTP handler and explicit WebSocket attachment. |
| [host-worker.mjs](host-worker.mjs) | Runs the demo listener and its session coordinator off the caller's thread. |
| [device-worker.mjs](device-worker.mjs) | Loads the host's trusted registry and executes each session's device calls, streams and cleanup. |
| [resource-policy.mjs](resource-policy.mjs) | Carries and validates required lease keys for registries that share hardware across devices. |

Import the public API from `health-codec-node/server`. HTTP uses Node built-ins. WebSocket serving loads the optional `ws` peer when enabled. Device-specific drivers and their runtime dependencies are selected by the registry. The [binary gateway](../gateway/) has its own worker and wire format.

[Server setup and API](../../../health-codec/docs/api/SERVER.md)

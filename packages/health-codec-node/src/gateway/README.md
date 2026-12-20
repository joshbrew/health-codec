# Binary WebSocket gateway

[server.mjs](server.mjs) owns loopback WebSocket access, authentication, stream leases and binary forwarding. Import it through `health-codec-node/gateway`. Starting the gateway loads the optional `ws` peer. Device sessions and their native libraries are supplied through stream factories.

Use `health-codec/api/bridges` for the browser common API or `health-codec/bridges/browser` for the worker session. The [browser worker](../../../health-codec/src/bridges/gateway-worker.ts) imports signal processing when configured to filter. The [common HTTP and socket server](../../../health-codec/docs/api/SERVER.md) uses a separate request/response pipeline.

[Gateway setup and framing](../../../health-codec/docs/api/BRIDGES.md#browser-gateway-and-worker)

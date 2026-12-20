# BrainFlow native acquisition

Install only the selected backend: `npm install koffi@3.3.3` in the host and supply the official BoardController library by absolute path. Importing this adapter does not load FFI, the LSL driver or any SDK. The selected native child loads FFI on initialization; no runtime downloads occur. [Backend installation boundaries](../../../../health-codec/docs/start/BACKENDS.md).

The [common HTTP/socket server](../../../../health-codec/docs/api/SERVER.md) offers the same setup/read/stream handles and explicit host-owned board/preset configuration. Acquisition remains in an isolated native process with a monotonic sleeping watchdog; the server can also own HTTP handling in a worker.

Protocol: **BrainFlow native board-controller API**. [native.mjs](native.mjs) owns accepted input parameters, descriptors, preset queues and raw row acquisition. The isolated [native host](../../native/host.mjs) loads this driver when a BrainFlow session starts. Board-specific serial, Bluetooth and network access are handled by the selected BrainFlow board implementation.

[Common device binding](../../api.mjs): `brainFlowDevice`; [public session/parameter types](../../index.d.ts). Presets and row projections are explicit. Raw retains all native rows and clock/status metadata. [Detailed lifecycle, clocks and limits](../../../../health-codec/docs/api/BRIDGES.md). No SDK binary is bundled.

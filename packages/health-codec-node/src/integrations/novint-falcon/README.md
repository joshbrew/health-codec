# Novint Falcon native ownership

The optional public entry is `health-codec-node/novint-falcon`. See [setup, exact I/O, threading, limits and cleanup receipts](../../../NOVINT-FALCON.md).

`options.mjs` validates explicit paths, backend-specific exact identity and bounded lifecycle settings. `client.mjs` owns the canonical framed child, process-local identity lease, typed snapshots and actual-exit lifecycle. `bridge.py` implements Windows x64 FTD2XX; `libusb_owner.py` implements little-endian64-bit libusb1.0.27+. `runtime.py` owns their single bounded IPC reader/watchdog without touching native handles. `libusb-contract.mjs` validates USB-specific metadata/transfer/cleanup shapes alongside the common frame decoder. All use Python stdlib only; no pip packages, libnifalcon or firmware are installed.

The core [integration manifest](../../../../health-codec/src/integrations/novint-falcon/integration.json) points to these native routes and the independent browser-compatible packet tools. [monitor-source.json](../../../../health-codec/src/integrations/novint-falcon/monitor-source.json) and [libusb-source.json](../../../../health-codec/src/integrations/novint-falcon/libusb-source.json) record ABI/source boundaries. Native stage2/4 and common handles3/4 are implemented;authenticated server ownership is complete for selected monitoring4/4. Native software proofs use synthetic Windows libraries; vendor libraries/hardware and Linux/macOS runtime remain unverified.

`device.mjs` owns the common `novintFalconDevice` workflow over either selected native connection. Public types are in `../../novint-falcon-device.d.ts`;[common setup/data/callback guide](../../../../health-codec/docs/haptics/NOVINT-FALCON-DEVICE.md) records precise projections,credit,cancellation and cleanup boundaries.

`server.mjs` and `server.d.ts` own the optional data-only registry. The shared [resource policy](../../server/resource-policy.mjs) pins resource requirements to its trusted module URL. The common service enforces them before workers start. [Server guide](../../../../health-codec/docs/haptics/NOVINT-FALCON-SERVER.md).

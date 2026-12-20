# Ultraleap Haptics native owner

Protocol: optional SDK 4.1.1 C ABI, Windows x64, HDK-REC192 only. Public entry: `health-codec-node/ultraleap-haptics`. [Setup, data shapes and ownership](../../../ULTRALEAP-HAPTICS.md).

`options.mjs` validates and snapshots explicit backend/identity/history choices. `client.mjs` owns one request credit and an actual-exit identity lease. `bridge.py` loads 27 selected C symbols in an isolated stdlib process, checks identity/inactivity and copies bounded telemetry. Shared canonical health-wire, native process and lifecycle helpers provide framing and cleanup registration. Imports load no SDK; vendor libraries/backends are not bundled. No emission symbols are bound. STRATOS SDK2 remains separately access-gated.

`device.mjs` supplies the canonical inert common factory through `health-codec-node/ultraleap-haptics/device`:activity/profile,awaited batch observers,demand-only streams and original native API/cleanup. [Common setup guide](../../../../health-codec/docs/haptics/ULTRALEAP-HAPTICS-DEVICE.md).

The server entry adds authenticated peek reads with mandatory resource ownership. [Server guide](../../../../health-codec/docs/haptics/ULTRALEAP-HAPTICS-SERVER.md)

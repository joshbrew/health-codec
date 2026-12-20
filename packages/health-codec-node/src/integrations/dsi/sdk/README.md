# DSI optional native C host

- `abi.json`: all115 public C1.13.1 declaration facts,2probe+50acquisition+38idle
  effective signatures and25 individual exclusions.
- `probe.py`,`runtime.mjs`: explicit hash/version/export inventory,no headset.
- `acquisition.py`,`client.mjs`: foreground C acquisition,bounded callback FIFO,
  full native raw data and typed common `dsiSdkDevice`.
- `management.py`,`management.mjs`,`management.d.ts`: explicit idle configuration,
  impedance/battery/alarms/reset/logs/history and read-only stage metadata.
- `owner.mjs`: shared per-port lease and actual OS-exit release.
- `bridge.py`: one canonical bounded wire dispatcher;all C calls stay on the
  foreground owner except byte-copy-only vendor logging callbacks.
- Public entry: `health-codec-node/dsi/sdk`;types: `src/dsi-sdk.d.ts`.
- Protocol: explicit host-installed C library,Windows/Linux little-endian64-bit,
  Python3.11+. Independent of LSL;no raw BLE/serial framing or SDK download.

Selected baseline3/3 complete;physical/current runtime/export acceptance remains
explicit. Full I/O and limits: [runtime](../../../../../health-codec/docs/eeg/DSI-SDK.md),
[acquisition](../../../../../health-codec/docs/eeg/DSI-NATIVE.md),
[management/final audit](../../../../../health-codec/docs/eeg/DSI-MANAGEMENT.md).

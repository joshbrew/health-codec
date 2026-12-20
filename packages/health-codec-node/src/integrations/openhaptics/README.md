# OpenHaptics native monitoring owner

Protocol:local HDAPI through an explicit optional C++/stdlib-Python process. Public entry:`health-codec-node/openhaptics`. [Setup,selection,types,threading,error and cleanup contract](../../../OPENHAPTICS.md). [Core parameter facts and original source pointers](../../../../health-codec/src/integrations/openhaptics/integration.json).

`monitor.cpp` owns the native synchronous callback and fixed buffers;`monitor.h` is a process-private FFI ABI. `read-plan.inc`/`read-plan.json` are generated from the canonical core selected getter policy by `scripts/generate-openhaptics-plan.mjs`. `bridge.py` owns bounded canonical-wire IPC,actual SDK call serialization,parent-loss watchdog and idle cleanup. `client.mjs` owns explicit configuration,local serial reservation,typed receipt validation and actual-exit lifetime. No SDK/backend is auto-installed or imported by a core entry.

`contract.json`/`contract.inc` pin the original C++/FFI/read-plan identity. The native bridge must match the packaged host before any device is opened. Regenerate these facts after changing the native implementation/header or canonical selected getter policy;then explicitly rebuild the monitor.

`device.mjs` owns the optional common setup/getter/stream bridge through `health-codec-node/openhaptics/device`. [Common workflow,callback/credit/type and cleanup contract](../../../../health-codec/docs/haptics/OPENHAPTICS-DEVICE.md). Typed activity includes all selected parameters;force/torque expose only selected native command values. Application callbacks are awaited outside native servo code. Status/profile/cleanup snapshots cannot change pinned configuration or retained uncertainty.

`server.mjs` / `server.d.ts` expose `health-codec-node/openhaptics/server`:host-pinned canonical-wire configuration,exact authenticated audiences,byte-serial reservations,status-only remote commands and retained uncertain-cleanup quarantine. [Server setup and selected4/4 scope](../../../../health-codec/docs/haptics/OPENHAPTICS-SERVER.md). Vendor/physical acceptance remains deferred;no actuator executor.

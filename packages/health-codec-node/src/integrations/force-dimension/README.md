# Optional Force Dimension native monitoring

Public import:`health-codec-node/force-dimension`. See [setup,types and lifecycle](../../../../health-codec/docs/haptics/FORCE-DIMENSION-MONITORING.md).

`options.mjs` owns strict host-only snapshots and exact serial/read selection. `client.mjs` uses the existing canonical-wire process transport and native-lifecycle registry. `bridge.py` owns SDK3.17.7 DHD binding,identity/BRAKE preflight,21 selected demand-driven reads,same-thread native error capture,stop/close and the parent/idle shutdown watchdog. No SDK binary,driver,interpreter or pip backend is installed or imported by registration.

`device.mjs` owns the canonical `forceDimensionDevice` factory,selected activity/applied-force/torque routes,awaited hooks and complete native escape hatch. See [common setup/callbacks](../../../../health-codec/docs/haptics/FORCE-DIMENSION-DEVICE.md). `server.mjs`/`server.d.ts` own the JSON-pinned authenticated registry and mandatory serial resource policy;see [server/selected baseline4/4](../../../../health-codec/docs/haptics/FORCE-DIMENSION-SERVER.md). This is an optional selected monitoring route,not a full233-call native executor or servo controller.

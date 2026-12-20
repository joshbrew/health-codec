# Haply optional server

The canonical browser/Node monitoring client and common definitions live in `health-codec/src/integrations/haply`;this folder adds only the optional authenticated registry. It reuses the existing worker/HTTP/socket server and canonical wire format. No Haply runtime,SDK,driver or extra HTTP backend is installed or started.

Use `health-codec-node/haply/server`. Host JSON pins endpoints,version,selection,limits and exact subject/target audiences. Whole-endpoint telemetry and service-wide events have independent grants. `resourceIds` optionally impose service-local exclusivity;otherwise separate read-only monitors can coexist. See [the server guide](../../../../health-codec/docs/haptics/HAPLY-SERVER.md).

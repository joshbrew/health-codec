# Optional ARRUS host-output bridge

`health-codec-node/arrus` owns receive-only paused TCP/verified TLS and exposes `arrusExporterPath` for an existing Python app. See the core package's `ARRUS.md` and `src/integrations/arrus/integration.json` for all route pointers and limits.

No Python/NumPy/ARRUS/GPU backend is imported, installed or started on JavaScript import/connection. The host explicitly imports the sender inside an existing authorized acquisition app and supplies the output metadata/array/release policy. No listener, discovery, pickle or scanner command is implemented. Node handles can be registered with the existing worker HTTP service.

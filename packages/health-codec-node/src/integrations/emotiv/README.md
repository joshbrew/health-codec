# EMOTIV Cortex: secure Node transport

Public import: `health-codec-node/emotiv`. [Complete workflow, contracts and limits](../../../../health-codec/docs/eeg/EMOTIV.md). [Implementation](socket.mjs).

`createCortexNodeSocketFactory({ca})` supplies a fresh secure WebSocket for each connection. Certificate and hostname verification remain enabled, including with a host-provided CA. TLS >=1.2, redirects disabled, compression disabled, bounded payload/handshake. Explicitly install the optional `ws@8.22.0` peer; it loads only when the returned factory opens a socket. The factory reads no certificate files or environment variables and changes no global trust settings.

The independent coordinator, nine stream families and all 50 typed native methods live in `health-codec/local/emotiv`. They can run together in a Node worker. Real localhost TLS and worker tests use synthetic Cortex messages; actual Launcher, licensing and headsets remain unverified.

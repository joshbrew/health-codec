# Pupil Core Node transport

Public import: `health-codec-node/pupil-core`. [Full setup, controls, schemas, clocks and resource limits](../../../../health-codec/docs/motion/PUPIL-CORE.md).

The [transport](transport.mjs) dynamically loads the optional `zeromq`6.8 peer, or accepts an injected binding. Factories/imports are inert. One strict REQ socket owns control traffic; each reader owns a SUB socket; optional direct PUB returns queued/unconfirmed delivery. Explicit IP/port binding,finite timeouts,native HWM/message-size controls,linger0 and no auto reconnect/replay are configured.

Actual synthetic ZeroMQ/Node-worker tests pass; real Pupil Capture/Service,hardware,clock accuracy and sustained camera throughput remain unverified. Direct browser ZeroMQ is not implemented; use the shared worker/server gateway. No vendor binary is bundled. Native per-frame size/HWM and JS post-receive aggregate limits are distinct; see the guide before changing video limits.

# BIOPAC NDT receiver

Owned optional Node socket worker,selected through `health-codec-node/biopac`. Core native formats and familiar metric projection stay in `health-codec/src/integrations/biopac`;[BIOPAC.md](../../../../health-codec/docs/biofeedback/BIOPAC.md) is the authoritative setup,I/O,clock,ownership,buffering and acceptance guide.

- `receiver.mjs`: immutable trusted configuration,source lease,worker RPC and bounded close.
- `worker.mjs`: reverse TCP/per-channel or UDP reception,explicit peer filtering,continuous bounded buffering and transferable owned batches.
- Public declarations:`health-codec-node/src/biopac.d.ts`.

Node built-ins only. No AcqKnowledge/vendor SDK/native driver,FFI,BrainFlow,LSL or WebSocket backend is installed or imported. Physical/current licensed-source acceptance remains pending.

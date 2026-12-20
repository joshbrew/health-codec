# LabChart8 read-only COM bridge

Owned native route through `health-codec-node/powerlab`. The [core manifest](../../../../health-codec/src/integrations/powerlab/integration.json) and [POWERLAB.md](../../../../health-codec/docs/biofeedback/POWERLAB.md) define the public boundary.

- `client.mjs`: one explicit child,immutable document/runtime config,lease,canonical graph framing and typed native handles.
- `bridge.py`: one COM STA with a separate raw-pipe reader thread;optional bounded callback queue;no application/document creation or source-control calls.
- `src/transports/process/python/health_wire.py`: shared existing wire v1;no new application data format.

Requires the selected host's existing Windows Python3.10–3.15,pywin32==312 and licensed/running/registered LabChart8. Imports start/install nothing. Synthetic COM objects exercise the actual helper and server;real LabChart/PowerLab acceptance remains pending.

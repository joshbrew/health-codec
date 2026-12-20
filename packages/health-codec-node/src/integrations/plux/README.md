# PLUX native SDK

Public import: `health-codec-node/plux`. [Full acquisition,clocks,metadata,memory and ownership guide](../../../../health-codec/docs/biofeedback/PLUX.md). [Public declarations](../../plux.d.ts),[trusted server registration](../../../examples/plux-devices.mjs).

- [client.mjs](client.mjs): explicit Python/module/device paths,source layout,one pending request,deadlines,selected-path lease and bounded process cleanup.
- [bridge.py](bridge.py): one SDK owner thread,preallocated callback ring,separate native event queue,demand-driven batches and read-only SDK inspection. The stdin thread queues commands only.
- [controls.mjs](controls.mjs)/[controls.py](controls.py): eight explicit SDK controls,canonical schedule inputs,SDK-return receipts and terminal reset. [Trusted control registration](../../../examples/plux-control-devices.mjs).
- [replay.py](replay.py): one native stored replay call,bounded callback credit and separate historical/live events;EOF/stop/close stay on the owner thread. [Saved-header registration](../../../examples/plux-replay-devices.mjs).
- [device.mjs](device.mjs): `pluxDevice`,explicit metric→port/channel maps,common typed getters/streams,held-sample masks and canonical clock-bearing events. Exact session is `.api.connection()`.
- [Shared Python wire encoder](../../transports/process/python/health_wire.py): the existing `health-codec/rpc/wire` version1;length-prefixed stdio framing,not a second application format.

Import is inert;no vendor package,binary or Python runtime is installed or bundled. The actual SDK1.10 Win64/CPython3.13 declarations were imported/probed without constructing a device. Acquisition and worker/HTTP tests use an independent SDK-shaped fixture. Physical/other-platform validation,generic parameter I/O,stimulation and OpenSignals TCP remain outside this adapter.

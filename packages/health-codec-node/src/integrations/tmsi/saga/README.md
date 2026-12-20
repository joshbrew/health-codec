# SAGA native C route

Owned implementation for `health-codec-node/tmsi/saga`:

- `abi.json`: pinned public C declaration facts,not vendor executable code.
- `saga_abi.py`: independent stdlib ctypes loader,hash gate and effective argument types.
- `saga_runtime.py`: single main-thread device owner,discovery/inspection/demand acquisition/read-only diagnostics and exact cleanup receipts.
- `bridge.py`: existing canonical health-wire framed child boundary.
- `client.mjs`: inert registrations,host option pins,process ownership,bounded requests and common source composition.

Full I/O,source hashes,bounds,data-stage/unit limits and API examples live in
[TMSI-SAGA.md](../../../../../health-codec/docs/eeg/TMSI-SAGA.md). The core C-data contract is
`health-codec/src/integrations/tmsi/saga`;the existing LSL and post-conversion
SampleData contracts remain distinct source stages. No vendor Python,SDK binary,
driver or optional backend is bundled or downloaded. SAGA and APEX acquisition
branches,explicit management/card access and the final audit are complete.
See the [final audit](../../../../../health-codec/docs/eeg/TMSI-AUDIT.md) for selected
3/3 scope and physical gates. Declaration
binding and wire dispatch use the shared `src/transports/process/python` modules while native
schemas and runtimes remain model-specific.

`management.py` owns explicit idle settings/card C workflows. `management.mjs`
composes bounded Node requests and full native DTO validation;`management.d.ts`
exposes concrete native I/O. [Management guide](../../../../../health-codec/docs/eeg/TMSI-SAGA-MANAGEMENT.md)
explains config choices,stored-layout provenance,limits and cleanup.

# APEX C backend

Public entry:`health-codec-node/tmsi/apex`. Core source/projection:
`health-codec/local/tmsi/apex`. Full setup,field/clock/unit semantics,bounds,
USB/Bluetooth ownership and acceptance limits:[TMSI-APEX.md](../../../../../health-codec/docs/eeg/TMSI-APEX.md).

- `abi.json`:reviewed pack1 declarations,source hashes and reconciled wrapper defects.
- `apex_abi.py`:model-local declaration binding through shared stdlib engine.
- `apex_runtime.py`:single-owner C lifecycle,full metadata,raw live acquisition and read-only diagnostics.
- `bridge.py`:explicit command list over shared bounded canonical-wire dispatcher.
- `client.mjs`:strict host pinning,session/source checks and concrete typed native tools.

APEX and SAGA share [TMSi request validation](../native-requests.mjs).
The [shared Python process bridge](../../../transports/process/python/README.md)
provides the declaration engine and request dispatcher.
No vendor executable code,binary or backend installation is imported on registration.

`apex_management.py` owns explicit idle controls,global driver events and native
file-metadata-driven card transfer. `management.mjs`/`management.d.ts` expose
concrete I/O;`tools.mjs` shares one canonical diagnostics surface with acquisition.
[Management guide](../../../../../health-codec/docs/eeg/TMSI-APEX-MANAGEMENT.md) explains
pairing,counts,counters,global-event scope,reset effects and acceptance limits.

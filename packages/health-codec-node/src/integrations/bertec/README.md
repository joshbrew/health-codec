# Optional Bertec native host

Public entry:`health-codec-node/bertec`. See [core guide](../../../../health-codec/docs/motion/BERTEC.md).

[Control expansion](../../../../health-codec/docs/motion/BERTEC-CONTROLS.md) documents the
selected startup modes/filter policies and four readonly native diagnostics.
[Final audit](../../../../health-codec/docs/motion/BERTEC-AUDIT.md) records baseline3/3,
the actual-exit cleanup owner and explicit remaining contracts.
`options.mjs` snapshots data-only host choices before process/native access.
The adapter waits for actual child exit before close and serial-lease release.

`client.mjs` pins source/serials/backend choices and uses the shared bounded canonical-wire process transport. `bridge.py` owns all ctypes SDK calls on one native thread,checked2.57 ABI,buffered demand reads,metadata/status and cleanup. Stdlib Python and an explicit host Windows-x64 vendor DLL/driver installation are required. No vendor binary/header is redistributed;no native package is automatically installed.

# NeuroSky / ThinkGear Connector TCP

Public import: `health-codec-node/neurosky`. [Complete workflows, typed native methods and limits](../../../../health-codec/docs/eeg/NEUROSKY.md). [Implementation](connector.mjs).

`openThinkGearConnector({signal,port})` supplies a fresh owned loopback TCP port, default127.0.0.1:13854. Only127.0.0.1/::1 are accepted. This is the documented earlier plaintext TCP route, not WebSocket or proof of wearer identity. Existing bounded Node TCP I/O is reused; no additional runtime dependency, discovery, installer or cloud access is added.

The independent serial/JSON codecs, authorization workflow, native tools and mapped `neuroskyDevice` factory live in the main package. Actual synthetic localhost TCP and worker acquisition/filtering pass; real Connector/headsets/SDKs remain unverified. Configure authorization mode explicitly for older services that do not implement it.

# Neuroelectrics optional local transport

- `tcp.mjs`: explicit host-fixed IP/port NIC byte stream using the shared bounded
  `ports.mjs` TCP owner;no SDK,discovery,backend install or control port.
- Decoder/data contracts live in core `src/integrations/neuroelectrics/tcp` at
  `health-codec/local/neuroelectrics/tcp`,so browsers/workers can use gateway bytes.
- Public native entry:`health-codec-node/neuroelectrics/tcp`;root declaration
  `src/neuroelectrics-tcp.d.ts` preserves optional EEG/events/marker-write hints.
- Run the definition in the existing acquisition worker for HTTP/socket hosting.

Full workflow,raw fields/clocks,ownership and limits:
[NEUROELECTRICS-TCP.md](../../../../health-codec/docs/eeg/NEUROELECTRICS-TCP.md).
Selected direct baseline3/3;existing EASY/INFO file import remains a separate core route.
Physical/current NIC/model/firmware acceptance remains priority1,last.

- `lsl.mjs`:explicit exact-UID liblsl inlet,core `lsl` profile contracts,one
  optional existing native host per started outlet,no NE SDK or control writes.
- Public:`health-codec-node/neuroelectrics/lsl`;core:
  `health-codec/local/neuroelectrics/lsl`.
- [NEUROELECTRICS-LSL.md](../../../../health-codec/docs/eeg/NEUROELECTRICS-LSL.md) records
  all4native/browser/worker profiles and native-format audit boundary.

- `nedf.mjs`:trusted absolute file path and source identity,shared bounded Node
  file owner and core NEDF1.2/1.4 parser. Public:`health-codec-node/neuroelectrics/nedf`.
- [NEUROELECTRICS-NEDF.md](../../../../health-codec/docs/eeg/NEUROELECTRICS-NEDF.md) covers
  raw ADC/motion/stimulation/marker tracks,typed metadata and finite common API.
Selected direct baseline3/3 complete;SDK/MatNIC/SDEEG requirements remain explicit.

[Final selected baseline audit](../../../../health-codec/docs/eeg/NEUROELECTRICS-AUDIT.md) records exact route/model/resource scope,
SDK/MatNIC/SDEEG requirements and explicit native-mode exclusions. SMARTING next.

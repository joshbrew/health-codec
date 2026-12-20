# DSI native LSL registration

`device.mjs` pins the trusted source/UID/library path and selects the existing isolated LSL inlet only at setup. The core owns metadata/projection: [DSI guide](../../../../health-codec/docs/eeg/DSI.md),[integration manifest](../../../../health-codec/src/integrations/dsi/integration.json).

Host-installed liblsl/Koffi are required only for this selected native route. No publisher/DSI SDK is downloaded or started, and client setup cannot retarget ownership or add implicit receiver DSP. Native API methods remain on `.api.connection()`.

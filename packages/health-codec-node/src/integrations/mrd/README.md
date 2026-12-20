# Optional MRD file/TCP workers

[Guide](../../../../health-codec/docs/imaging/MRD.md) · [core manifest](../../../../health-codec/src/integrations/mrd/integration.json)

client.mjs owns one built-in-only worker per recording;worker.mjs reads a host-authorized regular file or a bounded read-only TCP stream and transfers native numeric buffers/Maps/raw bytes. device.mjs binds the same setup/getImaging/stream/.api workflow. No Python,YAML,FFI,HDF5,GPU or reconstruction dependency is installed or loaded.

Explicit format and protocol selection,one pending read,backpressure,complete-record deadlines,cancellation and cleanup are documented in the guide. Actual scanner/vendor/platform acceptance remains separate from synthetic compatibility and loopback checks.

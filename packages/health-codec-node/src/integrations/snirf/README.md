# Optional HDF5 file worker

Public entry: `health-codec-node/snirf`. [client.mjs](client.mjs) owns one file
worker, bounded requests, cancellation and metadata reuse. [worker.mjs](worker.mjs)
loads the optional h5wasm peer via [hdf5.mjs](hdf5.mjs), reads hyperslabs and
transfers waveform/time buffers. No peer is loaded by importing this entry.

See [the SNIRF guide](../../../../health-codec/docs/files/SNIRF.md) for native shapes,
subject/series selection, setup and supported/remaining format branches.
[H5WASM-NOTICE.txt](H5WASM-NOTICE.txt) preserves the optional peer's NIST notice.

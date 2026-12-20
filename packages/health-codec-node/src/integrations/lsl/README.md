# LSL native acquisition

Explicitly install `koffi@3.3.3` in the host and supply an official liblsl library by absolute path. Imports do not load FFI, BrainFlow or an SDK. Only the selected native child initializes this driver. The optional socket gateway additionally needs `ws@8.22.0`; HTTP-only hosts do not. [Backend installation boundaries](../../../../health-codec/docs/start/BACKENDS.md).

The [common HTTP/socket server](../../../../health-codec/docs/api/SERVER.md) offers the same setup/read/stream handles, owner attribution and worker isolation. Keep the binary gateway for sustained raw streaming; remote setup cannot override the host's SDK path or exact stream selector.

Protocol: **liblsl native API**, with LSL discovery, inlet/outlet and clock correction. [native.mjs](native.mjs) owns the ABI bindings and sample formats. The isolated [native host](../../native/host.mjs) loads this driver when an LSL operation starts.

[Common device binding](../../api.mjs): `lslDevice`; [public session types](../../index.d.ts). Browser access uses the shared authenticated gateway and shipped decoding worker. [Detailed lifecycle, clocks and limits](../../../../health-codec/docs/api/BRIDGES.md). No SDK binary is bundled.

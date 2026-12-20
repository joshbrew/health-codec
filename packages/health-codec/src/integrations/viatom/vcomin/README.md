# VCOMIN

Protocol:SDK21 local BLE FFF0 service/FFF2 command/FFF1 notify,fixed5-byte55AA command/HR1/HR2 reports. Passive zero-write;SDK publishes HR2 while full native bytes remain available.

- [Complete public I/O,source projection,protocol,bounds and acceptance guide](../../../../docs/home-health/viatom/VIATOM-VCOMIN.md).
- `types.ts`:native source tuple,raw frame/receipt/source,SDK21 metadata and explicit lifetime/resource limits.
- `codec.ts`:5-byte55AA policy over canonical `../fixed-frame.ts`,full command/hr1/hr2 decoding.
- `native.ts`:explicit fixed profile/FFF binding,one byte/count FIFO and shared owned lifetime;no invented queries/identity/writers.
- `device.ts`:selected familiar HR/events/profile with full parameters/raw and canonical `.api.connection()`.
- Public entry:`health-codec/local/viatom/vcomin`;also aggregate `health-codec/local/viatom`.

Shared fixed framing,GATT UUID constants,command-session/ownership/ring/pull/RPC/worker server primitives are reused. No SDK/backend dependency/download. Source pins/validation:`viatom-coverage.json#sourcePins.vcomin` and `#vcomin`. Native units/HR1 semantics/clock/integrity and physical/mobile acceptance remain explicit limits.

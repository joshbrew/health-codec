# Bioland-BGM

Protocol:local plaintext BLE,explicit SDK1.3.9 service1000/write1001/notify1002;55/u8-total-length/command/sum-plus2 responses. Model82. README write1003 conflicts and is not silently selected.

- [Complete public guide/I-O/source/clock/resource limits](../../../../docs/home-health/viatom/VIATOM-BIOLAND.md).
- `types.ts`:full native INFO/glucose/countdown/no-data/opaque fields and explicit clock-bearing request contracts.
- `codec.ts`:bounded255-byte framer,finite5A requests,raw fields and shared civil validation.
- `native.ts`:passive-first link,explicit requests,optional full INFO pin,one bounded queue and canonical command ownership/lifetime.
- `device.ts`:selected familiar passive glucose/events/profile getters and `.api.connection()`.
- Public entry:`health-codec/local/viatom/bioland`,also aggregate `health-codec/local/viatom`.

Uses existing Web Bluetooth/Capacitor GATT/pull/RPC/worker server primitives. No implicit SDK/backend/runtime download or execution. Source hashes and selected baseline/remaining physical gates:`viatom-coverage.json#bioland` and `#sourcePins.bioland`.

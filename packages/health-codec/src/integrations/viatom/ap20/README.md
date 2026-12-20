# AP-20 / AP-20-WPS

Protocol: local plaintext BLE,FFB0 service/FFB2 duplex,AA55/reflectedCRC8. Models41/100 are explicit SDK selections.

- [Public guide and complete I/O/clock/control/resource contract](../../../../docs/home-health/viatom/VIATOM-AP20.md)
- `types.ts`:device-specific/native discriminated shapes and source limits.
- `codec.ts`:finite requests and oxygen/nasal/config payloads;canonical PC-oximetry frame/info/oxygen primitives.
- `native.ts`:pinned model/GATT/identity,explicit feed ACKs,read-only queries,bounded queue and shared command ownership.
- `device.ts`:selected familiar getters with one native cursor and canonical `.api.connection()`.
- Public entry:`health-codec/local/viatom/ap20` (also aggregate `health-codec/local/viatom`).

No cloud/backend dependency or download. Shared Web Bluetooth/Capacitor GATT,worker demo/RPC/typed-array wire and command/queue primitives are reused. Source pins and selected-scope validation are in `viatom-coverage.json#ap20`;no physical/current-firmware acceptance or SDK redistribution.

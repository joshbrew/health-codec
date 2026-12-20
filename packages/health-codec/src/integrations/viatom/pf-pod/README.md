# Classic PF/POD / Bluetooth AA55

Public entry: `health-codec/local/viatom/pf-pod`;[complete model/API/setup/raw-data/clock/bounds guide](../../../../docs/home-health/viatom/VIATOM-PF-POD.md).

- `native.ts`:17 explicit SDK model IDs,shared NUS GATT,F0 serial+INFO pins and selected profile/family bindings. Models and complete device-specific expected replies are caller-selected,not inferred from advertising names.
- `types.ts`:concrete17-model options,`pf-pod-sdk139` profile,`pf-pod` frame/reading/native metadata and shared complete parameter/wave/status/optical contracts. Serial is required.
- `codec.ts`:reviewed AA55 frame/request/INFO/data bindings to the canonical [PC oximetry engine](../pc-oximetry/README.md);different-family frames reject.
- `device.ts`:selected typed common getters and one native `.api.connection()` over the shared bounded FIFO.

Bluetooth permissions stay with the browser/Capacitor/host provider. There is no model backend dependency,scan on import,implicit stream/clock write or unconditional heartbeat timer. Parent command/ownership/ring/heartbeat primitives remain shared with other selected native routes.

PF-10AW1 is classic model86. PF-10AW-1/PF-10BWS/SA10AW-PU/PF10BW-VE/PF10AW-ME are a different A5/service branch and are deliberately excluded. Their selected live/config/stored paths are now implemented in [pf10aw1](../pf10aw1/README.md). The selected PF/POD baseline is complete across both branches;OxySmart selected live data is implemented;SP20 is next. Neither branch claims physical acceptance.

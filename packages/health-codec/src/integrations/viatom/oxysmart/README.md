# OxySmart / Bluetooth AA55

Public entry:`health-codec/local/viatom/oxysmart`;[complete setup/I/O/raw-data/clock/bounds guide](../../../../docs/home-health/viatom/oximetry/VIATOM-OXYSMART.md).

- `native.ts`:explicit SDK model14,NUS service,F0 serial+INFO policy and full device-specific reply pins. Own model/profile/family binding over the [canonical PC oximetry engine](../pc-oximetry/README.md).
- `types.ts`:concrete `OxySmart`/`oxysmart-sdk139`/`oxysmart` option,metadata,frame,reading and native connection hints;all shared parameter/wave/status/optical/raw contracts. Native serial is required.
- `codec.ts`:canonical AA55 frame/request/F0 INFO/data bindings;different-family frames reject.
- `device.ts`:selected common SpO2/HR/PPG/events/profile getters and one `.api.connection()` over the same bounded passive FIFO.

No wildcard model aliases or duplicated acquisition implementation. Browser/Capacitor/host providers own permissions;imports start no scan,backend download or unconditional timer. Optional feeds/owned heartbeat are explicit. SDK/source evidence is in `viatom-coverage.json#sourcePins.oxySmart`.

The selected plaintext live baseline is implemented. Native history/files,other/encrypted firmware,unestablished wave-bit/clock/loss/optical calibration,write controls and physical/mobile-driver/sustained-recovery acceptance remain explicit limits. SP20 selected sensor/query data is implemented;ring/overnight variants are next in the authoritative model queue.

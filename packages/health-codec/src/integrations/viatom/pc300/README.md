# PC300 / GM300 family

Protocol:local plaintext BLE FFF0/FFF2/FFF1,AA55/reflectedCRC8 command/parameter frames. Nine exact SDK model selections55/94/104/111/122/128/186/187/191,including explicitly reviewed PC200/CMI/QC200/DUAL-SPP BLE;no discovery/spelling aliases or Classic SPP claim.

- [Complete public guide/I-O/source/controls/clocks/resource/acceptance scope](../../../../docs/home-health/viatom/monitors/VIATOM-PC300.md).
- [Additional models,source gates,literal hints and specific acceptance limits](../../../../docs/home-health/viatom/monitors/VIATOM-PC300-MODELS.md).
- `profiles.ts`:one frozen model/SDK-ID/GATT table;types derive literal selected-model relationships from it.
- `types.ts`:all primary/native sensor shapes,exact raw words/float projections,optional INFO fields and finite settings enums.
- `codec.ts`:shared framing/BP/PPG plus exact PC300 ECG/glucose/temperature/status/mode payload policies;invalid BCD retained.
- `native.ts`:three full native pins,explicit INFO edition,read-only setup and deliberate supported acquisition/settings calls,one bounded queue/shared ownership.
- `device.ts`:familiar selected ECG/BP/OXY/HR/PPG/glucose/temperature/events/profile with one cursor and `.api.connection()`.
- Public entry:`health-codec/local/viatom/pc300`,also aggregate `health-codec/local/viatom`.

Shared modules:`pc-oximetry/module.ts`,`packed-bp.ts`,`five-byte-wave.ts`,`command-session.ts`,`bounded-queue.ts`;browser/Capacitor GATT,pull/RPC/worker server reused. No backend/SDK download or runtime forced by import. Source hashes/selected validation:`viatom-coverage.json#pc300` and `#sourcePins.pc300`.

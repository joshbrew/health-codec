# PC-100

Protocol:local plaintext BLE FFF0/FFF2/FFF1,AA55/reflectedCRC8. Selected SDK model17;PC102 is a source namespace,not an extra accepted model.

- [Complete guide/I-O/controls/clock/resource/source scope](../../../../docs/home-health/viatom/monitors/VIATOM-PC100.md).
- `types.ts`:native BP/oximetry/identity/auxiliary reports,full raw words/flags and typed common/native limits.
- `codec.ts`:canonical shared framing/hex/byte-wave primitives with PC100 command/parameter semantics and finite request vocabulary.
- `native.ts`:three pinned native identity/info reads,explicit cuff controls/read-only unit,bounded queue and shared command ownership/lifetime.
- `device.ts`:selected familiar BP/SpO2/HR/PPG/events/profile getters with one cursor and `.api.connection()`.
- Public entry:`health-codec/local/viatom/pc100`,also aggregate `health-codec/local/viatom`.

No implicit SDK/backend/runtime download. Reuses existing browser/Capacitor GATT,worker/server,RPC and pull API. Source hashes/selected baseline/remaining physical gates:`viatom-coverage.json#pc100` and `#sourcePins.pc100`. BP and auxiliary units remain unestablished;raw data is preserved,not relabeled with guessed units.

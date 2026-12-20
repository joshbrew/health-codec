# LP-BP2W source ownership

The selected plaintext SDK1.3.9 LP-BP2W route is independent of BP2W's file/user policy. Public import: `health-codec/local/viatom/lpbp2w`; aggregate re-export: `health-codec/local/viatom`.

See [complete contracts and examples](../../../../docs/home-health/viatom/blood-pressure/VIATOM-LP-BP2W.md) and parent [integration.json](../integration.json) for transport/source pointers. This folder owns typed native responses, live/common selection, user/BP/ECG indexes, LP56 ECG recordings and finite acquisition. No vendor SDK executes or is required.

- `types.ts`: complete expected input/output, explicit file/UID pins, raw fields, clock/unit notes.
- `codec.ts`: strict model selection, reviewed shared realtime/status/config fields, bounded ten-byte index containers and LP56/125Hz waveform reader.
- `native.ts`: selected browser/Capacitor-compatible GATT or owned host link; E1-only setup, explicit demand reads and three known-name index files.
- `device.ts`: familiar selected live getters, native tools on `.api`.
- `index-device.ts`: finite UID-filtered BP/HR/profile access; administrative full index remains explicit on the native connection.
- `recording-device.ts`: finite ECG and independent recording-summary HR.
- `acquisition.ts`: LP policy/factory callbacks into canonical parent `file-acquisition.ts`, acknowledged END and clean transport close before parser exposure.

Shared protocol: parent `request-session.ts`, `file-transfer.ts`, `ownership.ts`, CRC/framing/filename validation; exact shared BP2 live/diagnostic and BP2W configuration binary rules. Device-specific stored headers and user policy are not aliases. No automatic clock/measurement/config/WiFi writes, hidden polling or backend downloads. Exact source class hashes, tests and acceptance limits: `viatom-coverage.json#sourcePins.lpbp2w` and the guide.

`cuff-records.ts` now owns shared exact user/base BP/ECG fields reused with BP3;LP-specific37/46-byte containers and56-byte ECG headers remain local.

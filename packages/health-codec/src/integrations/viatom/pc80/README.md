# PC80 protocol branch

Canonical import: `health-codec/local/viatom`. Full [PC80 guide](../../../../docs/home-health/viatom/ecg/VIATOM-PC80.md). Parent [integration.json](../integration.json) owns transport/source pointers.

- `types.ts`: exact packet,raw waveform/result,host feed and clock/ownership contracts.
- `codec.ts`: original PC-family CRC8,strict bounded byte framing,native request encoding and explicit typed payload decoding.
- `device.ts`: `viatomPc80Device` uses the canonical pull cursor,shared ownership and event/wire APIs over an explicitly supplied host feed.

PC80 uses distinct FFF0/FFF2/FFF1 BLE UUIDs and a different A5 header/CRC from ER/Oxy. `native-types.ts` / `native.ts` implement the explicit pinned native continuous branch and pure binary calendar encoder. Host-feed mode still keeps provider-owned ACKs. See [native guide](../../../../docs/home-health/viatom/ecg/VIATOM-PC80-NATIVE.md). `recording.ts` and `recording-device.ts` own strict fixed SCP reading/finite ECG handles;`transfer.ts` coordinates the same native client's explicit device-led file acceptance. `words.ts` is the shared live/file scalar helper. See [recording guide](../../../../docs/home-health/viatom/ecg/VIATOM-PC80-RECORDINGS.md). No SDK/backend,measurement/time write or download is automatic. Other SCP/handshake/firmware and physical acceptance remain open.

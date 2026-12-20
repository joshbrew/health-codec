# BP2

- `types.ts`:selected SDK1.3.9 realtime/status I/O,discriminated20-byte parameters and raw/marker-preserving signed live waveform.
- `codec.ts`:pure payload decode;outer A5 framing delegates to canonical `../codec.ts` with wire family`bp2`.
- `native-types.ts`,`native.ts`:selected GATT/Capacitor/host-link INFO/demand08/status06/config00;mandatory identity/branch/firmware and explicit reply policy. Delegates ownership/requests/deadlines/cleanup to canonical `../request-session.ts`,shared with ER clients.
- `device.ts`:selected typed ECG/HR/blood-pressure/events/profile common getters and native `.api.connection()`;one exclusive demand cursor,no prefetch/poller.
- Transport:already granted selected GATT device or owned host byte-link. BP2W/LeBP2W/encrypted firmware are separate unimplemented profiles.
- Public API: `health-codec/local/viatom`;[complete guide](../../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2.md).

No backend,SDK dependency,source code redistribution or automatic measurement/reset/stimulation. [Native scope/I/O](../../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2-NATIVE.md). Counts/unknown fields remain intact;explicit pulse semantics and display marker differ from older SDK behavior. [Selected stored files](../../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2-RECORDINGS.md) are now implemented;other firmware/integrity and physical acceptance remain.

- `recording-types.ts`,`recording.ts`,`recording-device.ts`:selected BP19/ECG48 stored readers,finite independent summary-HR/data cursors,loader or compact native END/close source. Native F1/F2-F4 delegates to `../file-transfer.ts`,shared with ER clients. [Stored guide](../../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2-RECORDINGS.md).

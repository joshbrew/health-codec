# Viatom ECG and modern monitors

Canonical public import: `health-codec/local/viatom`. [ER1/ER2 guide](../../../../docs/home-health/viatom/ecg/VIATOM-ECG.md),[ER3/Lepod session guide](../../../../docs/home-health/viatom/monitors/VIATOM-MONITOR.md),[monitor codec guide](../../../../docs/home-health/viatom/monitors/VIATOM-MONITOR-CODECS.md). Parent [route manifest](../integration.json).

- `types.ts`: selected-family INFO/live/file/options/close contracts and conditional native methods.
- `codec.ts`: ER1/ER2 single-lead parsers and audited shared INFO layout.
- `monitor-types.ts` / `monitor.ts`: exact modern48/40-byte parameters and native waveform profiles.
- `delta.ts`: bounded1/4/8-lane streaming predictor decoder.
- `monitor-policy.ts`: canonical internal pre-I/O policy validation/snapshot shared with pure codecs.
- `client.ts`: one command/session/lifecycle implementation;family-specific realtime/config/mode,ER1/ER2 listing and all four opaque download routes.
- `device.ts`: one typed common-getter factory,including monitor vitals and exact native .api hints.

Reuses parent A5/CRC/names,shared byte-link ownership,GATT,common demand cursor and typed worker/HTTP wire. No SDK/backend,implicit acquisition/control writes or downloads. Modern monitor branch/firmware pins are mandatory;wave preservation is default. Monitor listing,other stored recording dialects,other exact profiles and physical acceptance remain open.

`recording.ts` owns the explicit ER1/ER2 envelope and sequential reader;`recording-device.ts` provides finite ECG/profile handles. `gain.ts` is the canonical internal live/recorded scale policy. See the [recording guide](../../../../docs/home-health/viatom/ecg/VIATOM-ECG-RECORDINGS.md);native file CRC remains unverified.

`log-types.ts`, `logs.ts` and `log-device.ts` own two explicit fixed-row HR/analysis profiles and one typed finite log factory. [Log guide](../../../../docs/home-health/viatom/ecg/VIATOM-ECG-LOGS.md) covers source flags,canonical record-index events and strict bounds;no clock or clinical inference is applied.

[Concrete ECG model bindings](../../../../docs/home-health/viatom/ecg/VIATOM-ECG-MODELS.md) supply17 exact product policies and12 additional named variants using the same session/file engines and `ecg/device-core.ts` common projection. Pulsebit/HHM4 and the remaining group13 audit stay open.

[Pulsebit/HHM4 stored files](../../../../docs/home-health/viatom/ecg/VIATOM-PULSEBIT-FILES.md) use their own17-byte index/44-byte recording codecs and explicit source-vs-SDK-display policy. Shared low11 result flags/civil filename formatting remain canonical;native acquisition is next.

[Pulsebit/HHM4 native files](../../../../docs/home-health/viatom/ecg/VIATOM-PULSEBIT-NATIVE.md) now implement selected INFO/list/download/manual-clock and compact acquisition on the shared classic session/file/END/close primitives. Remaining group13 ECG/monitor audit is next.

[ER1 axis/extra-model increment](../../../../docs/home-health/viatom/ecg/VIATOM-ECG-AXIS.md) expands the selected ECG table to23 and adds canonical `axis.ts` signed flat-word parser/native/common demand handles. Source rate/header/count/unknown XYZ order and shared request/data-index/close behavior remain explicit;ECN110 is next.

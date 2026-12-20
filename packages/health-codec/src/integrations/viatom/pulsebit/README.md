# Pulsebit / HHM4 / recorded files

[Native setup,identity,list/download,compact acquisition and receipts](../../../../docs/home-health/viatom/ecg/VIATOM-PULSEBIT-NATIVE.md).

Public import: `health-codec/local/viatom/pulsebit`. [Complete setup, layouts, expected native/common I/O, clocks, source/display policies and remaining acquisition](../../../../docs/home-health/viatom/ecg/VIATOM-PULSEBIT-FILES.md). Parent [integration.json](../integration.json).

- `types.ts`: exact Pulsebit9/HHM4 76 selectors, file policies, native index/header/diagnosis/raw sample types and concrete product hints.
- `recording.ts`: strict17-byte index and44-byte body readers, independent finite ECG/HR cursors, original signed counts by default and explicit SDK2x display provenance. No native transport/backend.
- `device.ts`: compact byte/provider setup, familiar selected ECG/HR/profile getters, bounded acquisition/abort and native reader `.api.connection()`.

Shared civil parsing and filename formatting live in `checkme/calendar.ts` / `checkme/recording-name.ts`; shared low11 result flags in `ecg/diagnosis-flags.ts`. Product-specific special words stay in their own readers. Canonical `api/pull.ts` owns common finite cursor/lifecycle behavior. Selected native INFO/list/file transport is now implemented;the remaining group13 audit is next. Live access is not inferred. No SDK/runtime download or import side effect is introduced.

- `native-types.ts` / `native.ts`:selected INFO-only Pulsebit9/HHM4 76 classic facade,strict six-field pins,typed list/recording/file/manual-clock tools and native metadata. One shared `checkme/classic.ts` engine.
- `acquire.ts`:exactly one bytes/provider/native source;shared `checkme/acquire.ts` enforces acknowledged END and clean close before exposing finite data,with typed model/INFO/download/close receipts.

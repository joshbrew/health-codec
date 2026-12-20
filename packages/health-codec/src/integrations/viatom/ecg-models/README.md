# ECG/monitor model selections / Bluetooth

Public import: `health-codec/local/viatom/ecg-models`. [Setup, native/common I/O, identity, files, workers, source evidence and scope](../../../../docs/home-health/viatom/ecg/VIATOM-ECG-MODELS.md). Parent route manifest: [integration.json](../integration.json).

- `profiles.ts`: one immutable 23-label/SDK selector/family/GATT table; separate Pulsebit/HHM4 dispatcher excluded.
- `types.ts`: concrete model/SDK ID/family hints, mandatory independent identity pins, family-specific native methods and common getter options.
- `native.ts`: product policy and metadata around the canonical `ecg/client.ts`; no second wire/file/ownership engine.
- `device.ts`: product binding to shared `ecg/device-core.ts`; the general ECG factory uses the same common projection and exclusive cursor.

The shared `request-session.ts`, `file-transfer.ts`, `command-session.ts`, ownership and granted GATT facade own transport, bounds, cancellation and cleanup. Browser/Capacitor or an injected owned host link are explicit. No optional native backend is downloaded or loaded by import. Group 13 remains in progress; Pulsebit/HHM4 and the remaining ECG/monitor audit are next. Physical acceptance remains priority 1 last.

[ER1 axis/new-label increment](../../../../docs/home-health/viatom/ecg/VIATOM-ECG-AXIS.md) adds six exact model policies,native `getAxis()` and selected common `getAccelerometer()` over the same demand engine. Station34/unrouted210/228 remain explicit scope limits;separate ECN110 demand access is implemented in [its own folder](../ecn/README.md), including explicit acknowledged push/control.

Selected group13 readonly audit is complete: [typed configuration](../../../../docs/home-health/viatom/ecg/VIATOM-ECG-CONFIG.md) adds source-preserved config data on all23 policies and distinct filter mode metadata on five monitor policies. Next group14: additional home vitals.

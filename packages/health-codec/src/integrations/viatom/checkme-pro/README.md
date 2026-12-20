# Checkme Pro

Owned **file/codec/Bluetooth/native** routes;public import `health-codec/local/viatom`.

- `types.ts`:nine exact row kinds,device-user-scoped selection,raw fields and finite reader contracts.
- `logs.ts`:checked filename selection,strict bounded fixed records,on-demand decoding and shared civil-calendar validation.
- `device.ts`:selected common getters/events/profile and native `.api.connection()` reader tools on the existing pull/worker/wire infrastructure.
- `native-types.ts`,`native.ts`:selected six-pin INFO/file/clock policy and known-list download validation on the single shared `checkme/classic.ts` engine. Compact acquisition reuses `checkme/acquire.ts`.

Native file/control and [selected passive live](../../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-LIVE.md) access are implemented as explicit separate profiles;[Selected ECG/sleep recording bodies](../../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-RECORDINGS.md) are now implemented too;live controls and alternate recording editions remain follow-up work. No SDK/backend or automatic download. LE/Pod/Pro classic file machinery is shared;Monitor/live payloads stay separate. No app account ID is treated as a device user ID. See [list records](../../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO.md),[native contract and sources](../../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-NATIVE.md) and [parent route manifest](../integration.json).

- `live-types.ts`,`live-codec.ts`,`live-native.ts`,`live-device.ts`:passive Pro125Hz ECG/raw pulse/native vital policy over canonical shared43-byte stream infrastructure. No start/stop/query/INFO writes are claimed.

- `recording-types.ts`,`recording.ts`,`recording-device.ts`:strict stored ECG/HR and paired2s sleep profiles,typed finite getters and compact native known-filename acquisition. ECG byte/cursor machinery delegates to canonical `../checkme/ecg21.ts`;native diagnostic flags use `../checkme/ecg-types.ts`.

- `names.ts`:one selected civil recording-name formatter;ECG/daily-check/sleep rows expose nullable `recordingName`. Shared Gregorian checks live in `../checkme/calendar.ts` without per-row Date/Intl allocation. [Name/type/workflow guide](../../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-NAMES.md).

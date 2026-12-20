# BP3 family source ownership

Selected plaintext SDK1.3.9 BP3 data route. Public entry: `health-codec/local/viatom/bp3`;aggregate re-export: `health-codec/local/viatom`. Manufacturer model labels BP3A/B/C/D/E/F/G/H/K/L/Z are explicitly selected configuration,not independent physical acceptance claims.

See [complete API and layouts](../../../../docs/home-health/viatom/blood-pressure/VIATOM-BP3.md), parent [integration.json](../integration.json) and [remaining model queue](../../../../docs/home-health/viatom/VIATOM-SUPPORT.md).

- `types.ts`: model/pin policies,combined live parameters,full index/native outputs,ECG/pressure file shapes and association/clock limits.
- `codec.ts`: shared live125Hz primitives plus combined type4,BP38/ECG46/user indexes,ECG10 and pressure138/v3 variable-width words.
- `native.ts`: E1-only setup,explicit08/06/E4/00 and known-name F2/F3/F4 files on canonical selected GATT/host lifecycle.
- `device.ts`: typed selected ECG/pressure/BP/HR/events/profile getters on one demand cursor.
- `index-device.ts`: finite UID-selected BP/HR/profile results;full native multi-user index stays explicit on `.api`.
- `recording-device.ts`: finite ECG or flat pressure words,explicit caller index context and checked file time.
- `acquisition.ts`: BP3-specific policy/factory callbacks into the canonical parent `file-acquisition.ts` composition.

Shared protocol:parent `request-session.ts`/`command-session.ts`, `file-transfer.ts`, `ownership.ts`, CRC/framing/filename validation. Shared exact cuff fields are decoded once in `cuff-records.ts`;LP-BP2W uses the same reviewed user/base-row and finite acquisition primitives. Source clocks/raw fields and family-specific headers/extensions remain separate. No SDK/backend download,implicit clock/control write or hidden polling. Precise remaining editions/control/history-integrity and physical limits are in the guide.

Parent `native-word-file.ts` now owns the138-byte configuration/variable-width scalar primitives shared by BP3 pressure and OxyII stored PPG. BP3 index association/native acquisition and ECG10 policy remain local;the pressure API is unchanged.

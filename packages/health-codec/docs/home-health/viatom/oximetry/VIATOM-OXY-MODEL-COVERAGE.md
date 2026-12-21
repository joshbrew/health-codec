# Oxy model-policy coverage

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Classic table:35 exact labels](#classic-table35-exact-labels)
- [OxyII table:9 exact labels](#oxyii-table9-exact-labels)
- [Few-line selection with concrete type hints](#few-line-selection-with-concrete-type-hints)
- [Source evidence and verification](#source-evidence-and-verification)

</details>
<!-- end guide navigation -->

The pinned SDK1.3.9 registry's **35 common-Oxy and 9 OxyII selections are now all represented** in the two frozen public model tables. This closes the finite17-selection queue item:12 classic policies and 5 OxyII policies were added without another decoder, transport, file engine or backend.

These are explicit caller-selected protocol policies, not44 new wire protocols or physically accepted devices. Each profile still requires an independently established protocol/radio edition and stable native identity. Other vendor groups, S2/S3/Si and generic historical routes remain documented separately. The selected declared key-reply encrypted automatic baseline is implemented separately. Group 12 stays in progress for the bounded alternate radio/file-contract audit.

## Classic table:35 exact labels

`viatomOxyModelProfiles` from `health-codec/local/viatom/oxy-models` is authoritative. `createViatomOxyModel` / `viatomOxyModelDevice` select profile `oxy-classic-models-sdk139` on classic14839 GATT. The explicitly selected `createViatomFe60` / `viatomFe60Device` facade reuses the same model table and classic engine on FE60/61/62, with profile `oxy-classic-fe60-sdk139`. There is no radio/protocol fallback or compatibility inference from an advertised name.

| Exact `model` | SDK ID | Exact `model` | SDK ID |
| --- | --- | --- | --- |
| O2Ring | 4 | O2M | 25 |
| BabyO2 | 13 | BabyO2N | 29 |
| O2BAND | 2 | WearO2 | 5 |
| SleepU | 6 | Oxylink | 10 |
| KidsO2 | 11 | Oxyfit | 20 |
| OxyRing | 63 | OxyU | 69 |
| CMRing | 66 | O2M-WPS | 101 |
| Oxyfit-WPS | 112 | KidsO2-WPS | 113 |
| O2RingF | 203 | O2Ring-RE | 217 |
| OxyU SE | 225 | SHQFlex | 232 |
| O2 Intg | 233 | MT PO2 | 242 |
| MT PO4 | 243 | O2 | 1 |
| SleepO2 | 3 | O2NCI | 48 |
| BBSM S1 | 64 | AI-S100 | 72 |
| O2S | 170 | Lepu PO6 | 171 |
| BM10 | 182 | JFR1001 | 193 |
| JFK1001 | 197 | OMP | 213 |
| O2R WAVE | 222 |  |  |

The 12 additions are O2, SleepO2, O2NCI, BBSM S1, AI-S100, O2S, Lepu PO6, BM10, JFR1001, JFK1001, OMP and O2R WAVE. Each registry ID maps to the same reviewed2209/`doah.doab` dispatcher and inherits the existing selected classic contract, not an assumed new automatic/encrypted edition.

Naming is exact. SDK `MODEL_CHECKO2` is paired with `BT_NAME_O2:'O2'` and the manufacturer README heading O2; the public selector is **O2**, not CheckO2. `MODEL_RINGO2` pairs with `BT_NAME_RINGO2:'O2NCI'`; the selector is **O2NCI**, not RingO2. `MODEL_SLEEPO2` pairs with `BT_NAME_SPO2:'SleepO2'`. `AI-S100` follows the exact Bluetooth constant; the README's AI S100 typography does not create an alias. O2Ring4, OxyRing63 and O2NCI48 remain distinct policies.

Every added label uses the existing required `expectedInfo` object:own SN, SoftwareVer, HardwareVer and optional BranchCode/native Model with exact native scalar equality. Setup, INFO and file-list refresh recheck these pins. Dynamic calendar, battery and file-list fields stay unpinned. SDK IDs are not inferred native Model values.

Classic native access remains INFO14, parameters17, optional display1B, raw optical1C/00 and native 03/04/05 file transfers. Common getters retain SpO2, HR, display-vs-raw PPG, activity/events/profile; native `.api.connection()` retains all expected methods/raw bytes and clocks. Raw1C returns unsigned 32 IR/red plus signed SDK views/motion or the existing opaque short-ack union. Native downloads use the same awaited observer/bounded START/block/END engine and selected finalized recording reader. [Complete classic I/O](VIATOM-OXY-MODELS.md), [FE60 contract](VIATOM-OXY-FE60.md).

## OxyII table:9 exact labels

`viatomOxy2ModelProfiles` from `health-codec/local/viatom/oxy2-models` is authoritative. Both demand/file and plaintext automatic factories use this one table.

| Exact `model` | SDK ID | Added in this increment |
| --- | --- | --- |
| O2Ring SF | 219 |  |
| O2MP | 220 |  |
| O2Ring SP | 221 |  |
| O2Ring SC | 226 |  |
| O2Ring S | 124 | Yes |
| S8-AW | 144 | Yes |
| Band-WU | 175 | Yes |
| SHQO2Pro | 180 | Yes |
| O2RMed S | 227 | Yes |

Each maps to 1225/`doab.dof` and the reviewed `doab.dofm` E8FB0001/0002/0003 GATT manager. Exact public Bluetooth labels remain canonical; O2Ring-S, SHQO2 Pro and O2RMed-S are not aliases. Model124 already had a generic OxyII baseline; this adds its concrete selected-model hints and familiar factories rather than claiming a new device protocol.

Choose `viatomOxy2ModelDevice` / `createViatomOxy2Model` with profile `oxy2-models-sdk139` for demand04, raw05/0701, read-only config00/batteryE4 and explicit existing F1..F4 file preparation/transfer contracts. Required `expectedInfoPayload` pins stable native binary INFO, using the strict ASCII demand subset. Original ciphertext/decoded bytes remain available when an independently established generic key-reply contract is selected. The model table never chooses authentication or an encrypted firmware profile automatically. [Complete demand/file/crypto I/O](VIATOM-OXY2-MODELS.md).

Choose `viatomOxy2AutomaticDevice` / `createViatomOxy2Automatic` with profile `oxy2-automatic-sdk139-plaintext` for the passive/explicit full-mask17..20 feed workflow. It retains parameter/native sleep, display wave, paired optical IR/red/motion and signed XYZ through one bounded FIFO. Required INFO snapshot and explicit response-counter policy retain the existing SDK UTF-8 automatic identity contract. Only selected getters appear; native tools are INFO, setStreaming, read, metadata, stats and close. Known demand/file/cipher inputs reject rather than being silently accepted. [Complete automatic I/O and lifecycle](VIATOM-OXY2-AUTOMATIC.md).

## Few-line selection with concrete type hints

```js
import { createHealthApi } from 'health-codec/api';
import { viatomOxy2AutomaticDevice } from 'health-codec/local/viatom/oxy2-models';

const ring = createHealthApi({
  ring: viatomOxy2AutomaticDevice(
    { ppg: 'raw-optical', accelerometer: true, profile: true },
    {
      profile: 'oxy2-automatic-sdk139-plaintext',
      model: 'SHQO2Pro',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      expectedInfoPayload: knownNativeInfoBytes,
      responseCounter: 'echo-request',
      streams: {
        parameters: false,
        wave: false,
        ppg: true,
        accelerometer: true,
      },
      source: {
        targetUserId: 'owner',
        connectionId: 'session',
        transport: 'web-bluetooth',
      },
    },
  ),
}).device('ring');
await ring.start({});

try {
  await consume(await ring.getPpg(), await ring.getAccelerometer());
} finally {
  await ring.disconnect();
}
```

`ring.api.connection().metadata()` retains model `'SHQO2Pro'` and SDK ID180. Other strict consumers verify O2NCI48, O2R WAVE222 and O2RMed S227, raw command 1C versus05 types and absent unselected/mutually exclusive methods. No type alias or alternate spelling is added for a model. The expanded tables do not alter native output formats, pins, budgets, file policies, filtering, clocks or the selected workflow. Full unedited data stays alongside common getters.

## Source evidence and verification

The manufacturer artifact remains pinned to LepuDemo commit `c6b54051b44bf4cbc106d03477f252e7964a0b5c`, SDK1.3.9 AAR SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `viatom-coverage.json#sourcePins.oxyPolicyExpansion` records exact MODEL/BT_NAME pairs, registry sets, dispatcher/manager class hashes and the manufacturer README hash. The complete35/9 dispatcher ID sets equal the public table sets after this increment; there are zero remaining policy-table selections within that pinned boundary. Static source inspection does not establish that the pinned SDK represents every current market product. No SDK execution, installation, redistribution or key/signing extraction occurred.

Validation:3 new expansion tests plus 40 affected classic/FE60/OxyII demand/automatic regressions. Existing GATT loops now cover35 classic+35 FE60+9 demand+9 automatic structural setups. New data/file checks exercise all 12 added classic labels through both selected radios and all 5 added OxyII labels through demand/files and plaintext automatic workflows. Four authenticated separate-worker HTTP checks now exercise representative new O2NCI, O2R WAVE, O2RMed S and SHQO2Pro selections with complete raw/native/common typed data. Strict public consumer and package/import audits pass. These are synthetic protocol checks; physical/current-firmware/mobile/sustained recovery acceptance stays priority 1, last.

Model tables and emitted literal hints remain shared; the only runtime change is inert policy data. No optional backend, dependency, worker/server implementation or new public package import is added. Definitions still do no I/O until started. [Authoritative numbered queue](../../../../../../docs/health-codec-priority-queue.md) keeps encrypted automatic work and the bounded radio/file audit separate from this completed table item.

The selected [declared key-reply encrypted automatic baseline](VIATOM-OXY2-ENCRYPTED.md) is now implemented on the same nine-model table. This does not attest every model firmware uses that handshake. The next bounded group 12 task is alternate automatic radio/stored-body auditing.

The bounded audit now confirms common-Oxy `doah.doab` inherits the base four-boolean automatic method as a no-op; `doed()` selects classic/A5 demand, not17..20 compatibility. No additional automatic alias is warranted. The selected [OxyII PpgFile138 stored reader](VIATOM-OXY2-PPG-FILES.md) is implemented with explicit version/type pins and a shared BP3 scalar decoder. Next:common-Oxy A5 demand and S3 stored sleep; group 12 remains active.

The [selected common-Oxy A5/E8FB demand binding](VIATOM-OXY-A5.md) is now implemented over this same35-label table. It preserves typed SDK12 config, 02 native parameters/optional sleep and raw/common data, plus A5 transfers with classic OxyFile bodies. Wire family oxy2 does not select an OxyII stored-body decoder. Group 12 now proceeds to S3 stored sleep.

[Selected S3 stored sleep/files](VIATOM-OXY-S3-RECORDINGS.md) now implements both explicit native layouts and clean classic/A5 acquisition. The final bounded group 12 audit identifies S2 modern `dofc` and S2 classic/Si `dofd` file bindings as next; no unsupported body/model aliases are inferred.

The bounded group 12 radio/stored/file audit is complete for the selected contracts. [S2/Si own file bindings](VIATOM-OXY-S2-SI-FILES.md) retain distinct model/wire/body identity, including shared native sleep data without S3 relabeling.12/15 relevant vendor groups are implemented; group 13 ECG/monitor variants next.

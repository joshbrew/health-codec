# Wellue/Viatom original model inventory

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Dispositions and setup](#dispositions-and-setup)
- [Remaining implementation and source corrections](#remaining-implementation-and-source-corrections)
- [Original127 source labels](#original127-source-labels)
- [Additional SDK selections](#additional-sdk-selections)
- [Reproduce the source audit](#reproduce-the-source-audit)

</details>
<!-- end guide navigation -->

Generated from `viatom-coverage.json#supportAudit.models`; this is a report, not a second label/route owner. Run `node scripts/check-viatom-inventory.mjs --write` after updating the ledger; run without `--write` to check it.

All **127 original manufacturer labels** are accounted for: **84 named selections**, **42 explicit shared-profile routes**, **1 separate-scope labels**, **0 remaining implementations**. **38 additional existing SDK selections** are listed separately. These are conditional code/protocol routes, not 127 independently accepted devices, firmware versions or clinical claims.

Original source: [manufacturer README](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md), commit `c6b54051b44bf4cbc106d03477f252e7964a0b5c`, Git blob `afd9082ebe904ec638675cd1417c5cf4440fc2f1`. The source spellings/order/constants are retained verbatim, including mistakes. SDK constants/registry were independently checked against the pinned1.3.9 archive; hashes and registry digest are in `sourcePins.originalModelInventory`.

## Dispositions and setup

- **implemented-selection**: choose the exact existing model-table selection shown. Different source/selection spellings are explicit; no runtime alias was added.
- **implemented-profile**: use the existing documented profile, exact required INFO/serial/branch/firmware/response pins and caller-selected transport. Shared source dispatch alone does not select the profile or prove arbitrary firmware compatibility. SDK model ID is not assumed to equal a reported INFO deviceType.
- **remaining**: listed implementation work remains unresolved; this disposition prevents selected source-inventory closure.
- **separate-scope**: veterinary relevance remains separate from the human-health queue. Available shared codecs do not silently establish veterinary product acceptance.

Every route keeps its guide's units, clocks, raw/native data, source-specific limitations, ownership and finite/stream lifecycle. BLE/host-link or saved-byte access does not add WPS/WiFi/cloud/ClassicSPP access. Encryption is supported only where a separate reviewed contract is explicitly implemented; the native ventilator encryption gate remains open. Real-device/current-firmware/mobile/USB/throughput/recovery acceptance remains priority 1, last. No SDK/backend download, new import or dependency is required by this report.

## Remaining implementation and source corrections

- **Vetcorder / SDK45**: Vetcorder is the veterinary label grouped with CheckADV. Shared fixed 43-byte explicit codec exists but this human-health inventory does not silently count veterinary model acceptance.
- **PC-68B / SDK54**: README MODEL_PC68B is absent; actual SDK constant MODEL_PC_68B=54 routes to doab.dofg. Original spelling is retained rather than normalized.

Every original human label now has an explicit selected binding:126 human source labels plus 1 separate veterinary label; 38 additional SDK selections remain separately counted. BS1 live/native/stored-source/access audits are complete for its selected plaintext baseline. BS1 and ventilator native encrypted sessions remain requires-session-contract, not implemented; BS1 stored content remains uninterpreted. All 15 selected Wellue model groups are reconciled; this is not all-firmware/device/physical acceptance. Next actionable priority:3 Sleep/PAP, ResMed.

## Original127 source labels

| # | Original label | Original constant → SDK constant / ID | Source handler | Health-codec route | Disposition / additional limits |
| --- | --- | --- | --- | --- | --- |
| 1 | AirBP | `MODEL_AIRBP` / 153 | `doab/doae` | `viatomAirBpDevice`; profile `airbp-sdk139` ([guide](blood-pressure/VIATOM-AIRBP.md)) | implemented-profile |
| 2 | AOJ-20A | `MODEL_AOJ20A` / 18 | `doab/doaf` | `viatomAoj20aDevice`; profile `aoj20a-sdk139-readonly` ([guide](VIATOM-AOJ20A.md)) | implemented-profile |
| 3 | AP-20 | `MODEL_AP20` / 41 | `doab/doah` | `viatomAp20Device`; model `AP-20` ([guide](VIATOM-AP20.md)) | implemented-selection |
| 4 | AP-20-WPS | `MODEL_AP20_WPS` / 100 | `doab/doah` | `viatomAp20Device`; model `AP-20-WPS` ([guide](VIATOM-AP20.md)) | implemented-selection |
| 5 | Bioland-BGM | `MODEL_BIOLAND_BGM` / 82 | `doab/doak` | `viatomBiolandDevice`; profile `bioland-bgm-sdk139` ([guide](VIATOM-BIOLAND.md)) | implemented-profile: Only explicit SDK1001 Bioland write route; README1003 conflict remains documented, without probing/fallback. |
| 6 | BP2 | `MODEL_BP2` / 19 | `doab/doam` | `viatomBp2Device`; profile `bp2-sdk139-rt` ([guide](blood-pressure/VIATOM-BP2-NATIVE.md)) | implemented-profile: Shared manufacturer BP2/BP2A/BP2T API and registry handler; only caller-reviewed bp2-sdk139-rt INFO/serial/branch/firmware/response pins, not arbitrary firmware. Reported INFO deviceType is not assumed to equal SDK model ID. |
| 7 | BP2A | `MODEL_BP2A` / 23 | `doab/doam` | `viatomBp2Device`; profile `bp2-sdk139-rt` ([guide](blood-pressure/VIATOM-BP2-NATIVE.md)) | implemented-profile: Shared manufacturer BP2/BP2A/BP2T API and registry handler; only caller-reviewed bp2-sdk139-rt INFO/serial/branch/firmware/response pins, not arbitrary firmware. Reported INFO deviceType is not assumed to equal SDK model ID. |
| 8 | BP2T | `MODEL_BP2T` / 31 | `doab/doam` | `viatomBp2Device`; profile `bp2-sdk139-rt` ([guide](blood-pressure/VIATOM-BP2-NATIVE.md)) | implemented-profile: Shared manufacturer BP2/BP2A/BP2T API and registry handler; only caller-reviewed bp2-sdk139-rt INFO/serial/branch/firmware/response pins, not arbitrary firmware. Reported INFO deviceType is not assumed to equal SDK model ID. |
| 9 | BP2W | `MODEL_BP2W` / 32 | `doab/dob` | `viatomBp2wDevice`; profile `bp2w-sdk139-rt` ([guide](blood-pressure/VIATOM-BP2W.md)) | implemented-profile |
| 10 | BP3A | `MODEL_BP3A` / 118 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3A` ([guide](blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 11 | BP3B | `MODEL_BP3B` / 119 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3B` ([guide](blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 12 | BP3C | `MODEL_BP3C` / 155 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3C` ([guide](blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 13 | BP3D | `MODEL_BP3D` / 135 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3D` ([guide](blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 14 | BP3E | `MODEL_BP3E` / 156 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3E` ([guide](blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 15 | BP3F | `MODEL_BP3F` / 136 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3F` ([guide](blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 16 | BP3G | `MODEL_BP3G` / 137 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3G` ([guide](blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 17 | BP3H | `MODEL_BP3H` / 157 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3H` ([guide](blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 18 | BP3K | `MODEL_BP3K` / 158 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3K` ([guide](blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 19 | BP3L | `MODEL_BP3L` / 164 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3L` ([guide](blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 20 | BP3Z | `MODEL_BP3Z` / 159 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3Z` ([guide](blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 21 | BPM-188 | `MODEL_BPM` / 26 | `doab/dobd` | `viatomBpm188Device`; profile `bpm188-sdk139` ([guide](blood-pressure/VIATOM-BPM188.md)) | implemented-profile |
| 22 | Checkme | `MODEL_CHECKME` / 91 | `doab/dobi` | `viatomCheckmeProLogDevice`; profile `checkme-pro-classic-v1` ([guide](monitors/VIATOM-CHECKME-PRO-NATIVE.md)) | implemented-profile |
| 23 | CheckmeLE | `MODEL_CHECKME_LE` / 56 | `doab/dobj` | `viatomCheckmeLeLogDevice`; profile `checkme-le-classic-v1` ([guide](monitors/VIATOM-CHECKME-LE-NATIVE.md)) | implemented-profile |
| 24 | Vetcorder | `MODEL_VETCORDER` / 45 | `doab/dogi` | [Separate veterinary scope](monitors/VIATOM-CHECKME-MONITOR.md) | separate-scope |
| 25 | CheckADV | `MODEL_CHECK_ADV` / 61 | `doab/dogi` | `viatomCheckmeMonitorDevice`; profile `checkme-monitor-a55a43-v1` ([guide](monitors/VIATOM-CHECKME-MONITOR.md)) | implemented-profile |
| 26 | Checkme Pod | `MODEL_CHECK_POD` / 22 | `doab/dobl` | `viatomCheckmePodDevice`; profile `checkme-pod-classic-v1` ([guide](monitors/VIATOM-CHECKME-POD.md)) | implemented-profile: Shared classic Pod data/file profile with exact native INFO pins. WPS label does not implement WiFi/cloud provisioning. |
| 27 | Checkme Pod-WPS | `MODEL_CHECKME_POD_WPS` / 114 | `doab/dobl` | `viatomCheckmePodDevice`; profile `checkme-pod-classic-v1` ([guide](monitors/VIATOM-CHECKME-POD.md)) | implemented-profile: Shared classic Pod data/file profile with exact native INFO pins. WPS label does not implement WiFi/cloud provisioning. |
| 28 | ER1 | `MODEL_ER1` / 7 | `doab/docd` | `viatomEcgModelDevice`; model `ER1` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 29 | VBeat | `MODEL_ER1_N` / 16 | `doab/docd` | `viatomEcgModelDevice`; model `VBeat` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 30 | HHM1 | `MODEL_HHM1` / 73 | `doab/docd` | `viatomEcgModelDevice`; model `HHM1` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 31 | ER1S | `MODEL_ER1S` / 127 | `doab/docd` | `viatomEcgModelDevice`; model `ER1S` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 32 | ER1-S | `MODEL_ER1_S` / 145 | `doab/docd` | `viatomEcgModelDevice`; model `ER1-S` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 33 | ER1-H | `MODEL_ER1_H` / 146 | `doab/docd` | `viatomEcgModelDevice`; model `ER1-H` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 34 | ER1-W | `MODEL_ER1_W` / 147 | `doab/docd` | `viatomEcgModelDevice`; model `ER1-W` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 35 | ER1-L | `MODEL_ER1_L` / 148 | `doab/docd` | `viatomEcgModelDevice`; model `ER1-L` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 36 | ER2 | `MODEL_ER2` / 33 | `doab/docf` | `viatomEcgModelDevice`; model `ER2` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 37 | LP ER2 | `MODEL_LP_ER2` / 77 | `doab/docf` | `viatomEcgModelDevice`; model `LP ER2` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 38 | DuoEK | `MODEL_DUOEK` / 8 | `doab/docf` | `viatomEcgModelDevice`; model `DuoEK` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 39 | HHM2 | `MODEL_HHM2` / 74 | `doab/docf` | `viatomEcgModelDevice`; model `HHM2` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 40 | HHM3 | `MODEL_HHM3` / 75 | `doab/docf` | `viatomEcgModelDevice`; model `HHM3` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 41 | ER2-S | `MODEL_ER2_S` / 149 | `doab/docf` | `viatomEcgModelDevice`; model `ER2-S` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 42 | ER3 | `MODEL_ER3` / 95 | `doab/doch` | `viatomEcgModelDevice`; model `ER3` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 43 | M12 | `MODEL_M12` / 152 | `doab/doch` | `viatomEcgModelDevice`; model `M12` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 44 | Lepod | `MODEL_LEPOD` / 96 | `doab/doef` | `viatomEcgModelDevice`; model `Lepod` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 45 | Lepod Pro | `MODEL_LEPOD_PRO` / 151 | `doab/doef` | `viatomEcgModelDevice`; model `Lepod Pro` ([guide](ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 46 | ECN | `MODEL_ECN` / 110 | `doab/doca` | `viatomEcnDevice`; profile `ecn-sdk139-demand` ([guide](VIATOM-ECN.md)) | implemented-profile |
| 47 | FHR-666(BLE) | `MODEL_FHR` / 28 | `doab/docm` | `viatomFhr666Device`; profile `fhr666-sdk139` ([guide](VIATOM-FHR666.md)) | implemented-profile |
| 48 | LEM1 | `MODEL_LEM` / 27 | `doab/doec` | `viatomLemDevice`; profile `lem1-sdk139-readonly` ([guide](VIATOM-LEM.md)) | implemented-profile |
| 49 | LP-BP2W | `MODEL_LP_BP2W` / 52 | `doab/doei` | `viatomLpBp2wDevice`; profile `lpbp2w-sdk139-rt` ([guide](blood-pressure/VIATOM-LP-BP2W.md)) | implemented-profile |
| 50 | LPM311 | `MODEL_LPM311` / 78 | `doab/doek` | `viatomLpm311Device`; profile `lpm311-sdk139` ([guide](VIATOM-LPM311.md)) | implemented-profile |
| 51 | O2Ring | `MODEL_O2RING` / 4 | `doah/doab` | `viatomOxyModelDevice`; model `O2Ring` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 52 | O2M | `MODEL_O2M` / 25 | `doah/doab` | `viatomOxyModelDevice`; model `O2M` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 53 | BabyO2 | `MODEL_BABYO2` / 13 | `doah/doab` | `viatomOxyModelDevice`; model `BabyO2` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 54 | BabyO2N | `MODEL_BABYO2N` / 29 | `doah/doab` | `viatomOxyModelDevice`; model `BabyO2N` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 55 | O2 | `MODEL_CHECKO2` / 1 | `doah/doab` | `viatomOxyModelDevice`; model `O2` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 56 | SleepO2 | `MODEL_SLEEPO2` / 3 | `doah/doab` | `viatomOxyModelDevice`; model `SleepO2` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 57 | O2BAND | `MODEL_SNOREO2` / 2 | `doah/doab` | `viatomOxyModelDevice`; model `O2BAND` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 58 | WearO2 | `MODEL_WEARO2` / 5 | `doah/doab` | `viatomOxyModelDevice`; model `WearO2` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 59 | SleepU | `MODEL_SLEEPU` / 6 | `doah/doab` | `viatomOxyModelDevice`; model `SleepU` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 60 | Oxylink | `MODEL_OXYLINK` / 10 | `doah/doab` | `viatomOxyModelDevice`; model `Oxylink` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 61 | KidsO2 | `MODEL_KIDSO2` / 11 | `doah/doab` | `viatomOxyModelDevice`; model `KidsO2` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 62 | Oxyfit | `MODEL_OXYFIT` / 20 | `doah/doab` | `viatomOxyModelDevice`; model `Oxyfit` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 63 | OxyRing | `MODEL_OXYRING` / 63 | `doah/doab` | `viatomOxyModelDevice`; model `OxyRing` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 64 | BBSM S1 | `MODEL_BBSM_S1` / 64 | `doah/doab` | `viatomOxyModelDevice`; model `BBSM S1` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 65 | BBSM S2 | `MODEL_BBSM_S2` / 65 | `doah/doad` | `viatomS2Device`; profile `oxy-s2-sdk139-plaintext` ([guide](oximetry/VIATOM-OXY-S2.md)) | implemented-profile |
| 66 | OxyU | `MODEL_OXYU` / 69 | `doah/doab` | `viatomOxyModelDevice`; model `OxyU` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 67 | AI S100 | `MODEL_AI_S100` / 72 | `doah/doab` | `viatomOxyModelDevice`; model `AI-S100` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection; Use the explicit selection shown; original manufacturer label is preserved and no runtime alias was added. |
| 68 | O2M-WPS | `MODEL_O2M_WPS` / 101 | `doah/doab` | `viatomOxyModelDevice`; model `O2M-WPS` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 69 | CMRing | `MODEL_CMRING` / 66 | `doah/doab` | `viatomOxyModelDevice`; model `CMRing` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 70 | Oxyfit-WPS | `MODEL_OXYFIT_WPS` / 112 | `doah/doab` | `viatomOxyModelDevice`; model `Oxyfit-WPS` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 71 | KidsO2-WPS | `MODEL_KIDSO2_WPS` / 113 | `doah/doab` | `viatomOxyModelDevice`; model `KidsO2-WPS` ([guide](oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 72 | BBSM S3 | `MODEL_BBSM_S3` / 199 | `doah/doaf` | `viatomS3Device`; profile `oxy-s3-sdk139-plaintext` ([guide](oximetry/VIATOM-OXY-S3.md)) | implemented-profile |
| 73 | O2Ring S | `MODEL_O2RING_S` / 124 | `doab/dof` | `viatomOxy2ModelDevice`; model `O2Ring S` ([guide](oximetry/VIATOM-OXY2-MODELS.md)) | implemented-selection: Explicit OxyII model/pins and declared plaintext or reviewed key-reply contract only; HID support is separately restricted to reviewed O2Ring-S HID64/report0. |
| 74 | S8-AW | `MODEL_S8_AW` / 144 | `doab/dof` | `viatomOxy2ModelDevice`; model `S8-AW` ([guide](oximetry/VIATOM-OXY2-MODELS.md)) | implemented-selection: Explicit OxyII model/pins and declared plaintext or reviewed key-reply contract only; HID support is separately restricted to reviewed O2Ring-S HID64/report0. |
| 75 | Band-WU | `MODEL_BAND_WU` / 175 | `doab/dof` | `viatomOxy2ModelDevice`; model `Band-WU` ([guide](oximetry/VIATOM-OXY2-MODELS.md)) | implemented-selection: Explicit OxyII model/pins and declared plaintext or reviewed key-reply contract only; HID support is separately restricted to reviewed O2Ring-S HID64/report0. |
| 76 | SHQO2Pro | `MODEL_SHQO2_PRO` / 180 | `doab/dof` | `viatomOxy2ModelDevice`; model `SHQO2Pro` ([guide](oximetry/VIATOM-OXY2-MODELS.md)) | implemented-selection: Explicit OxyII model/pins and declared plaintext or reviewed key-reply contract only; HID support is separately restricted to reviewed O2Ring-S HID64/report0. |
| 77 | BBSM BS1 | `MODEL_BBSM_BS1` / 185 | `doab/doaj` | `viatomBs1Device`; profile `bbsm-bs1-sdk139-plaintext-readonly` ([guide](VIATOM-BBSM-BS1.md)) | implemented-profile: Explicit caller-established plaintext readonly profile; native encryption requires-session-contract; stored FileContent uninterpreted; no firmware/physical acceptance. |
| 78 | PF-10AW-1 | `MODEL_PF_10AW_1` / 123 | `doab/dofl` | `viatomPf10Aw1Device`; model `PF-10AW-1` ([guide](VIATOM-PF10AW1.md)) | implemented-selection |
| 79 | PF-10BWS | `MODEL_PF_10BWS` / 126 | `doab/dofl` | `viatomPf10Aw1Device`; model `PF-10BWS` ([guide](VIATOM-PF10AW1.md)) | implemented-selection |
| 80 | SA10AW-PU | `MODEL_SA10AW_PU` / 133 | `doab/dofl` | `viatomPf10Aw1Device`; model `SA10AW-PU` ([guide](VIATOM-PF10AW1.md)) | implemented-selection |
| 81 | PF10BW-VE | `MODEL_PF10BW_VE` / 134 | `doab/dofl` | `viatomPf10Aw1Device`; model `PF10BW-VE` ([guide](VIATOM-PF10AW1.md)) | implemented-selection |
| 82 | PC-60FW | `MODEL_PC60FW` / 30 | `doab/dofd` | `viatomPc60Device`; model `PC-60FW` ([guide](oximetry/VIATOM-PC60.md)) | implemented-selection |
| 83 | POD-1 | `MODEL_POD_1W` / 37 | `doab/dofd` | `viatomPfPodDevice`; model `POD-1` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 84 | S5W | `MODEL_S5W` / 70 | `doab/dofd` | `viatomPfPodDevice`; model `S5W` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 85 | S6W | `MODEL_S6W` / 80 | `doab/dofd` | `viatomPfPodDevice`; model `S6W` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 86 | S6W1 | `MODEL_S6W1` / 84 | `doab/dofd` | `viatomPfPodDevice`; model `S6W1` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 87 | S7W | `MODEL_S7W` / 81 | `doab/dofd` | `viatomPfPodDevice`; model `S7W` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 88 | S7BW | `MODEL_S7BW` / 83 | `doab/dofd` | `viatomPfPodDevice`; model `S7BW` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 89 | PF-10 | `MODEL_PF_10` / 57 | `doab/dofd` | `viatomPfPodDevice`; model `PF-10` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 90 | PF-10AW | `MODEL_PF_10AW` / 85 | `doab/dofd` | `viatomPfPodDevice`; model `PF-10AW` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 91 | PF-10AW1 | `MODEL_PF_10AW1` / 86 | `doab/dofd` | `viatomPfPodDevice`; model `PF-10AW1` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 92 | PF-10BW | `MODEL_PF_10BW` / 87 | `doab/dofd` | `viatomPfPodDevice`; model `PF-10BW` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 93 | PF-10BW1 | `MODEL_PF_10BW1` / 88 | `doab/dofd` | `viatomPfPodDevice`; model `PF-10BW1` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 94 | PC-60NW-1 | `MODEL_PC_60NW_1` / 36 | `doab/dofd` | `viatomPc60Device`; model `PC-60NW-1` ([guide](oximetry/VIATOM-PC60.md)) | implemented-selection |
| 95 | POD-2B | `MODEL_POD2B` / 35 | `doab/dofd` | `viatomPfPodDevice`; model `POD-2B` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 96 | PF-20 | `MODEL_PF_20` / 58 | `doab/dofd` | `viatomPfPodDevice`; model `PF-20` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 97 | PF-20B | `MODEL_PF_20B` / 90 | `doab/dofd` | `viatomPfPodDevice`; model `PF-20B` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 98 | PF-20AW | `MODEL_PF_20AW` / 89 | `doab/dofd` | `viatomPfPodDevice`; model `PF-20AW` ([guide](VIATOM-PF-POD.md)) | implemented-selection |
| 99 | OxySmart | `MODEL_OXYSMART` / 14 | `doab/dofd` | `viatomOxySmartDevice`; model `OxySmart` ([guide](oximetry/VIATOM-OXYSMART.md)) | implemented-selection |
| 100 | PC-66B | `MODEL_PC66B` / 42 | `doab/dofd` | `viatomPc66Device`; model `PC-66B` ([guide](oximetry/VIATOM-PC66.md)) | implemented-selection |
| 101 | PC-60NW_SN | `MODEL_PC_60NW` / 60 | `doab/dofd` | `viatomPc60Device`; model `PC-60NW_SN` ([guide](oximetry/VIATOM-PC60.md)) | implemented-selection |
| 102 | PC-60NW | `MODEL_PC_60NW_NO_SN` / 109 | `doab/dofd` | `viatomPc60Device`; model `PC-60NW` ([guide](oximetry/VIATOM-PC60.md)) | implemented-selection |
| 103 | PC-60NW_BLE | `MODEL_PC60NW_BLE` / 97 | `doab/dofd` | `viatomPc60Device`; model `PC-60NW_BLE` ([guide](oximetry/VIATOM-PC60.md)) | implemented-selection |
| 104 | PC-60NW-WPS | `MODEL_PC60NW_WPS` / 98 | `doab/dofd` | `viatomPc60Device`; model `PC-60NW-WPS` ([guide](oximetry/VIATOM-PC60.md)) | implemented-selection |
| 105 | PC-68B | `MODEL_PC68B` → `MODEL_PC_68B` / 54 | `doab/dofg` | `viatomPc68Device`; profile `pc68-sdk139` ([guide](oximetry/VIATOM-PC68.md)) | implemented-profile |
| 106 | PC80B | `MODEL_PC80B` / 43 | `doab/dofj` | `viatomPc80Device`; profile `pc80b-150hz-v1` ([guide](ecg/VIATOM-PC80-NATIVE.md)) | implemented-profile: Shared pinned PC80 native/host-feed profile; source spelling including final colon retained. No ClassicSPP/alternate radio inferred from model label. |
| 107 | PC80B-BLE | `MODEL_PC80B_BLE` / 92 | `doab/dofj` | `viatomPc80Device`; profile `pc80b-150hz-v1` ([guide](ecg/VIATOM-PC80-NATIVE.md)) | implemented-profile: Shared pinned PC80 native/host-feed profile; source spelling including final colon retained. No ClassicSPP/alternate radio inferred from model label. |
| 108 | PC80B_BLE: | `MODEL_PC80B_BLE2` / 102 | `doab/dofj` | `viatomPc80Device`; profile `pc80b-150hz-v1` ([guide](ecg/VIATOM-PC80-NATIVE.md)) | implemented-profile: Shared pinned PC80 native/host-feed profile; source spelling including final colon retained. No ClassicSPP/alternate radio inferred from model label. |
| 109 | PC-100 | `MODEL_PC100` / 17 | `doab/dofa` | `viatomPc100Device`; profile `pc100-sdk139` ([guide](monitors/VIATOM-PC100.md)) | implemented-profile |
| 110 | PC_300SNT | `MODEL_PC300` / 55 | `doab/dofc` | `viatomPc300Device`; model `PC_300SNT` ([guide](monitors/VIATOM-PC300-MODELS.md)) | implemented-selection |
| 111 | PC_300SNT-BLE | `MODEL_PC300_BLE` / 94 | `doab/dofc` | `viatomPc300Device`; model `PC_300SNT-BLE` ([guide](monitors/VIATOM-PC300-MODELS.md)) | implemented-selection |
| 112 | GM_300SNT | `MODEL_GM_300SNT` / 111 | `doab/dofc` | `viatomPc300Device`; model `GM_300SNT` ([guide](monitors/VIATOM-PC300-MODELS.md)) | implemented-selection |
| 113 | PoctorM3102 | `MODEL_POCTOR_M3102` / 79 | `doab/dofn` | `viatomPoctorDevice`; profile `poctor-m3102-sdk139` ([guide](VIATOM-POCTOR.md)) | implemented-profile |
| 114 | Pulsebit | `MODEL_PULSEBITEX` / 9 | `doab/doga` | `viatomPulsebitRecordingDevice`; model `Pulsebit` ([guide](ecg/VIATOM-PULSEBIT-NATIVE.md)) | implemented-selection |
| 115 | HHM4 | `MODEL_HHM4` / 76 | `doab/doga` | `viatomPulsebitRecordingDevice`; model `HHM4` ([guide](ecg/VIATOM-PULSEBIT-NATIVE.md)) | implemented-selection |
| 116 | SP-20 | `MODEL_SP20` / 51 | `doab/dogb` | `viatomSp20Device`; model `SP-20` ([guide](oximetry/VIATOM-SP20.md)) | implemented-selection |
| 117 | SP-20-BLE | `MODEL_SP20_BLE` / 93 | `doab/dogb` | `viatomSp20Device`; model `SP-20-BLE` ([guide](oximetry/VIATOM-SP20.md)) | implemented-selection |
| 118 | SP-20-WPS | `MODEL_SP20_WPS` / 99 | `doab/dogb` | `viatomSp20Device`; model `SP-20-WPS` ([guide](oximetry/VIATOM-SP20.md)) | implemented-selection |
| 119 | R20 | `MODEL_R20` / 107 | `doab/dogh` | `viatomVentilatorDevice`; model `R20` ([guide](VIATOM-VENTILATOR.md)) | implemented-selection: Selected plaintext read-only baseline only; native encrypted bootstrap remains requires-session-contract. |
| 120 | R21 | `MODEL_R21` / 115 | `doab/dogh` | `viatomVentilatorDevice`; model `R21` ([guide](VIATOM-VENTILATOR.md)) | implemented-selection: Selected plaintext read-only baseline only; native encrypted bootstrap remains requires-session-contract. |
| 121 | R10 | `MODEL_R10` / 116 | `doab/dogh` | `viatomVentilatorDevice`; model `R10` ([guide](VIATOM-VENTILATOR.md)) | implemented-selection: Selected plaintext read-only baseline only; native encrypted bootstrap remains requires-session-contract. |
| 122 | R11 | `MODEL_R11` / 117 | `doab/dogh` | `viatomVentilatorDevice`; model `R11` ([guide](VIATOM-VENTILATOR.md)) | implemented-selection: Selected plaintext read-only baseline only; native encrypted bootstrap remains requires-session-contract. |
| 123 | LERES | `MODEL_LERES` / 108 | `doab/dogh` | `viatomVentilatorDevice`; model `LERES` ([guide](VIATOM-VENTILATOR.md)) | implemented-selection: Selected plaintext read-only baseline only; native encrypted bootstrap remains requires-session-contract. |
| 124 | VTM 20F | `MODEL_TV221U` / 15 | `doab/dogk` | `viatomVtm20fDevice`; profile `vtm20f-sdk139` ([guide](VIATOM-VTM20F.md)) | implemented-profile |
| 125 | VTM AD5 | `MODEL_VTM_AD5` / 50 | `doab/doa` | `viatomAd5Device`; profile `vtm-ad5-sdk139` ([guide](VIATOM-AD5.md)) | implemented-profile |
| 126 | MD1000AF4 | `MODEL_FETAL` / 12 | `doab/doa` | `viatomMd1000Device`; profile `md1000af4-sdk139` ([guide](VIATOM-MD1000.md)) | implemented-profile |
| 127 | VCOMIN | `MODEL_VCOMIN` / 21 | `doab/dogf` | `viatomVcominDevice`; profile `vcomin-sdk139` ([guide](VIATOM-VCOMIN.md)) | implemented-profile |

## Additional SDK selections

These existing selections were outside the original127 README heading labels; they do not increase the original source count or imply additional wire protocols.

| Selection | SDK constant / ID | Source handler | Existing route |
| --- | --- | --- | --- |
| O2NCI | `MODEL_RINGO2` / 48 | `doah/doab` | `viatomOxyModelDevice`; model `O2NCI` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |
| PC-200-BLE | `MODEL_PC200_BLE` / 104 | `doab/dofc` | `viatomPc300Device`; model `PC-200-BLE` ([guide](monitors/VIATOM-PC300-MODELS.md)) |
| Si PO6 | `MODEL_SI_PO6` / 120 | `doah/doah` | `viatomSiDevice`; model `Si PO6` ([guide](oximetry/VIATOM-OXY-SI.md)) |
| CMI_PC303 | `MODEL_CMI_PC303` / 122 | `doab/dofc` | `viatomPc300Device`; model `CMI_PC303` ([guide](monitors/VIATOM-PC300-MODELS.md)) |
| GM_300SNT-BLE | `MODEL_GM_300SNT_BLE` / 128 | `doab/dofc` | `viatomPc300Device`; model `GM_300SNT-BLE` ([guide](monitors/VIATOM-PC300-MODELS.md)) |
| Si PO2 | `MODEL_SI_PO2` / 130 | `doah/doah` | `viatomSiDevice`; model `Si PO2` ([guide](oximetry/VIATOM-OXY-SI.md)) |
| POD-1W-WU | `MODEL_POD_1W_WU` / 140 | `doab/dofd` | `viatomPfPodDevice`; model `POD-1W-WU` ([guide](VIATOM-PF-POD.md)) |
| S5W-VU | `MODEL_S5W_VU` / 141 | `doab/dofd` | `viatomPfPodDevice`; model `S5W-VU` ([guide](VIATOM-PF-POD.md)) |
| PC66B-VE | `MODEL_PC66B_VE` / 162 | `doab/dofd` | `viatomPc66Device`; model `PC66B-VE` ([guide](oximetry/VIATOM-PC66.md)) |
| CMTouch | `MODEL_CM_TOUCH` / 165 | `doab/docf` | `viatomEcgModelDevice`; model `CMTouch` ([guide](ecg/VIATOM-ECG-MODELS.md)) |
| LEPU-ER2 | `MODEL_LEPU_ER2` / 168 | `doab/docf` | `viatomEcgModelDevice`; model `LEPU-ER2` ([guide](ecg/VIATOM-ECG-MODELS.md)) |
| O2S | `MODEL_O2S` / 170 | `doah/doab` | `viatomOxyModelDevice`; model `O2S` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |
| Lepu PO6 | `MODEL_LEPU_PO6` / 171 | `doah/doab` | `viatomOxyModelDevice`; model `Lepu PO6` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |
| Si PO4 | `MODEL_SI_PO4` / 174 | `doah/doah` | `viatomSiDevice`; model `Si PO4` ([guide](oximetry/VIATOM-OXY-SI.md)) |
| M5 | `MODEL_M5` / 176 | `doab/doch` | `viatomEcgModelDevice`; model `M5` ([guide](ecg/VIATOM-ECG-MODELS.md)) |
| PF10AW-ME | `MODEL_PF10AW_ME` / 181 | `doab/dofl` | `viatomPf10Aw1Device`; model `PF10AW-ME` ([guide](VIATOM-PF10AW1.md)) |
| BM10 | `MODEL_BM10` / 182 | `doah/doab` | `viatomOxyModelDevice`; model `BM10` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |
| LEPU ER1 | `MODEL_LEPU_ER1` / 184 | `doab/docd` | `viatomEcgModelDevice`; model `LEPU ER1` ([guide](ecg/VIATOM-ECG-MODELS.md)) |
| PC-200 | `MODEL_PC200` / 186 | `doab/dofc` | `viatomPc300Device`; model `PC-200` ([guide](monitors/VIATOM-PC300-MODELS.md)) |
| QC-200 | `MODEL_QC200` / 187 | `doab/dofc` | `viatomPc300Device`; model `QC-200` ([guide](monitors/VIATOM-PC300-MODELS.md)) |
| DUAL-SPP | `MODEL_DUAL_SPP` / 191 | `doab/dofc` | `viatomPc300Device`; model `DUAL-SPP` ([guide](monitors/VIATOM-PC300-MODELS.md)) |
| JFR1001 | `MODEL_JFR1001` / 193 | `doah/doab` | `viatomOxyModelDevice`; model `JFR1001` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |
| JFK1001 | `MODEL_JFK1001` / 197 | `doah/doab` | `viatomOxyModelDevice`; model `JFK1001` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |
| O2RingF | `MODEL_O2RINGF` / 203 | `doah/doab` | `viatomOxyModelDevice`; model `O2RingF` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |
| OMP | `MODEL_OMP` / 213 | `doah/doab` | `viatomOxyModelDevice`; model `OMP` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |
| O2Ring-RE | `MODEL_O2RING_RE` / 217 | `doah/doab` | `viatomOxyModelDevice`; model `O2Ring-RE` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |
| O2Ring SF | `MODEL_O2RING_SF` / 219 | `doab/dof` | `viatomOxy2ModelDevice`; model `O2Ring SF` ([guide](oximetry/VIATOM-OXY2-MODELS.md)) |
| O2MP | `MODEL_O2MP` / 220 | `doab/dof` | `viatomOxy2ModelDevice`; model `O2MP` ([guide](oximetry/VIATOM-OXY2-MODELS.md)) |
| O2Ring SP | `MODEL_O2RING_SP` / 221 | `doab/dof` | `viatomOxy2ModelDevice`; model `O2Ring SP` ([guide](oximetry/VIATOM-OXY2-MODELS.md)) |
| O2R WAVE | `MODEL_O2R_WAVE` / 222 | `doah/doab` | `viatomOxyModelDevice`; model `O2R WAVE` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |
| OxyU SE | `MODEL_OXYU_SE` / 225 | `doah/doab` | `viatomOxyModelDevice`; model `OxyU SE` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |
| O2Ring SC | `MODEL_O2RING_SC` / 226 | `doab/dof` | `viatomOxy2ModelDevice`; model `O2Ring SC` ([guide](oximetry/VIATOM-OXY2-MODELS.md)) |
| O2RMed S | `MODEL_O2RMED_S` / 227 | `doab/dof` | `viatomOxy2ModelDevice`; model `O2RMed S` ([guide](oximetry/VIATOM-OXY2-MODELS.md)) |
| EZY-HB-01 | `MODEL_EZY_HB_01` / 229 | `doab/docf` | `viatomEcgModelDevice`; model `EZY-HB-01` ([guide](ecg/VIATOM-ECG-MODELS.md)) |
| SHQFlex | `MODEL_SHQFLEX` / 232 | `doah/doab` | `viatomOxyModelDevice`; model `SHQFlex` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |
| O2 Intg | `MODEL_O2_INTG` / 233 | `doah/doab` | `viatomOxyModelDevice`; model `O2 Intg` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |
| MT PO2 | `MODEL_MT_PO2` / 242 | `doah/doab` | `viatomOxyModelDevice`; model `MT PO2` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |
| MT PO4 | `MODEL_MT_PO4` / 243 | `doah/doab` | `viatomOxyModelDevice`; model `MT PO4` ([guide](oximetry/VIATOM-OXY-MODELS.md)) |

## Reproduce the source audit

From a repository checkout, provide the pinned manufacturer README, SDK archive and matching classes.jar yourself, plus a JDK `javap` executable. The optional audit script reads public constant/registry structure, verifies archive and Git-blob hashes, and emits protocol metadata/class hashes. It never executes the vendor SDK, downloads a backend or reads private resource/key files.

```text
python scripts/audit-viatom-inventory.py --readme <README.md> --aar <SDK.aar> --jar <classes.jar> --javap <javap> --output <audit.json>
node scripts/check-viatom-inventory.mjs
```

The default JavaScript checker needs only the repository/build. It validates all dispositions, concrete exports/selectors/profiles/source pointers, manifest handles, original source/registry digests, non-overlapping additional selections and this generated guide. Full native/device tests remain separate focused checks; this inventory audit is not a hardware test.

[Selected route overview](VIATOM-SUPPORT.md) · [Main Viatom guide](VIATOM.md)

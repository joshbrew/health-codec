# Selected OxyII models / Bluetooth

Public entry: `health-codec/local/viatom/oxy2-models`; [complete setup, I/O, identity, crypto, files and limits](../../../../docs/home-health/viatom/oximetry/VIATOM-OXY2-MODELS.md).

`profiles.ts` owns nine exact registry labels/IDs and the selected E8FB A5 radio policy. `types.ts` owns concrete model/profile/ID metadata and expected setup/native hints. `native.ts` validates selection and binds one parent `client.ts`; `device.ts` supplies selected common getters over the parent's canonical projection. `raw-ppg.ts` owns the demand05 data policy and composes the existing single linear optical-row decoder; zero-count data differs from classic short acknowledgements.

Parent `binary-identity.ts` snapshots and rechecks stable native binary INFO. Parent framing/INFO/client/common/file/auth/ownership/GATT engines remain authoritative. The shared auth command list includes raw05 for explicitly configured cipher sessions. No duplicate transfer lifecycle, optional backend or public alias is introduced. Complete native/raw bytes and source clocks remain available.

Protocol: selected A5 E8FB demand04 and raw05/0701, E1 INFO,00 config,E4 battery; explicit existing F1..F4 file contracts/preparation. All nine pinned model IDs are caller policies, not physical acceptance. `automatic/` now supplies the selected plaintext parameter/sleep/wave/optical/XYZ push workflow over the shared automatic engine;[guide](../../../../docs/home-health/viatom/oximetry/VIATOM-OXY2-AUTOMATIC.md). The declared key-reply encrypted automatic branch is implemented separately;bounded alternate radio/file audits remain group12 work. Physical acceptance stays priority1,last.

The pinned model-policy expansion is complete:35 shared classic/FE60 selections and9 OxyII demand/plaintext automatic selections. Exact source labels have one canonical spelling. Encrypted automatic access and the bounded alternate radio/file audit remain in group12;physical acceptance stays priority1.

The selected key-reply encrypted automatic workflow is implemented in `oxy2-models/encrypted/` under the parent Viatom folder. `cipher-owner.ts` supplies one cross-bundle provider lease,serialized methods,key erasure and late-result/disposal cleanup for demand and streaming;`command-session.ts` supplies optional bounded asynchronous transformation and sensitive scratch cleanup. Plaintext admission remains synchronous.

`ppg-recording.ts` owns the explicit native138-byte stored PPG policy/reader;`ppg-recording-device.ts` supplies finite common getPpg/getProfile and the canonical native cursor. Parent `native-word-file.ts` owns exact shared BP3 pressure/OxyII PPG header/scalar conversion with zero-copy signed32 views. [Complete stored fields,workflow,bounds and limits](../../../../docs/home-health/viatom/oximetry/VIATOM-OXY2-PPG-FILES.md). Common-Oxy A5 demand and S3 stored sleep remain group12 work;the common four-feed automatic method is an inherited SDK no-op.

Parent `a5-binding.ts` now owns the shared selected A5 demand option/INFO snapshot used here and by the separate common-Oxy A5 binding. Model tables/profile/auth restrictions and native output contracts remain local. The common binding has its own SDK12 config/parameter codecs;this selected OxyII public contract is unchanged.

# Si PO6 / PO2 / PO4 / dual-service Bluetooth

Public entry:`health-codec/local/viatom/oxy-si`;[complete setup,wire/provenance,identity,fields,host/worker,bounds and validation guide](../../../../docs/home-health/viatom/oximetry/VIATOM-OXY-SI.md).

- `types.ts`:exact SDK120/130/174 model table,required tagged host-link contract,concrete native/common model/ID/family/frame provenance and decoder types.
- `codec.ts`:two independent canonical bounded classic55/A5 decoders;classic1D INFO is explicitly associated with the sole pending request while original wire bytes survive. Selected AA29/A516 request encoder only.
- `gatt.ts`:one owned connection/lease across both exact characteristic pairs;routes the selected complete requests and tags both notifications through shared multi-channel GATT.
- `native.ts`:own audited model policy and hybrid hooks into the canonical automatic engine;classic status0/packet0 versus A5 status1/counter checks remain separate.
- `device.ts`:familiar selected SpO2/HR/raw-vs-display PPG/XYZ/sleep/activity/events/profile getters and native `.api` over the same bounded FIFO.

Parent `oxy-auto/` owns stable identity/controls/retained allocation budgets/projections;parent command/INFO/optical/framing/queue/lease/pull/wire/HTTP remain canonical. `src/transports/bluetooth/command-gatt.ts` owns one single/multi-channel device lifetime. No new backend,automatic discovery/encryption/clock/polling or copied native lifecycle is introduced.

The selected three-model plaintext hybrid baseline is implemented. Other/current firmware/radio/FE60/encrypted/file editions remain explicit work;physical/mobile-driver acceptance is priority1,last.

[Native files and finite recordings](../../../../docs/home-health/viatom/oximetry/VIATOM-OXY-S2-SI-FILES.md) now live in `file-client.ts`/`recording-device.ts`. Own three-model classic-file policy uses normal JSON INFO14,INFO-derived names and03..05/Oxy40,distinct from box INFO1D/A5 dual live. Parent `oxy-file.ts`/`oxy-classic-device.ts`/shared acquisition and canonical Oxy reader own transport/cursor/body mechanics. No unsupported F1,second service or guessed sleep timeline. Group12 selected baseline complete.

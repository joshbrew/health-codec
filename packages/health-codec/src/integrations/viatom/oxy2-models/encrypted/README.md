# OxyII automatic key-reply workflow

Public entry:`health-codec/local/viatom/oxy2-models`;tools `createViatomOxy2EncryptedAutomatic` and `viatomOxy2EncryptedAutomaticDevice`. [Complete setup,I/O,provider,threading and limits](../../../../../docs/home-health/viatom/oximetry/VIATOM-OXY2-ENCRYPTED.md).

`types.ts` owns exact model/security/authentication/cleanup hints. `native.ts` validates the explicit declared key-reply contract,composes INFO/AUTH/readback and encrypted frame hooks around the one canonical automatic engine. `device.ts` keeps familiar selected getters and concrete security metadata on that engine's shared projection. The parent model table remains authoritative.

Parent `cipher-owner.ts` owns one provider lease,key erasure,serialized crypto and late-result cleanup across demand and streaming;its lease is held in the shared `ownership.ts` bundle boundary. `command-session.ts` owns optional bounded async input transformation,deadlines,sensitive-fragment erasure and awaited disposal;plaintext notification admission stays synchronous. `oxy-auto/` owns the one decoded FIFO,INFO pins,mask control/data projection and byte budgets. No second decoder,file/session engine,crypto backend or public alias is introduced.

Protocol:the caller-established XOR key-reply/AES128-ECB-PKCS7 contract,not automatic encrypted product detection. E1 pins precede FF;encrypted E1 re-pin precedes an optional full10 mask. Source A5 frames and receipt clocks survive alongside decoded bytes. Unknown/private-key firmware and physical acceptance remain explicit limits. Group12's alternate radio/file audit is next.

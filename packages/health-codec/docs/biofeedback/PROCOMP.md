# Thought Technology ProComp / BioGraph access audit

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

Status: **native integration awaits an authoritative usable SDK/protocol contract**. This is an access/coverage record, not a supported-device adapter or a download stub. No new ProComp runtime dependency, guessed TCP codec, DLL or phantom common getter is shipped.

Selected file route is now implemented separately: [BioGraph nine-line/two-column text reader and typed common handle](PROCOMP-BIOGRAPH.md). Its synthetic/browser checks do not establish live acquisition or current hardware/export-version acceptance.

The [final selected-route audit](PROCOMP-AUDIT.md) completes the export baseline 3/3 and inventories249historical COM raw declarations. ProComp remains partial/access-gated overall; the queue now proceeds to HeartMath without claiming a live binding.

The [manufacturer's research page](https://thoughttechnology.com/applications/) describes physiological encoders, live TCP/IP sharing, text exports and a TTL Connection Server SDK. Its [version feature chart](https://thoughttechnology.com/content/docs/manual/MAR1020-00_Version_Based_Feature_Comparison.pdf) distinguishes Connection Instrument SDK and hardware interface TTLAPI developer tools. These establish candidate routes, not message framing, callback/range semantics or a current expected response schema.

A public historical SDK-wrapper reference was found in [Core_MPlusM's ProComp2 adapter](https://github.com/opendragon/Core_MPlusM/blob/c82bb00761551a86abe50c86e0df1f247704c848/ProComp2/ProComp2InputService/ProCompLib/inc/ttllive.h). The repository also contains generated `TTLLiveCtrl.tlh`/`.tli` declarations, including `ITTLLive2`, per-channel bulk reads and encoder/channel/status/configuration interfaces. This corrects the earlier audit's incomplete source discovery: declarations are available in that repository, not only through the DLL import. The header identifies a Win32 type library generated in 2006; the adapter is historical. That evidence does not verify a current vendor ABI, authorized runtime, supported architecture/firmware, callback apartment behavior or licensing. Only text sources were inspected; no third-party SDK binary was installed, executed or copied into this package. See the pinned source hashes in [step 1 evidence](../../evidence/audits/procomp-step1-audit.json).

To implement the direct route thoroughly, the host needs the vendor's approved Connection Server protocol or matching TTLAPI headers/type library and usage documentation, plus the corresponding authorized runtime. The required audit includes:

- Exact encoder selection/identity and model/firmware mapping, units, calibration and native rates for every channel.
- Connection Server framing/version/control/data semantics, or actual COM/native method signatures and callback threading.
- Native counters/clocks, buffer capacity/drop/reset indicators, raw/processed provenance and all relevant sensor/status/log outputs.
- Discovery/open/start/stop ownership, explicit controls, disconnection/cancellation, timeout behavior and cleanup.
- Runtime licensing/redistribution rules and exact supported platform/architecture.

Once documented, the live route can use the existing worker/gateway, common sensor vocabulary, canonical data/raw and event contracts. Local SDK/COM libraries will remain explicitly supplied by the host and loaded only for that selected route. The implemented text route accepts only its explicit selected export layout; arbitrary BioGraph text files are not relabeled as supported.

No API key is required for this research record. The missing item is a usable native specification/runtime, not a cloud credential. Continue with feasible public integrations while this gate remains explicit in the authoritative backlog.

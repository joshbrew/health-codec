# Kistler: selected baseline3/3 complete

The selected observed DAT/native/common/readonly-worker/HTTP baseline has
completed its final source/model/resource audit. [Final scope](../packages/health-codec/docs/motion/KISTLER-AUDIT.md)
and [38-test evidence](../packages/health-codec/evidence/audits/kistler-final-audit.json) record
fixed-slot connector identity,4096structural batches,8192synthetic worker rows,
raw hashes,actual-exit abort/reopen and remaining COM/Ethernet/export/calibration/
server-supervision contracts. Overall Kistler remains partial/contract-gated.
Priority8 now targets Novel live source audit1/3;physical acceptance is last.

Historical source and route notes follow.

# Kistler: selected step2/3 complete

Priority8/Kistler now has an independent bounded observed single-device DAT
reader. [Exact workflow and native I/O](../packages/health-codec/docs/motion/KISTLER.md) and
[step1 evidence](../packages/health-codec/evidence/audits/kistler-step1-audit.json) cover13focused
tests,strict hints,500original rows/4000values,full typed native/raw headers,
independent stdlib reference,actual browser worker and isolated package.
Common/native and optional readonly Node worker/HTTP routes are implemented;
[step2 workflow](../packages/health-codec/docs/motion/KISTLER-ROUTES.md) and
[33-test evidence](../packages/health-codec/evidence/audits/kistler-step2-audit.json) cover planar
shared arrays,ranges,host-fixed setup and actual worker/server cleanup. Final audit is step3. Overall direct SDK/current exporter
coverage remains partial;physical acceptance is priority1,last.

The [manufacturer software catalog](https://www.kistler.com/c/CG11-software)
lists BioWare2812A and DataServer2873A as distinct products. The older MARS
product URL currently redirects to that catalog; it is not a stable API spec.
Product availability does not supply callable signatures, export grammars,
redistribution rights or a runtime dependency.

| Candidate | Established source context | Required before implementation |
| --- | --- | --- |
| DataServer / USB acquisition | Manufacturer lists a force-plate interface library | Versioned SDK declarations, binary/platform pin, ownership/lifetime, bounded reads, clocks/status and cleanup |
| Ethernet digital plates / databox | OptiTrack documents network setup and model-local documentation | Exact REST/stream schemas, authentication, discovery policy, sequence/time semantics and loss/backpressure |
| BioWare / MARS recordings and exports | Software route requires its own exporter/version audit | Original public samples, exact headers/channels/units, timestamps, missing values and independent vectors |
| Analog plates / DAQ | OptiTrack treats this separately from digital force integration | Selected DAQ driver, native voltage/range/calibration, channel geometry and units |
| QTM / Motive relay | Integrators document their own acquisition/configuration | Explicit relay schema and processing provenance; do not relabel processed relay output as raw vendor packets |

[OptiTrack's own setup guide](https://docs.optitrack.com/movement-sciences/movement-sciences-hardware/kistler-force-plate-setup)
separates USB/Ethernet and analog DAQ routes and describes local network setup.
It is primary evidence for OptiTrack's integration, not a universal Kistler
wire-format specification.

[Qualisys's own Kistler settings](https://docs.qualisys.com/qtm/content/project_options/kistler_digital.htm)
distinguish API, integration and DataServer versions. That route reports force
in N and moments in Nm and can zero moments below a vertical-force threshold.
Its re-zeroing, coordinate/configuration and range behavior must remain explicit
if used as a relay. Those units and processing rules must not be assumed for
other Kistler exports or analog/native channels.

## Selected file contract and remaining routes

BTKCore commit d4c03aa9e354be16265d0efe0815c09b35abc642 marks its older
DAT reader experimental. BTKData commit6aee093370ded0b6d649b36f75664c0e7a78d0a2
supplies original DLL1.dat and BioWare17.dat. Full hashes and source boundaries
are recorded in the packaged audit. DLL1 has8planar Float32 channels,500rows,
701header bytes and exact EOF. The new reader keeps original polarity and all
16scale/range slots rather than copying BTK transformations or truncation.
BioWare17 has another table shape and additional device data;it is explicitly
rejected instead of accepting only its first plate. Generic voltage CSV from
force-plate-visualise is not treated as a BioWare export grammar.

The manufacturer2812A_002-312e-02.12 manual was hash-pinned and printed31/32
visually inspected. Its selectable text export is calculated output with
COP/time/export options,distinct from original voltage acquisition and DAT.
No driver,COM DLL,vendor/BTK code or optional backend is installed/executed.
The source/runtime fixtures stay development-only.

Next:final source/model/resource/lifecycle audit of the selected workflows. Direct DataServer needs exact type library/version/bitness/COM
apartment,ownership,lifetimes,status,clock/configuration and cleanup contracts.
Device-local Ethernet API schemas,current/multi-device/other DAT,text/DIFF/MARS
and analog calibration stay separately tracked. Physical acceptance remains last.

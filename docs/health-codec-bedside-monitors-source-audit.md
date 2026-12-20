# Priority9: bedside monitors;GE Datex observational baseline2/3 complete

The pressure/force selected baselines are closed with named access followups.
The next active target is **bedside monitors**,the first of4clinical groups.
The first selected profile now has a completed3/3 selected protocol baseline:
[Philips IntelliVue](../packages/health-codec/docs/clinical/INTELLIVUE.md),with
[source/validation pins](../packages/health-codec/evidence/audits/intellivue-step1-audit.json).
Its active UDP route is implemented;physical/current firmware/all-model acceptance remains separate.

Existing owned routes to reuse:

| Owned integration | Existing route | Direct-model distinction |
| --- | --- | --- |
| [OpenICE](../packages/health-codec/src/integrations/openice/integration.json) | Typed read-only DDS gateway/native samples,values,alerts/identity and optional process | A gateway topic does not establish native compatibility with every monitor feeding it |
| [SDC](../packages/health-codec/src/integrations/sdc/integration.json) | Read-only BICEPS SOAP model/reports,optional sdc11073 runtime | Exact device/model/SDPi contracts and clinical acceptance remain separate |
| [IHE DEV/PCD](../packages/health-codec/src/integrations/ihe-pcd/integration.json) | PCD-01 observations/scoped WCM waveforms,HL7 TCP/TLS/accepted sockets | A standard message route does not imply a manufacturer's undocumented data-export protocol |
| [FHIR](../packages/health-codec/src/integrations/fhir/integration.json) | Typed patient-bound R4 reads/search/history/SMART | EHR records do not replace direct real-time waveforms/device alarms |

The manufacturer guide453564588011/August2015 was read for selected packet,
poll,numeric,wave/context and clock structures. Source facts were compared with
original OpenICE Java at commit ea30b5d9ea91292353c36e87852dff84c32a3e23.
The independent JS decoder preserves complete owned packets and shared views,
quality/unit/physio/context/handle IDs,native decimal special states and clocks.
It bounds packet size,all nested counts/lengths and total list elements.

Implemented:RO invoke/result/linked/error/unknown operations,event/action/get/set
result structures,single/extended poll trees,13selected attribute interpretations
and raw ordered AVAs for everything else.16focused tests,strict hints,3072
independent Python decimal vectors,a135byte nested packet,actual browser module
worker and isolated core package pass. No vendor source/runtime/manual or patient
data is redistributed. All reference packets are synthetic.

The selected IntelliVue step2/3 is complete. Its
[native-data/linked-tracking part](../packages/health-codec/docs/clinical/INTELLIVUE-METADATA.md)
now covers68documented attributes,including native alarm/patient/system/wave
metadata. Exact text/code units,unknown choices,raw views and clocks remain
preserved. Explicit bounded tracking retains full linked packets and rejects
missing/out-of-order/expired groups without silently discarding them.16new tests
plus16focused regressions,128independent packets/384alarm entries,strict hints,
browser worker and isolated core-package checks pass.

The [common-device part](../packages/health-codec/docs/clinical/INTELLIVUE-COMMON.md) is now
implemented for host-authorized packet feeds:typed numeric/wave/attribute
selectors,activity/profile,native `.api` access and a single shared cursor.
13new core tests,1new HTTP test and32related checks pass,alongside strict hints,
actual browser-worker HTTP and isolated core+Node package proofs. Native units,
quality,raw bytes and host receipt/source context remain available. This does
not establish live monitor or physical support.

The [control-wire portion](../packages/health-codec/docs/clinical/INTELLIVUE-CONTROL.md) now
implements association offers/native responses/negotiated limits,MDS Create
parsing/matching explicit-time acknowledgments,single/extended observation polls
and fixed release/abort bytes.14new+45core/1HTTP checks,768independent encoder
vectors/78,992bytes,strict hints,browser module-worker and isolated core-only
install pass. This remains pure codec work,not an active association.

The [active route](../packages/health-codec/docs/clinical/INTELLIVUE-ACTIVE.md) now completes
selected step2:fixed-peer/source-port UDP,association/MDS confirmation,typed
common reads,multi-source periodic polling/renewal,correlation/linked sequence,
rate/queue limits,waiting-reader keepalive and confirmed release.119focused
checks pass,including28new checks,IPv4/IPv6,worker HTTP,browser and isolated
packages. Defaults remain unchanged;explicit long-stream budgets now permit
150s averaged cadence through the common/server/remote workflow.

Selected step3 is now complete:the [final audit](../packages/health-codec/docs/clinical/INTELLIVUE-AUDIT.md) records the documented model/network/serial limits,131076native frames with request/sequence wrap,late replies,receive bounds and configurable worker cleanup.150focused checks,strict hints,browser and isolated core+Node proofs pass.
A passive
parser cannot attest a working connection or infer waveform scaling/source
identity. Middle Name/Encounter ID numeric IDs missing from the reviewed tables
remain unassigned. The selected model/resource contract is audited;physical/current firmware compatibility remains unverified.

Current bedside-family audits inside this group:

- GE is active:[Datex foundation](../packages/health-codec/docs/clinical/DATEX.md)1/3 complete,with independent passive record/framing/native wave decoding and pinned original source. Big-endian Solar/Dash bed messages are separate;the source guard checks67bytes while parameter fields consume68. Model,integrity,units and startup remain under review.
- Dräger:original MEDIBUS source is a candidate interface;it does not by itself
  establish a bedside monitor model or compatibility with other Dräger products.
- Mindray:original A5/HL7 source exists;an anesthesia source is not proof of
  compatibility with Mindray bedside models. Select an explicit monitor route.

Keep optional gateways/native backends isolated and reuse canonical common,
server,wire and transport owners. Other clinical groups remain queued until
the actionable bedside coverage is reviewed. Physical/clinical acceptance
remains priority1,last.

GE step2 is complete for the [selected earlier physiology/common feed](../packages/health-codec/docs/clinical/DATEX-COMMON.md):four independent278-byte native class records use their class footer,not descriptor position or the reference in-memory aggregate.65focused checks,independent scalar/raw fields,strict hints,browser-worker/HTTP and isolated packages pass. Model startup/final resource audit is next;network/auxiliary/newer layouts remain explicit gaps.

GE step3 [request-wire portion](../packages/health-codec/docs/clinical/DATEX-CONTROL.md) is complete(1/3parts):pure49/72-byte requests/inspection,canonical escaped record+checksum encoding and documented UART settings.79focused checks,independent65536physiology+6912waveform encodings,browser and core-only install pass. The selected baseline remains2/3;active coordination/final resource audit remain pending.

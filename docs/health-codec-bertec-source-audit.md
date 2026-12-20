# Bertec controls: selected expansion

Priority8 / Bertec selected controls baseline3/3 is complete,overall partial/gated.
Active target is now AMTI. This expands
the existing SDK2.57 route; it does not replace or rename it. The numbered queue
is authoritative. Physical acceptance remains priority1,last.

Current [control workflow and native I/O](../packages/health-codec/docs/motion/BERTEC-CONTROLS.md)
and [selected implementation evidence](../packages/health-codec/evidence/audits/bertec-controls-audit.json)
record nine selected native SYNC modes,five AUX modes,startup-only filters,
four readonly diagnostics,pre/post batch drift checks and actual process-exit
cleanup. The [final audit](../packages/health-codec/docs/motion/BERTEC-AUDIT.md) and
[final evidence](../packages/health-codec/evidence/audits/bertec-final-audit.json) add complete
metadata/range checks,the actual-exit server cleanup owner,failed-launch lease
fences and4096 structural batches.42 focused tests plus5 shared-process
regressions,strict core/Node hints,actual browser codec/HTTP/native-value/
denied-command and isolated package checks pass. Further generator/layout/
calibration/log/server-budget work remains separately named;physical acceptance
stays priority1,last.

Existing implementation: [usage and native I/O](../packages/health-codec/docs/motion/BERTEC.md),
[pinned source audit](../packages/health-codec/evidence/coverage/bertec-coverage.json),
[core types](../packages/health-codec/src/integrations/bertec/types.ts),
[optional native owner](../packages/health-codec-node/src/integrations/bertec/bridge.py).

The [manufacturer download page](https://www.bertec.com/downloads) currently lists
the [July2026 Device SDK](https://downloads.bertec.com/SDK/Bertec_Device_SDK_July_2026.zip).
The existing source audit pins the archive,header and manual SHA256 and version
0x257. The cached original header has been re-read for this expansion; no vendor
DLL is installed or executed. Existing synthetic ABI tests do not establish
physical synchronized operation.

## Existing baseline

The isolated Python/ctypes host owns SDK calls and buffers. Browser-safe JS
decodes exact pack8 frames with all active channels,UInt64 clocks/counters and
sampled AUX/SYNC words. Force and torque bindings require explicit host units,
axes and serial/channel selection. Default startup uses basic NONE/NONE,
all-device filtering and disabled/read-back autozero. Native status,rates,buffers,
autozero state and explicit `zeroNow` are already exposed with types.

## Expansion contract inventory

| Header area | Requirement before exposing new controls |
| --- | --- |
| Stream control,lines489–585 | Preserve enum values,mode combinations,internal clock device/frequency and entire device identity. `CanStartDataStream` and current-control readback have distinct meanings. Do not treat preflight as physical synchronization. |
| Extended sync modes | Header identifies EXTUNCONTROLLED as preferred for many externally clocked setups; firmware requirements,quiet-period rules and hardware capabilities must remain explicit. No global default change. |
| Averaging/lowpass,lines603–609 | Explicit native setters and corresponding readback. Existing buffered samples and metadata must not be relabeled as newly filtered data. |
| Computed channels/subject height/cover,lines739–760 | Derived channels can change geometry/metadata and depend on subject height; preserve native units and device/channel identity. Never infer force/pressure/calibration. |
| Aggregate/unified/blended modes,lines762–885 | Can alter device count,channel layout and delivery/interpolation semantics. Existing all-device snapshot validation cannot silently accept a changed layout. |
| External clock/pin modes,lines774–828 | Clock selection can disable averaging/filtering or override pin settings. Output mode and AUX electrical capabilities vary by hardware. Require explicit host selection and compatibility checks. |
| Resampling/frequency generation,lines829–847 | Resampling changes sampled pin meaning; frequency generation has queried hardware limits. No browser servo or implied haptics interface. |
| Timestamp reset/marks,lines849–859 | UInt64 values must stay exact; reset is an explicit state change,not timestamp conversion or loss repair. |
| Logs/errors,lines908–922 | Global log policy and host file paths are distinct from data access; remote clients cannot choose arbitrary paths. Preserve numeric native statuses without leaking arbitrary library output. |

The original header's duplicate/ambiguous device-filter bit description must be
resolved against the manual/runtime before exposing subset masks. Existing
runtime exact allocator-size checks remain required; no change to the checked
8+168×device-count frame allocation based on an inconsistent header comment.

## Selected increments

1. Finish exact header/manual state-transition,input/output and side-effect audit;
   select a feasible coherent first control set and record unsupported combinations.
2. Implement typed explicit native/common/server access with readback,snapshot
   consistency,exclusive ownership and focused fake-ABI failure tests. SDK stays
   optional and all native calls stay in the killable owner.
3. Audit lifecycle,deadlines,late setup,server grants,resource bounds and package
   isolation. Record hardware/model/firmware and physical timing as separate gates.

The selected implementation uses the unambiguous modes0/1/3/5/6/32–35;
internal generator modes2/4 remain separate. The manual's mode4 description uses
internal-clock source/frequency,but the general field table mentions mode2 only.
The filter header/manual also differ on the lowpass enabling threshold. These
differences are documented instead of resolved through guessed behavior.
Native physical timing,model/firmware and output acceptance are not established
by synthetic C-ABI/process/HTTP checks.

# Bertec SDK2.57 controls and diagnostics

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal host setup](#minimal-host-setup)
- [Startup options and exact modes](#startup-options-and-exact-modes)
- [Native commands and results](#native-commands-and-results)
- [Ownership,threading and server access](#ownershipthreading-and-server-access)
- [Evidence and remaining work](#evidence-and-remaining-work)

</details>
<!-- end guide navigation -->

Selected control baseline **3/3 complete**, reviewed 2026-11-01; overall vendor
coverage remains partial/gated. [Final source/model/resource/server audit](BERTEC-AUDIT.md)
and [final evidence](../../evidence/audits/bertec-final-audit.json) record current completion.
Physical/vendor-runtime acceptance stays priority 1, last. [Baseline workflow and
native data](BERTEC.md) · historical [step 2/3 evidence](../../evidence/audits/bertec-controls-audit.json).

## Minimal host setup

Use the existing `bertecDevice(mapping,options)` and `start({})` workflow. Add only
the startup policies your physical setup needs:

```js
import { bertecDevice } from 'health-codec-node/bertec';
import { createHealthApi } from 'health-codec/api';

const plate = createHealthApi({
  plate: bertecDevice(
    { activity: true, profile: true },
    {
      ...approvedHostOptions, // profile,source,entire serial set,Python/DLL paths
      streamControl: { syncPinMode: 6, auxPinMode: 0 },
      averaging: 1,
      lowpassFiltering: 1,
    },
  ),
}).device('plate');
await plate.start({});

try {
  const profile = await plate.getProfile(); // native effective startup readback
  const native = plate.api.connection();
  const current = await native.command('currentControl', {});
  const settings = await native.command('settings', {});
  const limits = await native.command('frequencyGenerationLimits', {
    deviceIndex: 0,
  });
  const noise = await native.command('zeroLevelNoise', {
    deviceIndex: 0,
    channelIndex: 2,
  });
  const reading = await plate.getActivity();
  // Consume the complete native batch and explicit native status/unit semantics.
} finally {
  await plate.disconnect();
}
```

`approvedHostOptions` is the explicit configuration from the baseline guide;
it is not a hidden global or automatically discovered SDK. Mode 6 requires the
correct external SYNC clock, wiring, hardware and firmware. SDK preflight and start
remain authoritative; no fallback to another mode or automatic clock inference
is performed. Native success is not proof of physical alignment.

## Startup options and exact modes

`streamControl` selects native enum values. Unspecified fields default to 0.
Known optional fields set to `undefined` are treated as omitted; unknown fields,
nulls and accessors are rejected without invoking getters.
The device filter is always all devices; internal source/frequency fields are
not user inputs. The complete visible serial set must still match the host's
selection. Device order and channel identities remain pinned after setup.

| `syncPinMode` | Native mode | Meaning / boundary |
| --- | --- | --- |
| 0 | NONE | Default unsynchronized delivery; SYNC is sampled. |
| 1 | CLASSIC | SDK selects a master reference clock and responders; AUX must be0. This explicitly selected mode can drive the SYNC reference output. |
| 3 | EXTCLOCK | External-clock delivery/resampling with native setup conditions. |
| 5 | EXTAUXCONTROL | External clock with AUX-controlled setup/delivery; AUX must be nonzero. |
| 6 | EXTUNCONTROLLED | External clock without requiring a steady input during initialization; native edge realignment semantics remain. |
| 32 | RUNHIGH | Delivery gated by SYNC high. |
| 33 | RUNLOW | Delivery gated by SYNC low. |
| 34 | START_PULSE_ON | One low-high-low pulse starts delivery; later pulses do not stop it. |
| 35 | START_PULSE_ONOFF | Successive low-high-low pulses toggle native delivery. |

`auxPinMode` supports0 (NONE), 32 (RUNHIGH), 33 (RUNLOW), 34 (START_PULSE_ON)
and 35 (START_PULSE_ONOFF), with the corresponding AUX pin semantics. Other
combinations also pass through native `CanStartDataStream`; the adapter does not
invent a complete electrical compatibility matrix. All nonbasic modes require
the discovered devices' `hasAuxSyncPins` and native firmware acceptance.

Internal generator modes2/4 are intentionally outside this selected contract:
the manual's mode descriptions and generic field-usage table differ on mode 4's
internal-clock fields. Exact device limits, configuration/readback and output
ownership need their own implementation. Subset masks, arbitrary pin modes and
live stream reconfiguration are likewise not exposed here.

`averaging` and `lowpassFiltering` are optional startup-only native integer
windows 1–4096. The upper limit is an adapter resource policy, not a claimed SDK
maximum. Omission retains the SDK's setting.1 requests disabled processing;
native 0/1 disabling readbacks are retained rather than normalized. Larger
averaging windows reduce output count/rate; lowpass is documented as a running
average without reducing output count. Header and manual differ on the lowpass
enabling threshold, so no undocumented formula or delay compensation is added.

External-clock modes3/5/6 reject explicitly requested windows greater than 1;
external clocking can disable SDK filters. No conflicting request is silently
rewritten. Setters run once after discovery and before `StartDataStream`, before
this route receives stream-buffer data. Native settings and the complete control
block are read back; requested meaningful modes/windows must match. Live filter
mutation is not offered because it would mix buffered frames from different
processing settings. Disconnect and start a new configured acquisition instead.

## Native commands and results

All use `.api.connection().command(method,args)` with concrete argument/result
types and JSDoc. Device indexes are the **SDK enumeration indexes** in metadata,
not the caller's serial-list position. Channel indexes are zero-based native
channels on that specific device.

| Command | Input | Expected result |
| --- | --- | --- |
| `currentControl` | `{}` | `BertecStreamControl`:size24, syncPinMode, auxPinMode, internalClockSource, internalClockFrequency, deviceFilterBitmask. Exact native readback; no reconfiguration. |
| `settings` | `{}` | `BertecSettings`:averaging, lowpassFiltering, autozeroEnabled, computedChannelsFlags, maxBufferedFrames. No sample consumption. |
| `zeroLevelNoise` | `{deviceIndex,channelIndex}` | Native Float32 `number`. Does not initiate zeroing. A negative value retains the SDK's no-zero/error meaning; nonfinite values remain native. No unit or measurement validity is inferred. |
| `frequencyGenerationLimits` | `{deviceIndex}` | `{minimumHz,maximumHz}` from native Float32 outputs after status 0, for SYNC/native pin0 only. It does not enable a generator or prove output capability. |

The four commands complement the eight existing status/rate/buffer/explicit-tare
commands in the baseline guide. Unknown fields, accessors, bad indexes and
unsupported methods reject before native dispatch. Optional diagnostic symbols
are bound only on explicit use; missing symbols fail as `backend-version` without
downloading or changing runtimes. Native diagnostic errors preserve signed
`nativeStatus` and close the acquisition owner. Noise's documented negative
scalar is a returned native value rather than a guessed thrown device status.

`metadata()` and `getProfile()` retain a startup snapshot. The two diagnostic
readbacks return current native values without rewriting that snapshot. Every
native batch checks control/settings before and after pulling samples; drift
closes before the batch is exposed. This detects changes observed at the checks,
not an atomic hardware transaction or other-process tamper-proofing. No sample
is relabeled with newly discovered settings.

## Ownership,threading and server access

One existing killable Python process owns all SDK calls, buffers and cleanup.
The Node event loop does not run native calls. The shared pipe allows one pending
request; there is no per-sample process or background waveform polling. Extra
readbacks occur per requested batch, not per sample. Default batch64 and existing
capacity/idle lease/deadlines remain unchanged.

Blocking stream initialization is still covered by the parent request deadline.
Close now waits for **actual process exit and serial-lease release**, including
after forced termination. The close acknowledgment/kill budget is not a total
wall-clock exit guarantee. Native failures attempt cleanup before reporting their
typed error and cleanup receipt. Forced exit cannot certify physical pin state.

The server pins modes, filters, source, serials, units and backend paths at registration.
Client startup cannot replace them. Standard profile/activity/force/torque/events
remain available through the existing authenticated HTTP/socket server without
another data format. Native command dispatch is not automatically exposed as an
arbitrary remote SDK surface; host-defined operations require explicit grants.
No new backend, mandatory dependency or SDK installation is introduced.

## Evidence and remaining work

36 focused tests:12 existing core, 13 existing Node and 11 new control tests.
These include all nine selected sync enums, native preflight errors, missing pin
capabilities, readback mismatches, settings drift, negative noise/native limits,
immutable host selection, blocked startup, actual child exit/reopen and authorized
worker HTTP. Strict core/Node consumer checks cover concrete native results and
unsupported input shapes. Isolated offline core+Node tarballs exercise the real
optional process with synthetic C-ABI functions and no workspace links or vendor
binaries. Browser-safe codecs retain the existing independent native vectors.

These tests do not execute the vendor DLL or attest to a physical sync/gating
signal. The linked final resource/model/source/server audit is complete. Internal generator
modes/output-pin changes, computed-channel/subject/covering configuration,
aggregate/unified/blended delivery, resampling/timestamp changes, calibration and
vendor file-log management remain separately scoped contracts.

Primary sources: [manufacturer downloads](https://www.bertec.com/downloads),
[July 2026 archive](https://downloads.bertec.com/SDK/Bertec_Device_SDK_July_2026.zip),
`bertecif.h`2.57 and `80P-0165 Bertec Device Interface Library.pdf`
(printed pages32–38 for stream control, 42–43 for filters, diagnostic declarations
in the header). Exact SHA256 values are in the control audit and baseline
coverage file. Only original independently written adapter code is packaged;
vendor headers, manuals, drivers and binaries are not redistributed.

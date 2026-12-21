# Force Dimension: selected SDK3.17.7 contracts

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Inventory and types](#inventory-and-types)
- [Return values and raw preservation](#return-values-and-raw-preservation)
- [Models,selection and native ownership](#modelsselection-and-native-ownership)
- [Optional dependency and acceptance boundary](#optional-dependency-and-acceptance-boundary)

</details>
<!-- end guide navigation -->

Pure stage 1 native interface inventory and selected typed read-result toolbox. The separately selected [stage 2 native monitoring host](FORCE-DIMENSION-MONITORING.md) can open the DHD route; this core entry never loads a native SDK or optional backend.

```js
import {
  decodeForceDimensionRead,
  forceDimensionFunctions,
} from 'health-codec/local/force-dimension';

// Receipt supplied by your native host after an explicit-ID SDK read.
const position = decodeForceDimensionRead('dhdGetPosition', {
  deviceId: 0,
  result: 0,
  outputs: { px: 0.012, py: -0, pz: 0.006 },
});
if (position.kind === 'success')
  console.log(position.outputs.px, position.cached);
console.log(forceDimensionFunctions.dhdGetPosition.parameters);
```

The receipt is this library's host data shape, not a Force Dimension network protocol. `deviceId` is the opened SDK handle, not an enumeration index. The host must verify its SDK version and capture return values, output parameters and last-error information in the same native execution context. No C pointers cross this boundary. The optional Node monitoring backend supplies the selected DHD calls separately; this core example validates independently captured data only.

## Inventory and types

`forceDimensionFunctions` describes all 166 DHD/Haptic and 67 DRD/Robotic exported function declarations in the inspected headers. Each name has a concrete literal descriptor:library, header and line, section, return type, and ordered parameter declarations including C defaults, array extents and native callback syntax. `ForceDimensionFunction` and `ForceDimensionFunctionInfo<'dhdGetPosition'>` preserve exact selection. These descriptors are ABI facts, not executable JavaScript functions. Pointer directions, thread safety and semantics must be audited from the manual per operation; they cannot be inferred reliably from C declarations alone.

`forceDimensionConstants` contains90 numeric native macros; `forceDimensionErrors` contains23 enum values. Native historical identifiers remain identifiable facts of the vendor ABI; no wrapper aliases are introduced. `dhdStartThread` describes a **native** callback, not permission to invoke a JS closure from a servo thread. `ulong`, `size_t`, plain `char`, `bool`, calling conventions and pointer ownership must be handled by a target-specific binding. Never truncate the native system counter into a JS number; its ABI width varies by platform.

`forceDimensionReads` documents23 selected read operations, units and caveats. `decodeForceDimensionRead(operation,receipt)` infers the specific `ForceDimensionReadReceipt<O>` and `ForceDimensionReadOutputs<O>`:

| Data | Operations / native output fields |
| --- | --- |
| Position | `dhdGetPosition`:px, py, pz in meters |
| Applied force | `dhdGetForce`:fx, fy, fz in N |
| Applied force/torque | `dhdGetForceAndTorque`, `dhdGetForceAndTorqueAndGripperForce`:fx/fy/fz in N, tx/ty/tz in N.m; native gripper field `f` in N |
| Wrist angles | `dhdGetOrientationRad/Deg`:oa, ob, og; the corresponding `dhdGetPositionAndOrientationRad/Deg` adds px, py, pz |
| Native orientation frame | `dhdGetOrientationFrame`, `dhdGetPositionAndOrientationFrame`:matrix as three rows of three numbers |
| Gripper | `dhdGetGripperAngleRad/Deg`:a; `dhdGetGripperGap`:g in meters |
| Estimated velocity | `dhdGetLinearVelocity`:vx/vy/vz; `dhdGetAngularVelocityRad/Deg`:wx/wy/wz; gripper linear/angular variants:vg/wg |
| Status / identity | `dhdGetStatus`:17 signed integer slots; `dhdGetSerialNumber`:sn as unsigned 16-bit |
| Robotic-loop snapshots | `drdGetPositionAndOrientation`:px/py/pz, oa/ob/og, pg, matrix; `drdGetVelocity`:vx/vy/vz, wx/wy/wz, vg |

Wrist angle triples are **native joint angles**, not automatically Euler angles. OMEGA6 has a rotated internal reference frame. No conversion to quaternions or world axes is performed. Orientation matrices retain native row/column order and are not orthonormalized. An identity orientation matrix can indicate a device without orientation support, so identity does not prove tracking capability.

Applied force/torque feedback is not relabeled as a measured contact-force sensor. Velocity values are SDK estimates; DHD estimators require sufficient recent position updates within their configured window. A timeout remains an error, never a fabricated zero. DRD reads are synchronized with its existing native control loop; reading does not start or initialize that loop.

## Return values and raw preservation

- `kind:'success'` has typed `outputs` and `cached`. Native 0 succeeds. Native 1 succeeds only for operations whose inspected manual explicitly documents `DHD_TIMEGUARD`; then `cached:true` records reuse rather than pretending a fresh acquisition.
- The manual gives different return contracts for gripper degrees and radians:degrees accepts TIMEGUARD; radians documents0 only. The table preserves this discrepancy pending vendor clarification.
- Native-1 yields `kind:'error'`. Other unexpected returns yield `kind:'unrecognized'`. Neither exposes typed outputs. Stale or uninitialized pointer contents are retained only as untrusted raw data.
- Every receipt retains an owned `raw` copy with unknown fields, native return values, source clocks, negative zero and caller-provided error details. No acquisition timestamp, unit scale or error code is invented.
- Scalars must be finite; status slots must fit signed 32-bit; serial numbers must fit unsigned 16-bit. Fixed arrays/matrices must have exactly 17 or 3x3 values. Int32Array/Float64Array storage can be accepted where appropriate and is normalized into plain typed output arrays; the raw copy retains its original representation.
- Default data boundary is fixed 64 KiB, 4096 values, depth 16 and 1024elements per array. Cycles/accessors/unsupported objects fail without executing getters. A receipt over a limit throws `ForceDimensionError` with `capacity`; invalid shapes use `format`; unlisted operations use `operation`.

The serial-number manual prose says unsigned char while the inspected header uses `ushort*`. The parser follows the actual header width. The native backend must validate its ABI instead of copying that prose typo.

## Models,selection and native ownership

The official market pages list omega.x, sigma.7, lambda.7 and delta.3. Header identifiers additionally include earlier/custom/controller variants and Falcon; an identifier is not hardware acceptance. Select capabilities from actual `dhdHasBase/Wrist/ActiveWrist/Gripper/ActiveGripper` and `drdIsSupported` results. No brand-level assumption enables wrist/gripper regulation.

`dhdOpenID` takes an enumeration index (despite its header parameter being called ID), returns an SDK device ID, and may return an already-open handle. Opening also changes the mutable default device. A backend must own its process/device selection, serialize relevant SDK activity, and use the returned explicit ID for all subsequent calls. This validator accepts explicit0..127 IDs and rejects the default-device sentinel-1. That is a deliberately portable subset of native char IDs, not a claim about every platform's full enumeration range.

The optional monitoring backend pins SDK paths/version/selection, refuses borrowed handles, and keeps error capture in its native process. Managed servo/control and bounded downsampled output telemetry remain separate future routes. Slow callbacks must never block a servo loop. Native stop/close acknowledgement and uncertain cleanup remain visible to resource ownership. Neither a disconnected browser nor an expired network request proves native output stopped.

`dhdStop` requests force disable and BRAKE mode. `drdStop(false)` stops the robotic loop into BRAKE; `drdStop(true)` leaves FORCE mode enabled. Zero-force writes, hold, close and silence are not interchangeable stop receipts. No actuator execution is implemented in this stage.

## Optional dependency and acceptance boundary

The pure `health-codec/local/force-dimension` import has no SDK/native/network/runtime dependencies, no auto-downloads, and no running service. Its optional Node monitoring entry is selected separately. The vendor SDK archive remains temporary development reference material outside package files; the inspected license does not provide general SDK redistribution permission. Users supply their own installed SDK and stdlib Python interpreter for native monitoring.

Optional native monitoring, [typed common handles/callbacks](FORCE-DIMENSION-DEVICE.md) and [authenticated server hosting](FORCE-DIMENSION-SERVER.md) complete the selected monitoring software baseline 4/4. Feasible output requires a separately audited native controller and model limits. Physical, firmware, OS/ABI, live-loop and sustained-throughput acceptance remain priority 1, last.

Source:[official SDK and platform/download list](https://www.forcedimension.com/software/sdk). Exact reviewed headers and manuals came from its linked3.17.7 Linux x86_64 archive. [source.json](../../src/integrations/force-dimension/source.json) records hashes; no vendor headers or prose are shipped. Regenerate ABI facts with `node scripts/generate-force-dimension.mjs /your/sdk-3.17.7`, then review the generated diff before building.

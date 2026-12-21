# OpenHaptics: pinned native contracts

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Exact inventory and versions](#exact-inventory-and-versions)
- [Selected49 typed HD formats](#selected49-typed-hd-formats)
- [Error and raw semantics](#error-and-raw-semantics)
- [Source discrepancies and deliberately unguessed formats](#source-discrepancies-and-deliberately-unguessed-formats)
- [Native setup plan and optional backend boundary](#native-setup-plan-and-optional-backend-boundary)
- [Verification and regeneration](#verification-and-regeneration)

</details>
<!-- end guide navigation -->

The selected software monitoring baseline is complete4/4:these pure contracts, the [optional native host](../../../health-codec-node/OPENHAPTICS.md), [common device handle](OPENHAPTICS-DEVICE.md), and [authenticated server/resource handling](OPENHAPTICS-SERVER.md). This pure core entry remains a native-contract toolbox:it does not open a device, load the SDK, start a scheduler or create an OpenGL/HL context. Vendor/physical acceptance and wider native/output routes remain separate.

```js
import {
  decodeOpenHapticsRead,
  openHapticsCatalogs,
} from 'health-codec/local/openhaptics';

// Receipt captured independently by your native host,not an SDK wire protocol.
const position = decodeOpenHapticsRead('HD_CURRENT_POSITION', {
  profile: 'windows-3.5.0-x64',
  deviceHandle: 7,
  accessor: 'hdGetDoublev',
  values: [12, -0, 8],
  errors: [],
  errorsComplete: true,
});
if (position.kind === 'success') console.log(position.values); // Native millimeters.
console.log(openHapticsCatalogs['windows-3.5.0-x64'].functions.hdBeginFrame);
```

Your host must actually make the corresponding native call in the correct frame/thread, allocate the appropriate native buffer, and capture errors. The profile identifies a reviewed artifact/target ABI, not a verified running SDK version. These tools validate data only; they cannot prove that a device/frame/callback ran.

## Exact inventory and versions

The inspected official archives are Windows Developer Edition3.5.0 and Linux Developer Edition3.4-0 amd64. Each contains36 HDAPI and 86 HLAPI function declarations, 126 selected numeric/expression macros, 120 exported HL variables and 8 callback types. `openHapticsCatalogs` preserves their concrete names, ordered C parameter declarations, return types, header pointers, calling-convention macros, type aliases and error-struct fields. It is an ABI reference, not an executable JS native API. The generator never copies SDK implementations, headers or manual prose into the package.

Both inspected artifacts define HD version macros3, 30, 0 and HL version macros3, 30, despite their different archive labels. A future backend must not invent a runtime version check equating those macros to 3.4.0/3.5.0. Record the configured artifact, actual library/driver identity and returned `HD_VERSION` bytes separately. [source.json](../../src/integrations/openhaptics/source.json) pins exact header/manual/license hashes and archive URLs.

Important ABI distinctions:

- HD parameter identifiers and `HHD` are unsigned integers. `HDErrorInfo` contains `HDerror errorCode`, signed `int internalErrorCode`, and `HHD hHD`.
- HD getters such as `hdGetDoublev` return **void**. Their output pointer is not a success receipt. Native error-stack capture is required.
- `HDSchedulerHandle`, `HDlong`, `HDulong` and `HLid` use C long types. The selected Windows 64 target uses 32-bit long; Linux amd64 uses 64-bit long. Do not coerce a64-bit encoder value into an unsafe JS number.
- `HDboolean` is an unsigned byte. `HLboolean` has conditional unsigned-char Windows/Linux and unsigned-int Apple declarations in these headers; this is not a claim of a supported Apple backend.
- `HLenum` is a **const char pointer**, and HL constants are exported library variables. Their names are not numeric enums or the actual string/pointer values. `variables` records symbol/type/kind, not fabricated runtime addresses. Native HL error comparison and symbol lookup must respect that ABI.
- Callback descriptors retain their native calling convention and C parameters. They are not JS closures that can safely run on a native servo thread.
- Macro expressions remain expressions; `literalValue` exists only for a numeric literal. `HD_DEFAULT_DEVICE` remains native `NULL`, not an invented zero device selection. Native deprecated identifiers remain facts of the vendor ABI; no wrapper aliases are added.

## Selected49 typed HD formats

`openHapticsReads` describes49 selected parameter formats, 47 shared by both profiles and 2 explicitly Windows-only pinch parameters. `OpenHapticsValues<P>` and `OpenHapticsReadReceipt<P>` retain the selected parameter's exact fixed buffer type. Vectors remain arrays/tuples, including one-element native buffers; there is no silent scalar flattening.

| Data | Shape and retained meaning |
| --- | --- |
| Current/last buttons | One signed 32-bit mask; individual bit interpretation remains native. |
| Current/last safety/inkwell switches | One unsigned-byte value; no conversion to a JS boolean. |
| Current/last encoder values | Documented six-count layout, normalized losslessly to six `bigint` values. |
| Current/last Cartesian position, velocity | Three numbers in native mm or mm/s. Velocity is SDK-smoothed. |
| Current/last transforms | Sixteen flat values. No transpose, world alignment or orthonormalization. |
| Current/last angular velocity, joint/gimbal angles | Three native values; documented unit discrepancies remain explicit. These are not automatically Euler angles. |
| Current/last pinch | One normalized encoder value, Windows profile only. Not pressure/calibrated force. |
| Current force, Cartesian torque, joint torque, gimbal torque | Three native **command** values. Current-frame force may be zero before any command; not an independent contact/load sensor. |
| Current motor DAC | Explicit3-or 6 native count layout, lossless bigint values. Native identifier is vendor-deprecated. |
| Version, model, driver, vendor, serial | Original string bytes as owned `Uint8Array`, without UTF-8 replacement. |
| Maximum/usable workspace | Six values in native minX, minY, minZ, maxX, maxY, maxZ order. |
| Tabletop offset | One `hdGetFloatv` value in native mm. |
| Input/output DOF, calibration style, LED state | One signed 32-bit native value/mask. DOF does not infer another property's buffer length. |
| Force/stiffness/damping characteristics, software limits, ramp rate | One native value with reported units/notes. No control setter or physical measurement claim. |
| Motor temperature | Explicit3-or 6 SDK-predicted normalized values, not degrees Celsius. No clamping. |
| Average/instantaneous update rate | One signed 32-bit scheduler rate. Not a guaranteed application sampling rate. |

Not every accessor supports every parameter. The decoder checks the reviewed accessor/length combination instead of allocating or accepting a guessed native buffer. It validates finite floating values and float32 range when applicable, without rounding or converting them. Integer ranges and profile-specific C-long width are enforced. Long counts may arrive as bigint or safe integer buffers and are decoded to bigint; raw input storage stays intact.

## Error and raw semantics

Input has `{profile,deviceHandle,accessor,values,errors,errorsComplete,...}`. `deviceHandle` must be a concrete unsigned 32-bit handle excluding `HD_INVALID_HANDLE`. These tools cannot establish ownership merely from that number.

The host supplies native LIFO `errors` as `{errorCode,internalErrorCode,hHD}` records and sets `errorsComplete:true` only after observing the `HD_SUCCESS` terminator. The list contains nonzero errors, not the terminator itself. Unknown future nonzero enum values, foreign error handles and native internal codes are retained; they are not silently filtered or relabeled.

- `kind:'success'` requires a complete, empty error stack and valid selected output values.
- `kind:'error'` preserves all native errors, including warnings, without promoting pointer values to typed measurements.
- `kind:'incomplete'` means the host did not confirm the end of the error drain. Pointer values remain raw even when the recorded list is empty.

Every result retains an owned `raw` copy of the original receipt, including unknown fields, source clocks, typed buffers, negative zero and untrusted failed output values. No acquisition timestamp, sample clock, conversion or retry is invented. Native error capture/frame provenance must be implemented by the host on the appropriate native execution path; setting a boolean in a JS object is not proof of SDK execution.

The fixed boundary is 64 KiB, 4096 values, depth 16, 1024elements per array and 64 native error records. String bytes are capped at 1024. Accessors, cycles, unsupported object prototypes and invalid shapes fail without executing application getters. `OpenHapticsError.code` distinguishes `parameter`, `profile`, `accessor`, `format` and `capacity`. Exported read policy is immutable; returned contained buffers are owned but mutable, so copy before editing shared views.

## Source discrepancies and deliberately unguessed formats

The reviewed manuals contain material inconsistencies. `reportedUnit`/`reportedLayout` record table text, not a verified cross-model physical interpretation:

- Current transform is described as column-major; the last-transform row says row-major. Both remain flat; no automatic transpose or equivalence is assumed.
- Current angular velocity says rad/s; last angular velocity says rad. Current gimbal angles say rad; the last row says rad/s. No differentiation or conversion is inferred.
- Cartesian torque's read table says mNm while its write table says Nm. The library dispatches no torque or other actuator write.
- Stiffness/damping table units say0..1. Motor temperature is predicted0..1 state. None is promoted to a guessed physical unit or clamped.
- The force-impulse read table says N versus N/ms in the write table. The selected read accepts the documented float accessor and retains that discrepancy.
- The identification table lists `HD_FIRMWARE_REVISION`, which is absent from these headers; the headers instead contain `HD_DEVICE_FIRMWARE_VERSION`. No alias or output shape is guessed for either.
- The tabletop-offset table misspells the identifier; the selected decoder uses the actual `HD_TABLETOP_OFFSET` header symbol.
- The Windows 3.5 force row duplicates the buttons label. Buttons retain the separate one-integer contract; the force identifier retains its3-number command contract.

Header-only Jacobians, firmware values, nominal torque characteristics and last-force/torque/DAC values remain in the ABI catalog but are excluded from the selected read decoder until their exact formats are established. Seven-DOF marketing does not establish a seven-count raw encoder buffer. HDU math/graphics helpers, QuickHaptics wrappers and full HL rendering/output semantics are outside this first selected implementation.

## Native setup plan and optional backend boundary

The vendor currently lists Touch, Touch X and Phantom Premium routes, with model/driver/interface-specific requirements; see the [official SDK page](https://www.3dsystems.com/haptics-devices/openhaptics). This source audit does not establish physical compatibility for every model or driver. The matching SDK/driver and its applicable development/deployment license are obtained separately. No vendor library, installer, manual or driver is shipped or executed by this package.

The optional native backend owns explicit configured device selection/serial verification, frame/thread/scheduler state, calibration status and error capture. Native scheduler callbacks stay native; JS/application hooks consume bounded snapshots away from the servo loop. HD state access uses appropriate begin/end frames. The selected monitor requests one synchronous native frame while keeping the scheduler stopped; the vendor/runtime/physical behavior of that workflow remains unverified. No native callback is replaced by a JS timer.

The common handle retains setup/getter/stream/callback vocabulary and native `.api` access. HTTP/socket hosting and retained uncertain-cleanup quarantine are available through the selected server registry. Actual SDK/ABI/platform/model/firmware/physical/throughput acceptance remains priority 1, last; managed output requires its own model limits and acknowledged stop review.

## Verification and regeneration

60 focused checks cover49 independently specified parameter-buffer examples plus error-stack provenance, unknown native errors, LLP64/LP64 long boundaries, flat transform order, byte strings, profile/accessor/shape restrictions, capacity, immutability and unsafe-object rejection. Strict type examples check specific tuples, bigints, native return types and error narrowing. A browser module-worker proof and standalone offline core-only install verify SDK-free use. Bundle checks ensure selecting the decoder drops the HD/HL ABI inventory and includes no optional backend.

Regenerate only from your explicitly extracted matching SDK roots:

```sh
node scripts/generate-openhaptics.mjs /extracted/windows-3.5.0 /extracted/linux-3.4-0-root
```

The Windows root contains `include/HD`/`include/HL` and `docs`; the Linux artifact root contains `usr/include` and its `opt/OpenHaptics/Developer/3.4-0/doc` directory. The generator checks expected symbol counts and records source hashes. It performs no network access, SDK install or vendor-code execution. Review any header/version/type changes before treating a different artifact as supported.

# Ultraleap HDK-REC192 native monitoring

The optional `health-codec-node/ultraleap-haptics` entry implements stage 2 of 4 for the pinned SDK 4.1.1 Windows x64 HDK-REC192 profile. Importing it is inert. Creating an owner starts an isolated standard-library Python process and loads only the explicitly supplied SDK DLL. No SDK, Python package, driver or firmware is installed, downloaded, compiled or bundled. The SDK and adjacent dependencies must be supplied under the vendor's license; DLL loading searches its own directory and Windows system directories.

```js
import { createUltraleapHaptics } from 'health-codec-node/ultraleap-haptics';

const bytes = (s) => new TextEncoder().encode(s); // only for known ASCII identities
const device = createUltraleapHaptics({
  pythonExecutable: 'C:/Python311/python.exe',
  libraryPath: 'C:/approved-sdk/ulhaptics.dll', // use the actual SDK library path
  profile: 'ultraleap-haptics-4.1.1-windows-x64-hdk-rec192',
  selection: {
    kind: 'device',
    candidateIndex: 0,
    identifier: bytes('YOUR EXACT SDK IDENTIFIER'),
    modelName: bytes('HDK-REC192'),
    serialNumber: bytes('YOUR SERIAL'),
  },
  mode: 'nonemitting-monitor',
  historyMode: 'peek',
  historyCapacity: 256,
});

try {
  const metadata = await device.ready;
  const history = await device.read();
  console.log(metadata.identity, history.points, history.raw);
  console.log(await device.api.ulh_device_get_firmware_versions());
} finally {
  const receipt = await device.close();
  console.log(receipt.handleClosed, receipt.contextClosed, receipt.forced);
}
```

Identity values are exact nonempty native bytes, not assumed UTF-8. The C API provides identifier/model/serial only after opening a candidate. The caller therefore supplies both a point-in-time candidate index (0–127) and the expected identity. Only that candidate is opened; a mismatch is closed before telemetry reads. There is no open-all discovery or first-device fallback. Reordering candidates fails verification rather than silently selecting another device. `selectionVerified` means SDK identity matched; `physicalIdentityVerified` remains false until independent acceptance.

SDK mock creation requires `selection: {kind: 'sdk-mock', modelName, serialNumber}`. It never falls back from absent hardware to a mock. Mock records remain rendering simulation, not physiological samples.

## Data and native methods

`ready` checks runtime version/ABI, identity, connection, SDK-reported inactivity, Hap-E support/version, firmware and history metadata. It does not prime, clear or resize history. SDK 4.1.1, Windows x64, little endian, Hap-E 3 and the selected HDK profile are explicit requirements. STRATOS Explore/Inspire require separately reviewed SDK 2 material; LeapC tracking cannot replace it. Actual vendor symbol availability, driver/device behavior and throughput remain unverified.

`read(count?)` follows the required `historyMode`. `peek` can return the same records repeatedly. `consume` removes returned history. Both preserve oldest-first written count and the exact written byte prefix; empty successful history stays empty. The default capacity is 256 records, configurable 1–4096. Allocation follows this local cap, never an unchecked SDK maximum. SDK `size_t` values stay `bigint`; update frequency stays the original uint32, including zero. Time remains the native double with no inferred clock origin, units conversion or physiological timestamp. Point raw views share one owned batch buffer and preserve NaN payloads, negative zero and padding.

The typed `.api` exposes 20 selected native operations:

| Area | Methods and result |
| --- | --- |
| Version | `ulh_get_version_info()` → copied byte strings and literal 4.1.1 fields; pointer-returning query has no invented status |
| Identity | `ulh_device_get_info()` → owned identity snapshot; `ulh_device_get_identifier()`, `ulh_device_get_model_name()`, `ulh_device_get_serial_number()` → raw bytes |
| Connection | `ulh_device_info_get_connection_type()`, `ulh_device_info_is_mock()`, `ulh_device_is_mock()`, `ulh_device_is_connected()` → original enum/checked boolean |
| Firmware | `ulh_device_get_firmware_versions()` → six typed records plus exact 72-byte output, padding retained |
| History | `ulh_device_get_control_point_update_frequency()`, `ulh_device_get_recent_control_point()`, `ulh_device_get_control_point_history(count?)`, `ulh_device_consume_control_point_history(count?)`, `ulh_device_get_control_point_history_max_size()` |
| Explicit history mutation | `ulh_device_set_control_point_history_max_size(0..4096)`, `ulh_device_clear_control_point_history()`; shrinking may discard newest points per SDK documentation; local read capacity stays unchanged |
| Hap-E queries | `ulh_device_hape_get_version()`, `ulh_device_hape_is_supported()`, `ulh_device_hape_is_emitting()` |

All calls share one request credit. A competing call rejects with `busy`; invalid local input leaves a healthy session usable. No native pointer, borrowed reference or lifecycle escape is exposed. Identity/connected/inactive guards precede every operation and follow recent/history reads. Unexpected SDK-reported emission fails the monitor and preserves diagnostics. No start, stop, reset, tracker, JSON, primitive or emission command is bound. Control-point history describes rendered/mock commands, not measured acoustic pressure or ultrasound imaging.

## Ownership, deadlines and failures

Native work runs outside the JS event loop. Reads are demand driven, with one bounded queued request and no idle polling heartbeat. Defaults are 10 seconds per request, a 60-second idle lease and a 2-second close grace; options document allowed bounds. Cancellation, parent EOF and close arm a child watchdog even during blocked initialization. A stalled native call retires the owner. Close may exceed its grace while waiting for actual OS-confirmed exit; ownership is released only then. There is no hard real-time JS callback guarantee. [Common handles and awaited stream callbacks](../health-codec/docs/haptics/ULTRALEAP-HAPTICS-DEVICE.md) now complete stage 3/4. The [server workflow](../health-codec/docs/haptics/ULTRALEAP-HAPTICS-SERVER.md) adds authenticated monitoring.

Cleanup independently records the SDK emission query, selected handle close, enumeration-list release, context exit and actual child exit. A failed handle close or ambiguous native reference prevents context exit. No unsafe manual unreference substitutes for a failed close. `nonemittingObserved` is an SDK query result; `physicalStopAcknowledged` is always false. Killing a process is a forced receipt, never fabricated successful SDK cleanup.

Unknown signed SDK statuses remain signed. On failure, `closedPromise`/`close()` retains the primary operation separately from cleanup errors. History failures retain requested capacity, native returned count and the bounded zero-initialized raw output; recent/firmware failures likewise retain raw buffers without promoting them to valid samples. Null pointers, malformed booleans, changed identity and oversized counts fail explicitly. Borrowed C strings are copied with a bounded scan (default 256 bytes, configurable 32–4096); opaque bytes are preserved.

## Evidence and remaining work

53 focused tests use an original compiled synthetic C ABI library, including Node module workers, malformed responses, bounds, hangs, EOF, cancellation, lease ownership and independent cleanup failures. Strict declarations and an offline core+Node tarball consumer are checked without optional backends or workspace links. The synthetic library is a test fixture outside the packages; no vendor library, physical device or emitter has been executed. The [pinned source contract](../health-codec/docs/haptics/ULTRALEAP-HAPTICS.md) remains independently usable in browsers/workers. The separate /device entry now completes stage 3 common workflow. The separate server entry completes stage 4 ownership and monitoring. Hardware/vendor acceptance remains priority 1, last.

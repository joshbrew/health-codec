# Ultraleap HDK-REC192 haptics

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/ULTRALEAP-HAPTICS.md) · [API reference and types](#api-reference-and-types)

**Read the haptics array status and control point history.** Use the matching SDK and host. This monitoring path leaves ultrasound output off.

**External resources** · [Ultraleap downloads](https://www.ultraleap.com/downloads/haptics-dev-kit/)

<details>
<summary>Supported formats and testing limits</summary>

Selected HDK-REC192 SDK4.1.1 nonemitting monitoring

Synthetic ABI/native/common/HTTP/socket proofs. Real SDK/device and physical output pending. STRATOS SDK2 gated.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read activity once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops) · [Try a command](#device-commands)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

### Activity · Host session · `ultraleapHapticsDevice`

#### Setup

**Node host** · `health-codec-node` requires Python and the matching Ultraleap library.

[Find the connection settings and examples](../../../docs/haptics/ULTRALEAP-HAPTICS.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `pythonExecutable`, `libraryPath`, `profile`, `selection`, `mode`, `historyMode`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  ultraleapHapticsDevice,
} from 'health-codec-node/ultraleap-haptics/device';

export async function runSensor({ options }) {
  const sensor = ultraleapHapticsDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getActivity();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `activity`. Look for `points`. The connection closes after the read.

To try profile or device status, change `device.getActivity()` to `device.getProfile()` in the task. Look under `result.data.profile`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Activity | `device.getActivity()` | `'activity'` | `result.data.activity` | `points` |
| Profile or device status | `device.getProfile()` | — | `result.data.profile` | See format below |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('status')` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `close`, `stats` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('activity', (data) => {
  console.log(data?.points);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('activity')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 4) {
      await saveBatch(pending.splice(0));
    }
    if (++count === 10) break;
  }
} finally {
  if (pending.length) await saveBatch(pending.splice(0));
}
~~~

#### Handle events and stops

`onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('activity', {
  onData(data, reading) {
    console.log(reading.receivedTimeMs, data);
    return ++count < 10;
  },
  onError(error) {
    console.error(error);
  },
  onStop(end) {
    console.log(end.reason);
  },
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Device commands

Request `status` through the shared command API.

~~~js
const response = await device.command('status');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `ultraleapHapticsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Owned declaration/decoder folder. [integration.json](integration.json) lists public/protocol/source pointers;see [the SDK/model,layout and ownership guide](../../../docs/haptics/ULTRALEAP-HAPTICS.md).

`contract.ts` contains facts from the pinned public SDK4.1.1 C headers:54 declarations,48 constants,capability/model boundaries and operation effects. `codec.ts` independently decodes copied little-endian packed control-point/history and firmware structures. These are native memory snapshots,not a raw USB/HID packet decoder. `source.json` pins the archive and18 inspected files. `NOTICE` records external vendor boundaries.

Public entry:`health-codec/local/ultraleap-haptics`. It imports no native library,Node/backend,worker or hardware. The [separate optional native owner](../../../../health-codec-node/ULTRALEAP-HAPTICS.md) completes stage2/4. The [common workflow](../../../docs/haptics/ULTRALEAP-HAPTICS-DEVICE.md) completes stage 3/4. The [server workflow](../../../docs/haptics/ULTRALEAP-HAPTICS-SERVER.md) completes stage 4/4. STRATOS Explore/Inspire require separately approved/pinned SDK2 material;the public SDK4.1.1 artifact supports HDK-REC192 only. No upstream header,implementation,firmware,driver or binary is shipped.

<!-- generated driver guide -->

## Ultraleap mid-air haptics: pinned contract tools

Stage 1/4 implements independent packed-data decoders and a complete declaration catalog from the public Ultraleap Haptics SDK4.1.1 Windows-x64 artifact. It loads no SDK, opens no device and emits no ultrasound. The separate [optional native owner](../../../../health-codec-node/ULTRALEAP-HAPTICS.md) now completes stage 2/4; the [common workflow](../../../docs/haptics/ULTRALEAP-HAPTICS-DEVICE.md) now completes stage 3/4; the [authenticated server workflow](../../../docs/haptics/ULTRALEAP-HAPTICS-SERVER.md) completes stage 4/4. This is haptic rendering telemetry, not ultrasound imaging, acoustic pressure measurement or physiological sensing.

```js
import {
  ultraleapHapticsContract,
  decodeUltraleapHapticsControlPoint,
  decodeUltraleapHapticsHistory,
  decodeUltraleapHapticsFirmwareVersions,
} from 'health-codec/local/ultraleap-haptics';

// Bytes must already be copied from the exact native structures after a
// successful SDK read. These are not arbitrary USB/HID or network packets.
const point = decodeUltraleapHapticsControlPoint(copied36Bytes);
const history = decodeUltraleapHapticsHistory(
  copiedWrittenPrefix,
  writtenCount,
);
const firmware = decodeUltraleapHapticsFirmwareVersions(copied72Bytes);
console.log(point.cp, point.time, point.raw);
console.log(firmware.fpga_solver_version, firmware.hardware_version);
console.log(ultraleapHapticsContract.functions.ulh_device_hape_stop);
```

The catalog describes C declarations; its entries are not callable native methods. It records all 54 function names, return/parameter types, 48 case-sensitive enum constants and query/lifecycle/history-mutation/emission effects. The pure entry has no connection; the separate optional native entry exposes a typed selected `.api`. The separate /device entry supplies the canonical common factory. Importing one decoder remains independent of the catalog and any backend. No original vendor implementation or header is redistributed.

## Hardware and SDK boundaries

| Hardware | Inspected source | Current health-codec route |
| --- | --- | --- |
| HDK-REC192 | Public SDK4.1.1 Windows-x64 archive, three C headers, examples and packaged docs | Independent tools plus optional selected native monitoring owner |
| STRATOS Explore | Pinned vendor research README referencing SDK2.6.5; product context | Native artifact/API/ABI remains access-gated |
| STRATOS Inspire | Same separately pinned SDK2 example context | Native artifact/API/ABI remains access-gated |

The [current vendor download page](https://www.ultraleap.com/downloads/haptics-dev-kit/) explicitly limits SDK4 to HDK-REC192. Its release date is 26 April 2024; the bundled headers identify4.1.1, Windows-Win64/Public and build date19 September 2023. These are separate source facts. The packaged GettingStarted guide confirms the hardware restriction. Do not select SDK4 because the broad marketing/docs page also mentions STRATOS.

The vendor's archived [haptic-textures repository](https://github.com/ultraleap/ultraleap-labs-haptictextures/tree/5e18f7d16b4fc985e7ecbbaf1da7857e636e6a2a) references SDK2.6.5 with STRATOS. That README is useful compatibility evidence, not a pinned SDK2 ABI or permission to reuse its implementation. The current public artifact cannot fill that gap. LeapC/Hyperion hand tracking is a separate interface and does not provide a haptic emitter. Approved SDK2 headers/docs/library would be required before implementing its native route.

The owned [source manifest](source.json) pins the official archive SHA256 and 18 inspected files. The [vendor EULA](https://www.ultraleap.com/legal/haptics-eula/) and download terms remain external; this library grants no vendor software, commercial deployment or redistribution rights. The artifact was downloaded for source evaluation; no installer or vendor DLL was run. No SDK, firmware, driver, hand-tracking package or native library is bundled or installed by import.

## Exact packed input/output

The profile is `ultraleap-haptics-4.1.1-windows-x64-hdk-rec192`, little-endian, 64-bit pointers/size_t, 32-bit signed status and one-byte C bool. The compiled reference verifies the actual headers' layout rather than guessing from field names.

`decodeUltraleapHapticsControlPoint()` requires exactly 36 bytes of `ulh_control_point_at_time`. Its packed `cp` has seven float32 fields at offsets0..24: `x,y,z,dx,dy,dz,intensity`. Position units are metres; direction components are reported normalized directions and intensity is a rendered normalized field. The decoder preserves original values, including nonfinite/out-of-range values and negative zero; it does not clamp, renormalize or certify output validity. The unaligned native double `time` starts at offset 28. Its clock origin/unit mapping is not established by the header, so no UTC/device/sample timestamp is invented. Exact raw bytes retain NaN payload bits that a JavaScript number alone cannot express.

`decodeUltraleapHapticsHistory(bytes,writtenCount)` accepts0..4096 records and requires exactly `writtenCount * 36` bytes. Supply only the prefix a successful native call actually wrote, not capacity padding. It preserves oldest-first order, duplicate/nonmonotonic times and every record. One owned batch copy backs all record raw views; the original native/input memory is not retained. There is no implicit history consumption, sorting, deduplication, background polling or allocation from an unchecked native history size.

`decodeUltraleapHapticsFirmwareVersions()` requires exactly 72 bytes: six12-byte `ulh_firmware_versions_content` records named `fpga_solver_version,mcu_bootloader_version,mcu_dfu_flashloader_version,mcu_fpga_programmer_version,mcu_haptics_app_version,hardware_version`. Each retains unsigned 32-bit `git_hash`, one-byte major/minor/patch, canonical `dirty`/`valid` booleans and all three padding bytes. `valid:false` does not erase the other reported fields or prove a firmware image is suitable. No calibration or flashing claim is inferred. Component raw views share one owned complete snapshot.

All readers reject shared/detached/non-byte input, incorrect lengths and oversized batches. Intrinsic byte access avoids invoking typed-array instance length/buffer/iterator overrides. Result structures are readonly; owned byte arrays remain mutable. Copy a raw view before editing if other views of the batch must remain unchanged. DataView handles unaligned fields; there is no assumption that a36-byte record starts at an eight-byte boundary.

## Native workflow findings for the next stages

- `ulh_init/exit`, device list/free, open/close and manual reference operations have distinct native status results. Device-info list references and a successfully opened handle's reference must be released separately. A failed close does not justify manually removing the open reference or claiming shutdown.
- Pre-open info exposes connection type/mock state, but identifier/model/serial getters require an open device. `ulh_device_open_manual` is documented as unimplemented. A future owner must select an explicit candidate and verify exact identity before emission/configuration; it cannot promise serial-only pre-open selection with this declared API or silently open every device.
- Returned identifier/model/serial/version pointers are borrowed native memory. A future owner must bound/copy them while valid and zero-initialize output buffers before SDK calls so uninitialized host padding cannot leak. Null results and unknown signed status codes cannot be rewritten as successful empty strings. `version.h` declares `ulh_get_version_info` without the normal function decoration; actual runtime symbol/ABI availability remains a native-stage check.
- `get_control_point_history` is non-consuming. `consume_control_point_history` removes returned records; `clear` and history-size changes also mutate state. Shrinking is documented to lose newest points. Preserve those effects, actual written count and a single native read credit; do not apply an assumed oldest-drop ring policy.
- History is emitted/simulated control-point telemetry, not measured pressure. The mock-device API must be explicitly selected and labeled; vendor examples may create a mock automatically when hardware is absent. That fallback must not become an implicit successful physical connection.
- Hap-E support/version/emitting queries are distinct from start/stop. A start/stop return status acknowledges sending the instruction, not measured ultrasound or confirmed physical stop. `softValue` has no numeric range specified in the header; the examples'0.0 is not a general acceptance limit.
- Primitive parameters, 3x3 animator transforms, 4x4 tracking transforms, envelope/painter nodes, repeats, master volume, JSON loading and reset alter output state. Zero repeat counts mean infinite repetition. Do not import examples' open-all-device playback, ignored play status, interactive waits, unbounded native-history allocation or implicit mock behavior into a managed owner.
- The SDK's row-major transforms and LeapC example mounting/scaling matrices are explicit geometry, not universal anatomical axes. Native worker ownership, finite host deadlines, bounded transfers/backpressure and separate sent-stop/emitting/close/context/process receipts must precede output/server routes. JavaScript callbacks must not sit on an assumed hard real-time emission loop.

The catalog keeps these operations visible without providing an unreviewed writer. Native/common/server implementations must preserve full documented data access, keep SDK loading opt-in and add exact expected response types/JSDoc on the eventual selected `.api` handle.

## Validation and queue

24 focused checks cover source/model/constants, effect classification, packed field order, unaligned offsets, NaN payloads/negative zero, shared-memory rejection, owned history bounds/order and all firmware fields/padding. A separately compiled original reference program checks54 function signatures, 48 constants, all required layouts, 128 independently populated native control-point records and six firmware records against the decoders. It links/runs no vendor library and opens no hardware. Actual browser module-worker and strict offline core-only consumer proofs verify backend-free use.

The selected HDK-REC192 monitoring route is complete through stage 4/4. STRATOS SDK 2 access and managed emission remain gated. Priority 1 tracks physical and vendor runtime acceptance.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Activity · Host session · Node · ultraleapHapticsDevice

`health-codec-node/ultraleap-haptics/device` · [Type declarations](../../../../health-codec-node/src/ultraleap-haptics-device.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `ultraleapHapticsDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('activity', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('activity')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `await device.command('status')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `close`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof ultraleapHapticsDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof ultraleapHapticsDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getActivity']>;
type Reply = Awaited<ReturnType<Device['getActivity']>>;
type ActivityData = typeof result.data.activity;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'activity'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Haptics and input devices](../README.md#haptics-and-input-devices) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)

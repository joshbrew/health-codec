# Ultraleap HDK-REC192 haptics

<!-- generated overview -->

[Driver directory](../README.md#haptics-and-input-devices) · [Guide](../../../docs/haptics/ULTRALEAP-HAPTICS.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected HDK-REC192 SDK4.1.1 nonemitting monitoring**

Synthetic ABI/native/common/HTTP/socket proofs. Real SDK/device and physical output pending. STRATOS SDK2 gated.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Host session · `ultraleapHapticsDevice`

#### Setup

**Node host** · `health-codec-node` requires Python and the matching Ultraleap library.

Supply `options` when creating the driver. See the [driver guide](../../../docs/haptics/ULTRALEAP-HAPTICS.md) for the accepted values. Pass the [connection or input settings](../../../docs/haptics/ULTRALEAP-HAPTICS.md) as `setup`.

`options` uses `UltraleapHapticsDeviceOptions { pythonExecutable, libraryPath, profile, selection, mode, historyMode }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  ultraleapHapticsDevice,
} from 'health-codec-node/ultraleap-haptics/device';

const sensor = ultraleapHapticsDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getActivity();

  if (result.status === 'ok') {
    console.log(result.data.activity);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `ultraleapHapticsDevice` |
| --- | --- |
| Read once | `getActivity()`, `getProfile()` |
| Stream names | `activity` |
| Commands | `device.command('status')` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `close`, `stats` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `activity` | `points` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

Owned declaration/decoder folder. [integration.json](integration.json) lists public/protocol/source pointers;see [the SDK/model,layout and ownership guide](../../../docs/haptics/ULTRALEAP-HAPTICS.md).

`contract.ts` contains facts from the pinned public SDK4.1.1 C headers:54 declarations,48 constants,capability/model boundaries and operation effects. `codec.ts` independently decodes copied little-endian packed control-point/history and firmware structures. These are native memory snapshots,not a raw USB/HID packet decoder. `source.json` pins the archive and18 inspected files. `NOTICE` records external vendor boundaries.

Public entry:`health-codec/local/ultraleap-haptics`. It imports no native library,Node/backend,worker or hardware. The [separate optional native owner](../../../../health-codec-node/ULTRALEAP-HAPTICS.md) completes stage2/4. The [common workflow](../../../docs/haptics/ULTRALEAP-HAPTICS-DEVICE.md) completes stage 3/4. The [server workflow](../../../docs/haptics/ULTRALEAP-HAPTICS-SERVER.md) completes stage 4/4. STRATOS Explore/Inspire require separately approved/pinned SDK2 material;the public SDK4.1.1 artifact supports HDK-REC192 only. No upstream header,implementation,firmware,driver or binary is shipped.

<!-- generated driver guide -->

## Ultraleap mid-air haptics: pinned contract tools

Stage1/4 implements independent packed-data decoders and a complete declaration catalog from the public Ultraleap Haptics SDK4.1.1 Windows-x64 artifact. It loads no SDK,opens no device and emits no ultrasound. The separate [optional native owner](../../../../health-codec-node/ULTRALEAP-HAPTICS.md) now completes stage2/4;the [common workflow](../../../docs/haptics/ULTRALEAP-HAPTICS-DEVICE.md) now completes stage3/4;the [authenticated server workflow](../../../docs/haptics/ULTRALEAP-HAPTICS-SERVER.md) completes stage 4/4. This is haptic rendering telemetry,not ultrasound imaging,acoustic pressure measurement or physiological sensing.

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

The catalog describes C declarations;its entries are not callable native methods. It records all54 function names,return/parameter types,48 case-sensitive enum constants and query/lifecycle/history-mutation/emission effects. The pure entry has no connection;the separate optional native entry exposes a typed selected `.api`. The separate /device entry supplies the canonical common factory. Importing one decoder remains independent of the catalog and any backend. No original vendor implementation or header is redistributed.

## Hardware and SDK boundaries

| Hardware | Inspected source | Current health-codec route |
| --- | --- | --- |
| HDK-REC192 | Public SDK4.1.1 Windows-x64 archive,three C headers,examples and packaged docs | Independent tools plus optional selected native monitoring owner |
| STRATOS Explore | Pinned vendor research README referencing SDK2.6.5;product context | Native artifact/API/ABI remains access-gated |
| STRATOS Inspire | Same separately pinned SDK2 example context | Native artifact/API/ABI remains access-gated |

The [current vendor download page](https://www.ultraleap.com/downloads/haptics-dev-kit/) explicitly limits SDK4 to HDK-REC192. Its release date is26 April2024;the bundled headers identify4.1.1,Windows-Win64/Public and build date19 September2023. These are separate source facts. The packaged GettingStarted guide confirms the hardware restriction. Do not select SDK4 because the broad marketing/docs page also mentions STRATOS.

The vendor's archived [haptic-textures repository](https://github.com/ultraleap/ultraleap-labs-haptictextures/tree/5e18f7d16b4fc985e7ecbbaf1da7857e636e6a2a) references SDK2.6.5 with STRATOS. That README is useful compatibility evidence,not a pinned SDK2 ABI or permission to reuse its implementation. The current public artifact cannot fill that gap. LeapC/Hyperion hand tracking is a separate interface and does not provide a haptic emitter. Approved SDK2 headers/docs/library would be required before implementing its native route.

The owned [source manifest](source.json) pins the official archive SHA256 and18 inspected files. The [vendor EULA](https://www.ultraleap.com/legal/haptics-eula/) and download terms remain external;this library grants no vendor software,commercial deployment or redistribution rights. The artifact was downloaded for source evaluation;no installer or vendor DLL was run. No SDK,firmware,driver,hand-tracking package or native library is bundled or installed by import.

## Exact packed input/output

The profile is `ultraleap-haptics-4.1.1-windows-x64-hdk-rec192`,little-endian,64-bit pointers/size_t,32-bit signed status and one-byte C bool. The compiled reference verifies the actual headers' layout rather than guessing from field names.

`decodeUltraleapHapticsControlPoint()` requires exactly36 bytes of `ulh_control_point_at_time`. Its packed `cp` has seven float32 fields at offsets0..24: `x,y,z,dx,dy,dz,intensity`. Position units are metres;direction components are reported normalized directions and intensity is a rendered normalized field. The decoder preserves original values,including nonfinite/out-of-range values and negative zero;it does not clamp,renormalize or certify output validity. The unaligned native double `time` starts at offset28. Its clock origin/unit mapping is not established by the header,so no UTC/device/sample timestamp is invented. Exact raw bytes retain NaN payload bits that a JavaScript number alone cannot express.

`decodeUltraleapHapticsHistory(bytes,writtenCount)` accepts0..4096 records and requires exactly `writtenCount * 36` bytes. Supply only the prefix a successful native call actually wrote,not capacity padding. It preserves oldest-first order,duplicate/nonmonotonic times and every record. One owned batch copy backs all record raw views;the original native/input memory is not retained. There is no implicit history consumption,sorting,deduplication,background polling or allocation from an unchecked native history size.

`decodeUltraleapHapticsFirmwareVersions()` requires exactly72 bytes: six12-byte `ulh_firmware_versions_content` records named `fpga_solver_version,mcu_bootloader_version,mcu_dfu_flashloader_version,mcu_fpga_programmer_version,mcu_haptics_app_version,hardware_version`. Each retains unsigned32-bit `git_hash`,one-byte major/minor/patch,canonical `dirty`/`valid` booleans and all three padding bytes. `valid:false` does not erase the other reported fields or prove a firmware image is suitable. No calibration or flashing claim is inferred. Component raw views share one owned complete snapshot.

All readers reject shared/detached/non-byte input,incorrect lengths and oversized batches. Intrinsic byte access avoids invoking typed-array instance length/buffer/iterator overrides. Result structures are readonly;owned byte arrays remain mutable. Copy a raw view before editing if other views of the batch must remain unchanged. DataView handles unaligned fields;there is no assumption that a36-byte record starts at an eight-byte boundary.

## Native workflow findings for the next stages

- `ulh_init/exit`,device list/free,open/close and manual reference operations have distinct native status results. Device-info list references and a successfully opened handle's reference must be released separately. A failed close does not justify manually removing the open reference or claiming shutdown.
- Pre-open info exposes connection type/mock state,but identifier/model/serial getters require an open device. `ulh_device_open_manual` is documented as unimplemented. A future owner must select an explicit candidate and verify exact identity before emission/configuration;it cannot promise serial-only pre-open selection with this declared API or silently open every device.
- Returned identifier/model/serial/version pointers are borrowed native memory. A future owner must bound/copy them while valid and zero-initialize output buffers before SDK calls so uninitialized host padding cannot leak. Null results and unknown signed status codes cannot be rewritten as successful empty strings. `version.h` declares `ulh_get_version_info` without the normal function decoration;actual runtime symbol/ABI availability remains a native-stage check.
- `get_control_point_history` is non-consuming. `consume_control_point_history` removes returned records;`clear` and history-size changes also mutate state. Shrinking is documented to lose newest points. Preserve those effects,actual written count and a single native read credit;do not apply an assumed oldest-drop ring policy.
- History is emitted/simulated control-point telemetry,not measured pressure. The mock-device API must be explicitly selected and labeled;vendor examples may create a mock automatically when hardware is absent. That fallback must not become an implicit successful physical connection.
- Hap-E support/version/emitting queries are distinct from start/stop. A start/stop return status acknowledges sending the instruction,not measured ultrasound or confirmed physical stop. `softValue` has no numeric range specified in the header;the examples'0.0 is not a general acceptance limit.
- Primitive parameters,3x3 animator transforms,4x4 tracking transforms,envelope/painter nodes,repeats,master volume,JSON loading and reset alter output state. Zero repeat counts mean infinite repetition. Do not import examples' open-all-device playback,ignored play status,interactive waits,unbounded native-history allocation or implicit mock behavior into a managed owner.
- The SDK's row-major transforms and LeapC example mounting/scaling matrices are explicit geometry,not universal anatomical axes. Native worker ownership,finite host deadlines,bounded transfers/backpressure and separate sent-stop/emitting/close/context/process receipts must precede output/server routes. JavaScript callbacks must not sit on an assumed hard real-time emission loop.

The catalog keeps these operations visible without providing an unreviewed writer. Native/common/server implementations must preserve full documented data access,keep SDK loading opt-in and add exact expected response types/JSDoc on the eventual selected `.api` handle.

## Validation and queue

24 focused checks cover source/model/constants,effect classification,packed field order,unaligned offsets,NaN payloads/negative zero,shared-memory rejection,owned history bounds/order and all firmware fields/padding. A separately compiled original reference program checks54 function signatures,48 constants,all required layouts,128 independently populated native control-point records and six firmware records against the decoders. It links/runs no vendor library and opens no hardware. Actual browser module-worker and strict offline core-only consumer proofs verify backend-free use.

The selected HDK-REC192 monitoring route is complete through stage 4/4. STRATOS SDK 2 access and managed emission remain gated. Priority 1 tracks physical and vendor runtime acceptance.

# Mendi V4: BLE and common device API

<img src="../../assets/icons/mendi.svg" width="28" height="28" alt="Optical sensor protocol">

The [selected Mendi baseline is3/3 complete](MENDI-AUDIT.md), overall partial/access-gated for official research API/SDK/JSON contracts. The [six-message codec](MENDI.md) has selected-device BLE ownership, explicit native controls, common getters and browser/Capacitor/server composition. Entry remains `health-codec/local/mendi`. No new backend dependency or download. [Step2 evidence](../../evidence/audits/mendi-step2-audit.json) remains historical; physical acceptance stays last.

## Compact browser workflow

```js
import { createHealthApi } from 'health-codec/api';
import { requestMendiDevice, mendiDevice } from 'health-codec/local/mendi';

const device = await requestMendiDevice(); // from a user chooser action
const board = createHealthApi({
  head: mendiDevice({
    device,
    expected: {
      deviceId: device.id,
      firmware: observedFirmware,
      hardware: observedHardware,
    },
    source: { targetUserId: authorizedOwner, connectionId: sessionId },
    notifications: ['frame', 'adc', 'sensor', 'imu', 'calibration'],
    controls: ['optical'],
    enableOpticalOnStart: true,
  }),
}).device('head');
await board.start({});

try {
  for await (const r of board.stream('nirs')) consume(r.data.nirs, r.raw);
} finally {
  await board.disconnect();
}
```

Expected revisions are exact observed standard Device Information strings; never infer "V4" from the protobuf schema. The selected platform ID is not a universally stable hardware address. All six V4 characteristics must be discoverable. Missing characteristics and revision mismatch fail before sensor notifications/writes. Source attribution is host-supplied, not patient authentication. No FCC ID/name/default firmware is substituted.

Construction is inert. `start({})` connects and checks identity. A common getter/stream starts the configured notifications and awaits unsubscribe on completion/return. Only explicit `enableOpticalOnStart` plus the `optical` grant sends enable/disable during acquisition. Otherwise subscription performs no optical/register/calibration command. No descriptor polling, reconnect or cloud fallback. Do not mix native stream control with an active common reader.

## Getters and raw results

Literal `notifications` tuples determine getter hints. Default Frame offers NIRS, pulse optics, motion, temperature and events; ADC adds power. The generic runtime facade returns `unsupported` for a route absent from the factory.

| Getter                              | Selected native data                                                                                                                                           |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getNirs`                           | Left/right/pulse `{ir,red,ambient}` raw counts, encoded presence, `unit:'native-count'` and host-receipt clock. No HbO/HbR, wavelength or geometry assumption. |
| `getPpg`                            | Pulse IR/red/ambient counts; no ambient subtraction, BPM, saturation or calibrated amplitude.                                                                  |
| `getAccelerometer` / `getGyroscope` | Signed `{x,y,z}` counts with encoded presence. No nominal range conversion.                                                                                    |
| `getTemperature`                    | Encoded native float32 degrees Celsius. Original IEEE bits remain raw.                                                                                         |
| `getPower`                          | Selected live ADC millivolts/charging/USB/presence; no guessed percentage. Diagnostics ADC remains a separate snapshot.                                        |
| `getEvents`                         | Every selected native message, including register replies, diagnostics, calibration and unknown fields.                                                        |

Every result retains the original `MendiReading`: source, receipt sequence/time/clock, complete typed packet/raw bytes and memory accounting. Only relevant encoded fields project to a metric; unrelated/unknown-only messages cannot fabricate zero observations. Proto3 defaults remain distinguishable through `present`. Malformed messages close the source. No device timestamp, sample counter or sampling rate is invented.

## Native methods and command semantics

```js
const native = board.api.connection();
const status = await native.readMessage('diagnostics');
const imu = await native.readMessage('imu'); // packet.value.data: Uint8Array
const identity = native.identity; // exact strings and original revision bytes
```

| Method                                                            | Input/output and boundary                                                                                                                                                                                                                                     |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `start()` / `stop()`                                              | Selected notifications; awaited stop receipt separates notifications and disable-write completion. `nativeAcquisitionStopped:false` because no physical stop acknowledgment is established.                                                                   |
| `readMessage(kind)`                                               | Bounded direct read of any of the six literal kinds, with inferred native type. No register-request correlation. Empty non-Frame proto3 values are allowed.                                                                                                   |
| `sensor({read,address,data})`                                     | Requires `sensor`; command address0..255/data0..0xffffff. Zero address/data also require `optical`, because that envelope controls optics in the selected client. No register is declared universally harmless. Received full-width words remain untruncated. |
| `imu({read,address,data})`                                        | Requires `imu`; read count0..10, address0..255, up to10native bytes. Nonzero read plus write bytes rejects. Obtain responses independently.                                                                                                                   |
| `calibration({offset_l,offset_r,offset_p,enable,low_power_mode})` | Requires `calibration`; finite offsets−127..127mA and booleans. Explicit call only; no startup baseline/calibration/low-power change.                                                                                                                         |
| `setOpticalEnabled(boolean)`                                      | Requires `optical`; selected V4 Sensor convention with explicit zeros. Does not confirm physical acquisition/app state.                                                                                                                                       |
| `stats()` / `close()`                                             | Bounded credit/accounting and active/error counters; idempotent awaited close receipt, without sample history.                                                                                                                                                |

Writes use GATT write-with-response under `maxWriteBytes` (default20), with no silent truncation, fragmentation or no-response fallback. Receipts are `{kind,transportWriteCompleted:true,deviceStateConfirmed:false}`. The schema has no request identifier here; subsequent notifications are not assumed to acknowledge a command. Grants authorize transport capability, not every firmware register's meaning. `encodeMendiCommand` exposes the same bounded encoder for trusted hosts. Accessors/extra fields and invalid shapes/ranges reject. Encoding and optical-disable bookkeeping snapshot inputs before asynchronous work.

## Capacitor and trusted host composition

```js
import { createCapacitorBluetooth } from 'health-codec/local/capacitor';

const bluetooth = createCapacitorBluetooth(BleClient); // host-installed plugin
await bluetooth.initialize();
const device = await requestMendiDevice(bluetooth);
// Pass this selected device to the same factory above.
```

No plugin is imported automatically. The existing native facade keeps its operation bounds/quarantine. The browser chooser requests the vendor service plus Device Information and follows normal permission/user-action/secure-context rules. [Notification contract](https://bluetooth.spec.whatwg.org/#dom-bluetoothremotegattcharacteristic-startnotifications). A physical BLE object stays in its owning environment; it is not transferable into a worker. Synthetic browser-worker checks validate the structural GATT/session code, not a worker's direct Web Bluetooth permission.

Trusted `connectMendi({openLink,...})` hosts can supply the existing `CommandGattChannelLink` seam. ID/revision checks, six channel labels, empty-message semantics, write-with-response, unsubscribe and confirmed closure remain required. No Node BLE backend is bundled. Host adapters are created inside their owning process, not passed as browser objects to Node.

The same device definition has typed request/response commands `readMessage`, `setOpticalEnabled`, `sensor`, `imu` and `calibration`; native tools remain on `.api.connection()`. Register only explicitly allowed commands with the [existing authenticated server](../api/SERVER.md):

```js
export function createDevices(context) {
  return {
    head: {
      setup: {},
      commands: ['readMessage'], // no remote hardware writes
      device: mendiDevice({
        ...trustedHostDeviceSettings,
        source: context.source(selectedDeviceId, 'bluetooth'),
      }),
    },
  };
}
```

Trusted settings contain the host adapter and exact pins. Remote setup cannot replace devices/users/pins/control grants. Canonical HTTP/socket wire responses retain typed arrays and raw metadata. A whitelisted `command('readMessage',{kind:'adc'})` works; unregistered controls and arbitrary native methods reject. Other HTTP/socket servers can use the existing request/response dispatcher without a Mendi-specific backend.

## Bounds, lifetime and checks

One common reader owns a session. Native operations have a deadline (default10s), concurrent native calls reject `busy`, and no unlimited operation queue is added. Notification credit defaults to four outstanding readings and256KiB conservative accounting; common buffering adds its own bounded count/bytes including held readings. Overflow fails/closes rather than overwrites. Accounting covers the full raw backing buffer and a conservative field/metadata estimate, not total engine heap.

Normal stop removes listeners before sequentially awaiting stopNotifications. Close attempts owned disable/unsubscribe when no native operation is in flight, aborts the link and awaits closure. Abort, disconnect, malformed data, consumer failure and timeout fence future delivery. Shutdown and native closure share one total default 2 s budget; forced/unconfirmed cleanup stays visible. Native ownership remains quarantined until settlement and confirmed closure. A disable write/disconnect still does not prove physical acquisition shutdown. Consumer-owned unresolved promises may retain only the bounded readings already delivered; those promises cannot be canceled by native closure.

Validation covers codec/session/shared-GATT regressions, strict public hints, actual browser-module-worker lifecycle, authenticated worker HTTP and an offline two-package install. All peers/data are original synthetic fixtures; Capacitor uses a synthetic BleClient. No physical headband/phone/manufacturer app/account or new runtime was used. The [final audit](MENDI-AUDIT.md) completes selected step 3 and records remaining official research-access gates; physical acceptance stays priority 1, last.

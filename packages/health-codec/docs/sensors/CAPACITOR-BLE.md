# Native Capacitor Bluetooth

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Install and configure](#install-and-configure)
- [One native transport, existing acquisition APIs](#one-native-transport-existing-acquisition-apis)
- [Connection, packets and cleanup](#connection-packets-and-cleanup)
- [Validation](#validation)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/capacitor.svg" width="30" alt="Capacitor"> <img src="../../assets/icons/bluetooth.svg" width="30" alt="Bluetooth">

The optional `health-codec-capacitor-ble` package binds the maintained
`@capacitor-community/bluetooth-le` **BleClient** to an independently implemented
health-codec GATT boundary. The base API has no native/plugin dependencies. It does
not import device-decoder, graphscript, RxJS, muse-js or ganglion-browser.

This is BLE central acquisition on Android/iOS. It does not provide Bluetooth
Classic SPP, peripheral advertising, USB serial on phones, or arbitrary background
recording. Cyton's radio dongle uses serial, not ordinary BLE.

## Install and configure

Build `../health-codec` and `../health-codec-capacitor-ble`. These packages are
private/unpublished; use local file dependencies or private workspace packaging.
The binding is typechecked against Capacitor **8.5.3** and BLE plugin **8.3.0**.
Install matching Capacitor 8 / plugin 8 dependencies in the **host** application,
then run its Capacitor sync. Plugin registration belongs to the community plugin;
the JavaScript binding is not another native plugin.

Follow the [plugin's official native setup](https://github.com/capacitor-community/bluetooth-le#configuration):

- iOS: provide an accurate `NSBluetoothAlwaysUsageDescription`. Enable
 `bluetooth-central` background mode only when the host implements and needs it.
  iOS Simulator does not validate Bluetooth radio acquisition.
- Android: the plugin declares Bluetooth permissions and earlier location
  permissions. `initialize()` explicitly requests the permissions its configuration
  needs. Choose `androidNeverForLocation: true` only if the host actually makes
  that assertion, and apply the corresponding official manifest configuration.
  That option can filter some BLE beacons. This library never enables the radio
  or grants permissions by constructing/importing a client.
- Android/iOS still require a compatible real sensor, advertising service and
  firmware. The emulator bridge test cannot establish any of those.

## One native transport, existing acquisition APIs

```js
import { createNativeBluetooth } from 'health-codec-capacitor-ble';
import { connectHeartRate } from 'health-codec/local';

const bluetooth = createNativeBluetooth({
  operationTimeoutMs: 10000,
  maxPendingOperations: 16,
  onError: console.error,
});

// Explicit host action; may present the native permission dialog.
await bluetooth.initialize();
const session = await connectHeartRate({
  bluetooth,
  targetUserId: authorizedParticipant.id,
  connectionId: crypto.randomUUID(),
  onMeasurement(reading) {
    console.log(reading.hr, reading.rrIntervalsMs, reading.source);
  },
});

// Disconnect the acquisition client, then await complete native cleanup.
await session.close();
await bluetooth.close();
```

The same `bluetooth` object works with `connectStandardBle`, `connectPolar`,
`connectBangle` and [`connectDeviceBle`](DEVICE-PROFILES.md). Source transport labels
are `capacitor-ble`; injected hosts can override them explicitly. Bangle retains
its foreground companion protocol; generic Espruino raw UART is a separate profile.

To supply another compatible implementation without the optional package:

```js
import { createCapacitorBluetooth } from 'health-codec/local/capacitor';

const bluetooth = createCapacitorBluetooth(myBleClient, {
  maxPendingOperations: 8,
});
```

Inject the serialized **BleClient wrapper**, not the raw `BluetoothLe` plugin.
The structural interface is exported as `CapacitorBleClient`. This also supports
deterministic tests without loading native code.

## Connection, packets and cleanup

`requestDevice` maps a single service/name/namePrefix filter and optional services
to the native chooser. Multiple browser OR filters are rejected because the
native plugin's filter object cannot represent them faithfully. Short 16-bit UUIDs,
full UUIDs and the heart-rate/battery/device-information aliases normalize to full
UUIDs; unsupported aliases fail explicitly. The chooser performs an explicit scan;
no recurring scan or account polling starts automatically.

One owner is permitted per plugin instance/device ID, across transport instances.
Connects, reads, writes and notification setup/teardown are ordered per device.
The queue defaults to 16 pending operations, timeout to 10 seconds, and received
value budget to 64 KiB. Overflow is visible; raw history is not retained.
Notification/read values honor DataView byte offsets and are copied before use.
Writes snapshot input bytes before asynchronous operations.

GATT-compatible `disconnect()` initiates native shutdown. `bluetooth.close()` is the
awaitable cleanup boundary; it disconnects only sessions owned by that adapter.
A timed-out native call cannot be cancelled by JavaScript. The adapter disconnects,
discards late notifications, closes late connections, and quarantines the device
ID until outstanding native work settles. A failed native disconnect keeps the
ID quarantined. Constructing another adapter is not a safe timeout bypass.

`getMtu(deviceId)` reads a connected device's negotiated MTU when the native
implementation provides it, validating 23..517. No automatic MTU negotiation or
fragmentation of atomic control point writes occurs. UART profiles explicitly
fragment writes to 20 bytes. Bangle likewise uses 20-byte ordered writes. Do not
use arbitrary chunking for Polar PMD or other atomic protocol commands.

Profiles start passively and subscribe only to named streams. Start/resume/preset
commands are explicit. Identity/status reads are explicit. No flash upload, device
reset, firmware update, host sharing, health-store access or cloud login is triggered.
Participant metadata routes readings; the host remains responsible for authorization.

## Validation

The native binding compiles against the actual plugin's types. Unit/integration
tests inject a native client and exercise the existing HR, standard medical BLE
and Bangle factories plus the new profiles, ownership, offsets, ordered writes,
failed subscriptions, late connect cleanup, queue limits and notification limits.
Real Node workers validate transferable decoding and deadlines separately.

The isolated Android host is `../health-codec-native/example`. Its instrumentation
test `bleBindingReachesActualNativePluginWithoutScanningOrRequestingPermissions`
loads the installed community plugin and calls the new binding through the real
WebView/Capacitor/native boundary. The expected pre-initialization error establishes
that the call reached Android without requesting permissions or scanning. See
[migration evidence](../../evidence/coverage/device-migration-coverage.json) for the recorded run outcome.

Physical Android/iOS BLE pairing, MTU negotiation, reconnection, radio throughput,
background lifecycle, power use and sensor firmware remain unverified. iOS native
compilation requires Xcode. These are separate from software fixture validation.

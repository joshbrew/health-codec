# health-codec-capacitor-ble

[All packages](../README.md) · [Device API](../health-codec/docs/api/API.md) · [Setup guide](../health-codec/docs/start/RECIPES.md#capacitor-bluetooth-on-a-phone) · [Capacitor](https://capacitorjs.com/docs/getting-started) · [Bluetooth plugin](https://github.com/capacitor-community/bluetooth-le)

<img src="../health-codec/assets/icons/capacitor.svg" width="30" alt="Capacitor"> <img src="../health-codec/assets/icons/bluetooth.svg" width="30" alt="Bluetooth">

Optional native BLE central binding for independent health-codec acquisition.
Private/unpublished. No device-decoder dependency; the community Capacitor plugin
is an explicit peer dependency. It is separate from HealthKit/Health Connect and
the Wear OS phone/watch bridge.

```js
import { createNativeBluetooth } from 'health-codec-capacitor-ble';

const bluetooth = createNativeBluetooth({ onError: console.error });
await bluetooth.initialize(); // explicit native permission boundary
// Pass bluetooth to health-codec HR, medical BLE, Polar, Bangle or device-profile clients.
// On exit: await session.close(); await bluetooth.close();
```

Build with `npm install --ignore-scripts` and `npm run build`, after building
`../health-codec`. Tested dependency pair: Capacitor 8.5.3 / community BLE 8.3.0.
Install/sync the peer plugin in the host app. Construction is passive; initialization
can request permissions. Native setup, examples, bounds, MTU, timeout quarantine,
ownership and validation limits are documented in
[CAPACITOR-BLE.md](../health-codec/docs/sensors/CAPACITOR-BLE.md). Supported device fields/firmware
contracts are in [DEVICE-PROFILES.md](../health-codec/docs/sensors/DEVICE-PROFILES.md).

No publication/release license has been assigned. External plugin/framework licenses
remain their own. Physical sensor and iOS/Xcode validation are pending.

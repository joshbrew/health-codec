# Bluetooth Low Energy transport

| Source | Responsibility |
| --- | --- |
| [types.ts](types.ts) | Structural device, GATT, and characteristic interfaces shared by browsers and native adapters. |
| [command-gatt.ts](command-gatt.ts) | Owns explicitly selected characteristic pairs, bounded reads and writes, notification delivery, and cleanup. Public entry `health-codec/local/command-gatt`. |
| [capacitor.ts](capacitor.ts) | Adapts a caller-supplied `BleClient` to the same GATT interfaces. Public entry `health-codec/local/capacitor`. |

Choose the [device integration](../../integrations/) that knows its UUIDs, packet format, and native commands. In a secure browser context, the device route can use Web Bluetooth. On Android or iOS, inject a `BleClient` into `createCapacitorBluetooth`, or use `createNativeBluetooth` from the [Capacitor add-on](../../../../health-codec-capacitor-ble/README.md). Initialize the adapter before selecting a device. The Capacitor plugin is a peer of the mobile add-on. Core BLE entries have no third-party runtime dependencies.

The [device-profile client](../../local/devices/client.ts) uses these types for profile-based streaming. The standard sensor client, heart-rate client, and device-specific codecs remain independently selectable through their existing public entries.

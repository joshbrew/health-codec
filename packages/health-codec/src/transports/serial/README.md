# Browser serial transport

| Public entry | Use it for | Source |
| --- | --- | --- |
| `health-codec/local/serial-port` | Read and write bytes from an already-authorized Web Serial port. Pass it to a device decoder or own it in an application worker. | [Byte port](byte-port.ts) |
| `health-codec/local/serial` | Select a port from a user gesture and stream decoded sample blocks from a dedicated worker. Supply `onBlock` to handle each block. | [Browser connection](../../local/serial.ts), [options](options.ts), [worker session](session.ts) |
| `health-codec/local/serial-worker` | Install a worker with your own fixed-width frame decoder. Supply its URL in `connectSerial` and let the worker open the authorized port, batch samples, and apply optional filters. | [Worker entry](worker.ts), [frame decoder contract and interleaved profile](profile.ts) |

The byte port and decoded stream run in a secure browser context with Web Serial. USB serial and paired Bluetooth Classic RFCOMM can use this transport. For BLE GATT, select the device’s Bluetooth route. Device-specific packet decoding and commands live in the [integration folders](../../integrations/).

The default [browser worker](../../workers/serial-browser.ts) loads the same worker module used by custom workers. The browser waits for `onBlock` to finish before acknowledging a batch, keeping worker reads bounded even when the callback writes to storage. See [Threaded serial](../../../docs/start/RECIPES.md#threaded-serial) for setup examples.

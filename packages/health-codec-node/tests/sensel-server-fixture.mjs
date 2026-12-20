import { senselDevice } from "health-codec/local/sensel";
import { openSerialBytePort } from "health-codec/local/serial-port";
import { fixture } from "./fixtures/sensel.mjs";
export function createDevices() {
  const f = fixture();
  return {
    morph: {
      device: senselDevice(
        { force: true, accelerometer: true, events: true, profile: true },
        {
          ...f.options,
          openPort: (signal) =>
            openSerialBytePort(f.native, { baudRate: 115200, signal }),
        },
      ),
      setup: {},
    },
  };
}

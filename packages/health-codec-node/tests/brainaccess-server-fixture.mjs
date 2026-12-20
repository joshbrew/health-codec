import { brainAccessLslDevice } from "health-codec/local/brainaccess";
import {
  config,
  descriptor,
  batch,
  BrainAccessTestConnection,
} from "./fixtures/brainaccess-source.mjs";
export function createDevices() {
  const c = config(),
    d = descriptor(c);
  return {
    board: {
      device: brainAccessLslDevice(c, {
        connect: () =>
          new BrainAccessTestConnection(d, [
            batch(d),
            batch(d, 1),
            batch(d, 2),
          ]),
      }),
      setup: {},
    },
  };
}

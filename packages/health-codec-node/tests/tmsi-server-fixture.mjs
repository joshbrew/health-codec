import { tmsiLslDevice } from "health-codec/local/tmsi";
import {
  config,
  descriptor,
  batch,
  TmsiTestConnection,
} from "./fixtures/tmsi-source.mjs";
export function createDevices() {
  const d = descriptor();
  return {
    board: {
      device: tmsiLslDevice(config(d.id), {
        connect: () => new TmsiTestConnection(d, [batch(d), batch(d, 1)]),
      }),
      setup: {},
    },
  };
}

import { glasses3Device } from "health-codec/local/tobii-glasses3";
import {
  source,
  serial,
  FakeGlasses3Socket,
} from "./fixtures/tobii-glasses3.mjs";
export function createDevices() {
  return {
    glasses: {
      device: glasses3Device({
        url: "ws://selected.test/websocket",
        source,
        serial,
        socketFactory: (url, protocol) => new FakeGlasses3Socket(url, protocol),
      }),
      setup: {},
    },
  };
}

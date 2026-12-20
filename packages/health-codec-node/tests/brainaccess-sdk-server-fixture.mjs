import { brainAccessSdkSourceDevice } from "health-codec/local/brainaccess/sdk";
import {
  metadata,
  chunk,
  connection,
  source,
} from "../../health-codec/tests/fixtures/brainaccess-sdk.mjs";
export function createDevices() {
  const owner = { ...source, targetUserId: "fixture-owner" },
    m = metadata({ source: owner }),
    c = connection(m, [chunk(m, { source: owner })]);
  c.source = owner;
  return {
    board: {
      device: brainAccessSdkSourceDevice(
        { eeg: [2, 1], gyroscope: true },
        { source: owner, connect: () => c },
      ),
      setup: {},
    },
  };
}

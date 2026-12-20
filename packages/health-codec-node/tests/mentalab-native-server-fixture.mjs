import { mentalabNativeDevice } from "health-codec/local/mentalab/wire";
import {
  options,
  responding,
  info,
  exg,
  join,
} from "../../health-codec/tests/fixtures/mentalab-native.mjs";
export function createDevices() {
  const o = options(responding([join(info(), exg())]), {
    controls: ["samplingRate"],
    timeoutMs: 10000,
  });
  o.source = { ...o.source, targetUserId: "fixture-owner" };
  const device = mentalabNativeDevice({ exgPacketId: 151, eeg: [0, 7] }, o);
  return {
    board: {
      device: {
        ...device,
        commands: {
          setSamplingRate: ({ sampleRateHz }) =>
            device.api.connection().setSamplingRate(sampleRateHz),
        },
      },
      setup: {},
      commands: ["setSamplingRate"],
    },
  };
}

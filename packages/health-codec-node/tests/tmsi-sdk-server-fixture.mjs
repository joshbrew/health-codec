import {
  tmsiSdkSourceDevice,
  snapshotTmsiSdkSampleData,
} from "health-codec/local/tmsi/sdk";
import {
  source,
  metadata,
  chunk,
  connection,
} from "../../health-codec/tests/fixtures/tmsi-sdk.mjs";
export function createDevices() {
  const owner = { ...source, targetUserId: "fixture-owner" },
    m = metadata({ source: owner }),
    c = connection(m, [chunk(m)]);
  const impMeta = metadata({
      source: { ...owner, deviceId: "impedance" },
      model: "apex",
      mode: "impedance",
      channels: [
        {
          channelIndex: 4,
          name: "C3",
          realUnit: "kOhm",
          imaginaryUnit: "native-im",
        },
      ],
    }),
    imp = connection(impMeta, [chunk(impMeta)]);
  const impDevice = tmsiSdkSourceDevice(
    {},
    { source: impMeta.source, connect: () => imp },
  );
  return {
    board: {
      device: tmsiSdkSourceDevice(
        { eeg: [1, 0] },
        { source: owner, connect: () => c },
      ),
      setup: {},
    },
    impedance: {
      device: {
        ...impDevice,
        commands: {
          getImpedance: async () => {
            const raw = await impDevice.api.connection().read();
            return raw ? snapshotTmsiSdkSampleData(raw, impMeta) : null;
          },
        },
      },
      setup: {},
      commands: ["getImpedance"],
    },
  };
}

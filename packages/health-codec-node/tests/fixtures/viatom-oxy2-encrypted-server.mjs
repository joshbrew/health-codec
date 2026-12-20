import { viatomOxy2EncryptedAutomaticDevice } from "health-codec/local/viatom/oxy2-models";
import { createViatomNodeCipher } from "health-codec-node/viatom";
import { encryptedAutomaticPeer } from "../../../health-codec/tests/fixtures/viatom-oxy2-encrypted.mjs";
import { allS3Streams } from "../../../health-codec/tests/fixtures/viatom-oxy-s3.mjs";
export function createDevices() {
  const p = encryptedAutomaticPeer({
    model: "SHQO2Pro",
    respond: ({ command }) => {
      if (command === 16)
        queueMicrotask(() => {
          for (const feed of [17, 17, 19, 20]) p.emit(feed);
        });
    },
  });
  return {
    ring: {
      device: viatomOxy2EncryptedAutomaticDevice(
        {
          heartRate: true,
          sleep: true,
          ppg: "raw-optical",
          accelerometer: true,
          profile: true,
        },
        {
          ...p.options,
          authentication: {
            ...p.options.authentication,
            createCipher: createViatomNodeCipher,
          },
          streams: allS3Streams(),
        },
      ),
      setup: {},
    },
  };
}

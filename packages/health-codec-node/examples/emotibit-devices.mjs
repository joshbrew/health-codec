import { emotiBitDevice } from "health-codec/local/emotibit";
import { openEmotiBitUdpReceiver } from "health-codec-node/emotibit";
/** Host-selected passive feed only. Configure the upstream native packet sender separately;not OSC output or direct pairing. */
export function createDevices() {
  const env = process.env,
    targetUserId = env.HEALTH_CODEC_EMOTIBIT_OWNER,
    deviceId = env.HEALTH_CODEC_EMOTIBIT_DEVICE,
    localAddress = env.HEALTH_CODEC_EMOTIBIT_LOCAL_ADDRESS ?? "127.0.0.1",
    localPort = Number(env.HEALTH_CODEC_EMOTIBIT_LOCAL_PORT),
    address = env.HEALTH_CODEC_EMOTIBIT_SENDER_ADDRESS,
    port =
      env.HEALTH_CODEC_EMOTIBIT_SENDER_PORT === undefined
        ? undefined
        : Number(env.HEALTH_CODEC_EMOTIBIT_SENDER_PORT);
  if (
    !targetUserId ||
    !deviceId ||
    !address ||
    !Number.isSafeInteger(localPort) ||
    localPort < 1 ||
    localPort > 65535 ||
    (port !== undefined &&
      (!Number.isSafeInteger(port) || port < 1 || port > 65535))
  )
    throw Error(
      "Configure the trusted EmotiBit owner,device,local UDP endpoint and sender endpoint",
    );
  return {
    sensor: {
      device: emotiBitDevice(["ppg", "eda", "events"], {
        source: {
          targetUserId,
          connectionId: "emotibit-native-feed",
          deviceId,
          transport: "udp",
        },
        openDatagrams: (signal) =>
          openEmotiBitUdpReceiver({
            localAddress,
            localPort,
            remote: { address, port },
            signal,
            readTimeoutMs: null,
          }),
      }),
      setup: {},
    },
  };
}

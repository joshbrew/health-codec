import { emotiBitOscUdpDevice } from "health-codec-node/emotibit";
/** Trusted relay registration. Configure/enable OSC in Oscilloscope separately;imports start no I/O. */
export function createDevices() {
  const e = process.env,
    owner = e.HEALTH_CODEC_EMOTIBIT_OWNER,
    deviceId = e.HEALTH_CODEC_EMOTIBIT_DEVICE,
    address = e.HEALTH_CODEC_EMOTIBIT_OSC_SENDER_ADDRESS;
  if (!owner || !deviceId || !address)
    throw Error(
      "Configure the EmotiBit owner,source key and authorized OSC relay sender IP",
    );
  return {
    sensor: {
      device: emotiBitOscUdpDevice(
        ["ppg", "eda", "temperature", "accelerometer"],
        {
          source: {
            targetUserId: owner,
            connectionId: "emotibit-osc",
            deviceId,
            transport: "osc",
          },
          udp: {
            localAddress:
              e.HEALTH_CODEC_EMOTIBIT_OSC_LOCAL_ADDRESS ?? "127.0.0.1",
            localPort: Number(e.HEALTH_CODEC_EMOTIBIT_OSC_LOCAL_PORT ?? 12345),
            remote: {
              address,
              ...(e.HEALTH_CODEC_EMOTIBIT_OSC_SENDER_PORT
                ? { port: Number(e.HEALTH_CODEC_EMOTIBIT_OSC_SENDER_PORT) }
                : {}),
            },
          },
        },
      ),
      setup: {},
    },
  };
}

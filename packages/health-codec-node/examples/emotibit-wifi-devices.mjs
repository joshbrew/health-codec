import { emotiBitWifiDevice } from "health-codec-node/emotibit";
/** Trusted direct registration. Host and selected tracker must already share Wi-Fi;no discovery or credential provisioning is performed. */
export function createDevices() {
  const env = process.env,
    targetUserId = env.HEALTH_CODEC_EMOTIBIT_OWNER,
    deviceId = env.HEALTH_CODEC_EMOTIBIT_DEVICE,
    localAddress = env.HEALTH_CODEC_EMOTIBIT_LOCAL_ADDRESS,
    address = env.HEALTH_CODEC_EMOTIBIT_DEVICE_ADDRESS,
    vendorDeviceId = env.HEALTH_CODEC_EMOTIBIT_VENDOR_ID;
  if (
    !targetUserId ||
    !deviceId ||
    !localAddress ||
    !address ||
    !vendorDeviceId
  )
    throw Error(
      "Configure the trusted EmotiBit owner,source key,local interface,selected device IP and native device ID",
    );
  // Explicitly add commands:['setPower'] to this registration to authorize remote power control.
  // SD recording controls require a separate host decision;no commands are exposed by default.
  return {
    sensor: {
      device: emotiBitWifiDevice(["ppg", "eda", "accelerometer", "events"], {
        source: {
          targetUserId,
          connectionId: "emotibit-direct-wifi",
          deviceId,
          transport: "wifi",
        },
        wifi: {
          localAddress,
          device: { address, deviceId: vendorDeviceId },
          startupMode: "normal",
        },
      }),
      setup: {},
    },
  };
}

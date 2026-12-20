import { goDirectDevice } from "health-codec/local/vernier";
/** Trusted host supplies a selected BLE/HID protocol link;module URL and native configuration never come from remote setup. */
export function createDevices(context) {
  const moduleUrl = process.env.VERNIER_LINK_MODULE,
    expectedDeviceId = process.env.VERNIER_DEVICE_ID,
    periodUs = Number(process.env.VERNIER_PERIOD_US);
  const channels = JSON.parse(process.env.VERNIER_CHANNELS ?? "null");
  if (
    !moduleUrl ||
    !expectedDeviceId ||
    !Array.isArray(channels) ||
    !channels.length ||
    channels.some((c) => !Number.isInteger(c) || c < 0 || c > 31) ||
    !Number.isInteger(periodUs) ||
    periodUs < 1 ||
    periodUs > 0xffffffff
  )
    throw Error(
      "Set trusted link module URL,selected device ID,channel JSON array and integer period in microseconds",
    );
  return {
    board: {
      device: goDirectDevice(
        { activity: channels, events: true },
        {
          source: context.source("board", "native"),
          expectedDeviceId,
          periodUs,
          openLink: async (signal, fail) => {
            const host = await import(moduleUrl);
            return host.openLink(signal, fail);
          },
        },
      ),
      setup: {},
    },
  };
}

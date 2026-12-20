import { movisensDevice } from "health-codec/local/movisens";
/** Trusted host-selected module supplies authenticated/decrypted MovisensLink attributes. Nothing downloads a backend. */
export function createDevices(context) {
  const moduleUrl = process.env.MOVISENS_LINK_MODULE,
    expectedDeviceId = process.env.MOVISENS_DEVICE_ID,
    bufferedHistory = process.env.MOVISENS_BUFFERED_HISTORY;
  if (
    !moduleUrl ||
    !expectedDeviceId ||
    !["new-measurement", "resume-same-set"].includes(bufferedHistory)
  )
    throw Error(
      "Set trusted link module URL,device ID and confirmed buffered history",
    );
  return {
    board: {
      device: movisensDevice(
        { heartRate: "hrMeanBuffered", hrv: "rmssdBuffered" },
        {
          protocol: "gattlib-5",
          source: context.source("board", "bluetooth"),
          expectedDeviceId,
          bufferedHistory,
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

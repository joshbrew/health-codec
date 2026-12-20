import { noraxonDevice } from "health-codec/local/noraxon";
/** Run with the existing demo server worker; trusted process settings pin the MR origin and channel identity.
 * Replace EMG index/id/type from getHeaders(). Remote setup cannot change these settings. */
export function createDevices(context) {
  const url = process.env.NORAXON_MR_URL;
  if (!url)
    throw Error("Set trusted NORAXON_MR_URL, e.g. http://127.0.0.1:9220");
  return {
    board: {
      device: noraxonDevice(
        {
          emg: [{ index: 0, id: "REPLACE_FROM_MR_HEADERS", type: "real.emg" }],
        },
        {
          url,
          source: context.source("board", "http"),
          channelControl: "enable-all",
        },
      ),
      setup: {},
    },
  };
}

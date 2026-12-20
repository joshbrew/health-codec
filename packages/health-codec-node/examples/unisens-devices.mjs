import { unisensDirectoryDevice } from "health-codec-node/unisens";
/** Trusted host configuration only;no path or ownership comes from remote setup. */
export function createDevices(context) {
  const path = process.env.UNISENS_DIRECTORY,
    id = process.env.UNISENS_SIGNAL_FILE,
    dataType = process.env.UNISENS_SIGNAL_TYPE;
  if (!path || !id || !dataType)
    throw Error(
      "Set trusted Unisens directory,signal filename and declared numeric type",
    );
  return {
    recording: {
      device: unisensDirectoryDevice(
        { ecg: { id, dataType } },
        {
          path,
          source: context.source("recording", "file"),
          parser: { rowsPerBlock: 1024 },
        },
      ),
      setup: {},
    },
  };
}

import { labChartDevice } from "health-codec-node/powerlab";
/** Trusted server registry. Edit actual channel meanings/record here;remote setup cannot change them. */
export function createDevices(context) {
  const pythonExecutable = process.env.LABCHART_PYTHON,
    documentFullName = process.env.LABCHART_DOCUMENT;
  if (!pythonExecutable || !documentFullName)
    throw new Error("Set trusted LABCHART_PYTHON and LABCHART_DOCUMENT paths");
  return {
    board: {
      device: labChartDevice(
        { ppg: [{ channelNumber: 1, label: "Host-selected graph channel" }] },
        {
          pythonExecutable,
          documentFullName,
          recordNumber: 1,
          source: context.source("board", "labchart-com"),
          mode: "follow-record",
          events: true,
        },
      ),
      setup: {},
    },
  };
}

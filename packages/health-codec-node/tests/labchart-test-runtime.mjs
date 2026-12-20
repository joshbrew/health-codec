import { fileURLToPath } from "node:url";
import { pythonPath } from "./plux-test-runtime.mjs";
export const pythonExecutable =
  process.env.HEALTH_CODEC_LABCHART_TEST_PYTHON ?? pythonPath;
/** Trusted test launcher;no fixture hook in the production COM bridge. */
export function fixtureArgs(mode = "normal", log) {
  const path = fileURLToPath(
    new URL("./fixtures/labchart-com.py", import.meta.url),
  );
  return [
    "-c",
    `import os,runpy;os.environ['HEALTH_CODEC_LABCHART_FIXTURE']=${JSON.stringify(mode)};${log ? `os.environ['HEALTH_CODEC_LABCHART_LOG']=${JSON.stringify(log)};` : ""}runpy.run_path(${JSON.stringify(path)},run_name='__main__')`,
  ];
}
export const source = () => ({
  targetUserId: "fixture-owner",
  connectionId: "labchart-record",
  deviceId: "selected-document",
  transport: "labchart-com",
});
export const options = (mode = "normal", extra = {}) => ({
  pythonExecutable,
  pythonArgs: fixtureArgs(mode),
  documentFullName: "C:\\fixture\\capture.adicht",
  source: source(),
  channels: [1, 2],
  recordNumber: 1,
  ticksPerRead: 4,
  ...extra,
});

import {
  defineHealthDevice,
  healthReady,
  healthReading,
} from "health-codec/api";
import { openTmsiApex } from "health-codec-node/tmsi/apex";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pythonPath } from "./plux-test-runtime.mjs";
export function createDevices() {
  let current;
  const parameters = [
      "setConfiguration",
      "setClock",
      "getRecordings",
      "inspectRecording",
      "startRecordingDownload",
    ],
    empty = [
      "getRecordingConfiguration",
      "readRecording",
      "getRecordingTransferStatus",
      "stopRecordingDownload",
      "getEvent",
    ],
    names = [...parameters, ...empty];
  const commands = Object.fromEntries(
    names.map((name) => [
      name,
      (input, ctx) =>
        parameters.includes(name)
          ? ctx.session[name](input)
          : ctx.session[name](),
    ]),
  );
  const device = defineHealthDevice({
    id: "apex-management",
    transport: "native",
    setup: async (input, ctx) => {
      if (!input || Object.keys(input).length) throw Error("input");
      const c = openTmsiApex({
        pythonExecutable: pythonPath,
        libraryPath: join(
          tmpdir(),
          (new URL(import.meta.url).searchParams.get("scenario") ?? "normal") +
            ".dll",
        ),
        librarySha256: "a".repeat(64),
        bridgePath: fileURLToPath(
          new URL("./tmsi_apex_fixture.py", import.meta.url),
        ),
        deviceId: 17,
        expectedSerial: 7,
        signal: ctx.signal,
      });
      try {
        await c.ready;
        current = c;
        return healthReady(c);
      } catch (error) {
        await c.close();
        throw error;
      }
    },
    disconnect: async (ctx) => {
      await ctx.session.close();
      current = undefined;
    },
    getProfile: async (_, ctx) =>
      healthReading(await ctx.session.getConfiguration()),
    api: { connection: () => current },
    commands,
  });
  return { board: { device, setup: {}, commands: names } };
}

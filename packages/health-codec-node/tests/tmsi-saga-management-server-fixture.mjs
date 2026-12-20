import {
  defineHealthDevice,
  healthReady,
  healthReading,
} from "health-codec/api";
import { openTmsiSaga } from "health-codec-node/tmsi/saga";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pythonPath } from "./plux-test-runtime.mjs";
export function createDevices() {
  let current;
  const names = [
    "getRecordings",
    "inspectRecording",
    "getRecordingConfiguration",
    "setClock",
    "startRecordingDownload",
    "readRecording",
    "getRecordingTransferStatus",
    "stopRecordingDownload",
  ];
  const commands = Object.fromEntries(
    names.map((n) => [
      n,
      (input, ctx) =>
        [
          "readRecording",
          "getRecordingConfiguration",
          "getRecordingTransferStatus",
          "stopRecordingDownload",
        ].includes(n)
          ? ctx.session[n]()
          : ctx.session[n](input),
    ]),
  );
  const device = defineHealthDevice({
    id: "saga-management",
    transport: "native",
    setup: async (input, ctx) => {
      if (!input || Object.keys(input).length) throw Error("input");
      const c = openTmsiSaga({
        pythonExecutable: pythonPath,
        libraryPath: join(
          tmpdir(),
          (new URL(import.meta.url).searchParams.get("scenario") ?? "normal") +
            ".dll",
        ),
        librarySha256: "a".repeat(64),
        bridgePath: fileURLToPath(
          new URL("./tmsi_saga_fixture.py", import.meta.url),
        ),
        deviceId: 17,
        expectedSerial: 7,
        expectedDockSerial: 9,
        signal: ctx.signal,
      });
      try {
        await c.ready;
        current = c;
        return healthReady(c);
      } catch (e) {
        await c.close();
        throw e;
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

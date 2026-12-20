import {
  defineHealthDevice,
  healthReady,
  healthReading,
} from "health-codec/api";
import { openDsiSdk } from "health-codec-node/dsi/sdk";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pythonPath } from "./plux-test-runtime.mjs";
export function createDevices() {
  let current;
  const names = [
    "startImpedance",
    "pump",
    "getImpedance",
    "stopImpedance",
    "readMessages",
    "getBattery",
    "getAlarms",
  ];
  const noArgs = ["startImpedance", "stopImpedance", "getAlarms"];
  const commands = Object.fromEntries(
    names.map((n) => [
      n,
      (input, ctx) =>
        noArgs.includes(n) ? ctx.session[n]() : ctx.session[n](input),
    ]),
  );
  const device = defineHealthDevice({
    id: "dsi-management",
    transport: "native",
    setup: async (input, ctx) => {
      if (!input || Reflect.ownKeys(input).length) throw Error("input");
      const c = openDsiSdk({
        pythonExecutable: pythonPath,
        libraryPath: join(tmpdir(), "normal.dll"),
        librarySha256: "a".repeat(64),
        expectedApiVersion: "1.13.1",
        bridgePath: fileURLToPath(
          new URL("./dsi_sdk_management_fixture.py", import.meta.url),
        ),
        source: {
          targetUserId: "fixture-owner",
          connectionId: "idle",
          deviceId: "board7",
          transport: "serial",
        },
        port: "COM_TEST",
        expectedSerial: 7,
        timeoutMs: 3000,
        closeTimeoutMs: 1000,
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

import { emWaveDatabaseDevice } from "health-codec-node/heartmath/emdb";
const p = new URL(import.meta.url).searchParams;
export function createDevices(context) {
  return {
    session: {
      setup: {},
      device: emWaveDatabaseDevice({
        path: p.get("path"),
        pythonExecutable: p.get("python"),
        source: context.source("session", "file"),
        parser: {
          expected: { testRecId: 9007199254740993n, clientRecId: 7 },
          blockElements: 2,
        },
        ibiUnit: null,
        sampledIbiRateHz: null,
        ppg: true,
      }),
    },
  };
}

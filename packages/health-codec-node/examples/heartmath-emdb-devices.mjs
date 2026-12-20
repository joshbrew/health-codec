import { emWaveDatabaseDevice } from "health-codec-node/heartmath/emdb";
/** Trusted host configuration,not remote setup fields. Pin a permitted native client/session explicitly. */
export function createDevices(context) {
  return {
    session: {
      setup: {},
      device: emWaveDatabaseDevice({
        path: process.env.HEALTH_CODEC_EMWAVE_DATABASE,
        pythonExecutable: process.env.HEALTH_CODEC_PYTHON,
        source: context.source("session", "file"),
        parser: {
          expected: {
            clientRecId: BigInt(process.env.HEALTH_CODEC_EMWAVE_CLIENT),
            testRecId: BigInt(process.env.HEALTH_CODEC_EMWAVE_SESSION),
          },
        },
        ibiUnit: null,
        sampledIbiRateHz: null,
      }),
    },
  };
}

import { pullDevice, type PullRoute } from "../../api/pull.js";
import { createWebGazer } from "./client.js";
import { webGazerConfig, wgObject } from "./codec.js";
import {
  WebGazerError,
  type WebGazerOptions,
  type WebGazerSession,
  type WebGazerReading,
  type WebGazerProfile,
} from "./types.js";
type Reading = WebGazerReading | { readonly profile: WebGazerProfile };
type Routes = {
  readonly gaze: PullRoute<WebGazerSession, Reading> & {
    select(r: Reading): WebGazerReading | undefined;
  };
  readonly profile: PullRoute<WebGazerSession, Reading> & {
    select(r: Reading): WebGazerProfile | undefined;
  };
};
/** Register a lazy camera gaze source. Start opens the runtime/camera;getGaze runs one estimate,getProfile consumes no camera frame. Native calibration is at .api.connection(). */
export function webGazerDevice(input: Omit<WebGazerOptions, "signal">) {
  const c = webGazerConfig(input),
    o = {
      source: c.source,
      runtime: c.profile.runtime,
      regression: c.profile.regression,
      applyKalmanFilter: c.profile.applyKalmanFilter,
      video: c.profile.video,
      ...c.profile.limits,
      ...(c.bootstrapUrl ? { bootstrapUrl: c.bootstrapUrl } : {}),
      ...(c.frameUrl ? { frameUrl: c.frameUrl } : {}),
    };
  if ("signal" in wgObject(input)) throw new WebGazerError("input");
  return pullDevice<Record<string, never>, WebGazerSession, Reading, Routes>({
    id: "webgazer:" + c.source.deviceId,
    transport: "browser",
    connect: (setup, signal) => {
      if (setup !== undefined && Reflect.ownKeys(wgObject(setup)).length)
        throw new WebGazerError("input");
      return createWebGazer({ ...o, signal });
    },
    routes: {
      gaze: {
        // Respect a native calibration/prediction lease. The common reader uses its
        // existing bounded empty-pull backoff;never fault-close somebody else's cycle.
        read: (c) =>
          c.stats().pending ? Promise.resolve(null) : c.getCurrentPrediction(),
        select: (r) => ("profile" in r ? undefined : r),
      },
      profile: {
        readerKey: "profile",
        read: async (c) => ({ profile: c.metadata() }),
        select: (r) => ("profile" in r ? r.profile : undefined),
      },
    },
  });
}

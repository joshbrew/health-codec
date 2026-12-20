import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import { connectOpenXrPcm, OpenXrPcmError, xrFields } from "./openxr-client.js";
import type {
  OpenXrPcmHost,
  OpenXrPcmOptions,
  OpenXrPcmConnection,
  OpenXrPcmBlock,
  OpenXrPcmClose,
} from "./openxr-types.js";
/** Canonical inert common handle; select this entry plus only the app's chosen host transport. */
export function openXrPcmDevice<H extends OpenXrPcmHost>(
  options: OpenXrPcmOptions<H>,
) {
  let active: OpenXrPcmConnection<H> | undefined,
    starting = false,
    lastClose: OpenXrPcmClose | undefined;
  type Context = HealthOperationContext<OpenXrPcmConnection<H>>;
  return Object.freeze({
    id: "openxr-pcm",
    transport: "openxr-native",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new OpenXrPcmError("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      },
    }),
    async setup(r: Record<string, never>, c: HealthOperationContext) {
      xrFields(r, []);
      if (starting || (active && !active.closed))
        throw new OpenXrPcmError("busy");
      starting = true;
      try {
        active = await connectOpenXrPcm(options, c.signal);
        return healthReady(active);
      } finally {
        starting = false;
      }
    },
    async disconnect(c: Context) {
      lastClose = await c.session.close();
      if (active === c.session) active = undefined;
    },
    async getProfile(r: Record<string, never> | undefined, c: Context) {
      xrFields(r ?? {}, []);
      if (c.signal.aborted) throw new OpenXrPcmError("aborted");
      return healthReading(
        {
          protocol: "XR_FB_haptic_pcm",
          binding: c.session.api.opened.binding,
          state: c.session.api.opened.state,
        },
        c.session.api.opened,
      );
    },
    commands: Object.freeze({
      play: (r: OpenXrPcmBlock, c: Context) => c.session.submit(r, c.signal),
      getDeviceSampleRate: (
        r: Record<string, never> | undefined,
        c: Context,
      ) => {
        xrFields(r ?? {}, []);
        return c.session.getDeviceSampleRate(c.signal);
      },
      stop: (r: Record<string, never> | undefined, c: Context) => {
        xrFields(r ?? {}, []);
        return c.session.stop(c.signal);
      },
    }),
  });
}

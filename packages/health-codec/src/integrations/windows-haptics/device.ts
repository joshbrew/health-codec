import { healthReady, healthReading } from "../../api/index.js";
import type { HealthOperationContext } from "../../api/types.js";
import { connectWindowsInputHaptics } from "./client.js";
import { windowsHapticsFields as fields } from "./request.js";
import {
  WindowsInputHapticsError as E,
  type WindowsInputHapticsBridge,
  type WindowsInputHapticsOptions,
  type WindowsInputHapticsConnection,
  type WindowsInputHapticsClose,
  type WindowsInputHapticsPlay,
} from "./types.js";
/** Inert common device factory. Select only this entry and your app-owned native transport. */
export function windowsInputHapticsDevice<B extends WindowsInputHapticsBridge>(
  options: WindowsInputHapticsOptions<B>,
) {
  let active: WindowsInputHapticsConnection<B> | undefined,
    lastClose: WindowsInputHapticsClose | undefined,
    starting = false;
  type Context = HealthOperationContext<WindowsInputHapticsConnection<B>>;
  return Object.freeze({
    id: "windows-input-haptics",
    transport: "windows-input-haptics",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new E("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      },
    }),
    async setup(r: Record<string, never>, c: HealthOperationContext) {
      fields(r, []);
      if (starting || (active && !active.closed)) throw new E("busy");
      starting = true;
      try {
        active = await connectWindowsInputHaptics(options, c.signal);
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
      fields(r ?? {}, []);
      if (c.signal.aborted) throw new E("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      play: (r: WindowsInputHapticsPlay, c: Context) =>
        c.session.play(r, c.signal),
      stop: (r: Record<string, never> | undefined, c: Context) => {
        fields(r ?? {}, []);
        return c.session.stop(c.signal);
      },
      snapshot: (r: Record<string, never> | undefined, c: Context) => {
        fields(r ?? {}, []);
        return c.session.snapshot(c.signal);
      },
    }),
  });
}

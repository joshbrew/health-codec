import { hapticsFields } from "../../local/haptics-request.js";
import {
  AndroidViewFeedbackError as E,
  type AndroidViewFeedbackHost,
} from "./view-types.js";
import {
  createHapticsMessagePortHost,
  installHapticsBootstrap,
  waitForHapticsHost,
  type HapticsMessagePort,
  type HapticsMessagePortHost,
  type HapticsBootstrapOptions,
  type HapticsBootstrapCallbacks,
  type HapticsBootstrap,
  type HapticsPortSpec,
} from "../../local/haptics-port.js";
const fields = (v: unknown, keys: readonly string[]) =>
  hapticsFields(v, keys, () => new E("input"));
function text(v: unknown, max: number) {
  if (typeof v !== "string" || !v.length || v.length > max)
    throw new E("input");
  return v;
}
function capture(method: string, value: unknown) {
  if (method === "open") {
    fields(value, []);
    return {};
  }
  if (method === "snapshot" || method === "close") {
    const r = fields(value, ["session"]);
    return { session: text(r.session, 256) };
  }
  if (method !== "play") throw new E("input");
  const r = fields(value, ["session", "cue", "expiresAtMs"]),
    cue = fields(r.cue, ["type", "flags"]);
  const type = text(cue.type, 64);
  if (
    Object.hasOwn(cue, "flags") &&
    (!Number.isInteger(cue.flags) ||
      Number(cue.flags) < 0 ||
      Number(cue.flags) > 3)
  )
    throw new E("input");
  if (!Number.isSafeInteger(r.expiresAtMs) || Number(r.expiresAtMs) < 0)
    throw new E("input");
  return {
    session: text(r.session, 256),
    cue: { type, ...(Object.hasOwn(cue, "flags") ? { flags: cue.flags } : {}) },
    expiresAtMs: r.expiresAtMs,
  };
}

const spec: HapticsPortSpec = Object.freeze({
  protocol: "view-feedback",
  channel: "health-codec.android-view-feedback",
  armName: "__healthCodecAndroidViewBootstrap",
  maxUnits: 8192,
  maxValues: 512,
  maxDepth: 8,
  capture,
  error: E,
});
export interface AndroidViewFeedbackPort extends HapticsMessagePort {}
export interface AndroidViewFeedbackPortHost<
  P extends AndroidViewFeedbackPort = AndroidViewFeedbackPort,
> extends HapticsMessagePortHost<P> {
  readonly protocol: "view-feedback";
}
export interface AndroidViewFeedbackBootstrapOptions extends HapticsBootstrapOptions {}
export interface AndroidViewFeedbackBootstrapCallbacks extends Omit<
  HapticsBootstrapCallbacks,
  "onHost"
> {
  readonly onHost: (host: AndroidViewFeedbackPortHost<MessagePort>) => void | Promise<void>;
}
export interface AndroidViewFeedbackBootstrap extends HapticsBootstrap {}
/** UI-feedback protocol over the canonical bounded native port engine. */
export function createAndroidViewFeedbackPortHost<
  P extends AndroidViewFeedbackPort,
>(port: P, token: string): AndroidViewFeedbackPortHost<P> {
  return createHapticsMessagePortHost(
    port,
    token,
    spec,
  ) as AndroidViewFeedbackPortHost<P>;
}
/** Explicit top-frame UI handoff;no playback replay or idle polling. */
export function installAndroidViewFeedbackBootstrap(
  window: Window,
  options: AndroidViewFeedbackBootstrapCallbacks,
): AndroidViewFeedbackBootstrap {
  return installHapticsBootstrap(
    window,
    options as HapticsBootstrapCallbacks,
    spec,
  );
}
export function waitForAndroidViewFeedbackHost(
  window: Window,
  options: AndroidViewFeedbackBootstrapOptions = {},
): Promise<AndroidViewFeedbackPortHost<MessagePort>> {
  return waitForHapticsHost(window, options, spec) as Promise<
    AndroidViewFeedbackPortHost<MessagePort>
  >;
}

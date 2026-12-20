import { hapticsFields } from "../../local/haptics-request.js";
import { AndroidVibratorError as E } from "./vibrator-types.js";
import {
  vibratorPlay,
  vibratorIds,
  vibratorInteger as int,
} from "./vibrator-request.js";
import { managerPlay, managerTarget } from "./manager-request.js";
import { frequencyRequest, presetIds } from "./envelope-request.js";
import {
  createHapticsMessagePortHost,
  installHapticsBootstrap,
  waitForHapticsHost,
  type HapticsPortSpec,
  type HapticsMessagePort,
  type HapticsMessagePortHost,
  type HapticsBootstrap,
  type HapticsBootstrapCallbacks,
  type HapticsBootstrapOptions,
} from "../../local/haptics-port.js";
export type AndroidActuatorProtocol = "vibrator" | "vibrator-manager";
/** Browser MessagePort or an injected compatible port. It remains caller-owned until host.close(). */
export interface AndroidActuatorPort extends HapticsMessagePort {}
export interface AndroidActuatorPortHost<
  P extends AndroidActuatorPort = AndroidActuatorPort,
  T extends AndroidActuatorProtocol = AndroidActuatorProtocol,
> extends HapticsMessagePortHost<P> {
  /** Exact native session family;cannot be switched or rebound on a used port. */
  readonly protocol: T;
}
export interface AndroidActuatorBootstrap extends HapticsBootstrap {}
export interface AndroidActuatorBootstrapCallbacks<
  T extends AndroidActuatorProtocol,
> extends Omit<HapticsBootstrapCallbacks, "onHost"> {
  readonly protocol: T;
  /** A new explicit native offer,never playback replay. Concrete host owns the transferred port lifetime. */
  readonly onHost: (
    host: AndroidActuatorPortHost<MessagePort, T>,
  ) => void | Promise<void>;
}
export interface AndroidActuatorBootstrapOptions<
  T extends AndroidActuatorProtocol,
> extends HapticsBootstrapOptions {
  readonly protocol: T;
}
const fields = (v: unknown, keys: readonly string[]) =>
  hapticsFields(v, keys, () => new E("input"));
const session = (r: Record<string, unknown>) => {
  if (
    typeof r.session !== "string" ||
    !r.session.length ||
    r.session.length > 256
  )
    throw new E("input");
  return r.session;
};
function capture(
  protocol: AndroidActuatorProtocol,
  method: string,
  input: unknown,
) {
  const manager = protocol === "vibrator-manager";
  if (method === "open") {
    fields(input, []);
    return {};
  }
  if (["stop", "snapshot", "close"].includes(method)) {
    const r = fields(input, ["session"]);
    return { session: session(r) };
  }
  if (method === "play") {
    const r = fields(
      input,
      manager
        ? ["session", "combination", "attributes", "expiresAtMs"]
        : ["session", "effect", "attributes", "expiresAtMs"],
    );
    if (!int(r.expiresAtMs)) throw new E("input");
    const attrs = Object.hasOwn(r, "attributes")
      ? { attributes: r.attributes }
      : {};
    // Structural maximum known schema only;clients and native sessions apply actual private SDK/target gates.
    const play = manager
      ? managerPlay(
          { combination: r.combination, ...attrs },
          37,
          undefined,
          3700002,
        )
      : vibratorPlay({ effect: r.effect, ...attrs }, 37, 3700002);
    return { session: session(r), ...play, expiresAtMs: r.expiresAtMs };
  }
  const target = manager ? ["vibratorId"] : [];
  if (method === "targetProfile" && manager) {
    const r = fields(input, ["session", ...target]);
    return { session: session(r), vibratorId: managerTarget(r.vibratorId) };
  }
  if (method === "frequencyProfile") {
    const r = fields(input, [
        "session",
        ...target,
        "frequenciesHz",
        "minimumOutputAccelerationsGs",
      ]),
      { session: _, vibratorId, ...query } = r;
    return {
      session: session(r),
      ...(manager ? { vibratorId: managerTarget(vibratorId) } : {}),
      ...frequencyRequest(query),
    };
  }
  if (
    [
      "effectSupport",
      "primitiveSupport",
      "primitiveDurations",
      "presetSupport",
    ].includes(method)
  ) {
    const r = fields(input, ["session", ...target, "ids"]);
    return {
      session: session(r),
      ...(manager ? { vibratorId: managerTarget(r.vibratorId) } : {}),
      ids:
        method === "presetSupport"
          ? presetIds(r.ids)
          : vibratorIds(r.ids, method !== "effectSupport"),
    };
  }
  throw new E("input");
}
const specs = new Map<AndroidActuatorProtocol, HapticsPortSpec>();
function spec(protocol: AndroidActuatorProtocol) {
  if (protocol !== "vibrator" && protocol !== "vibrator-manager")
    throw new E("input");
  let s = specs.get(protocol);
  if (!s) {
    s = Object.freeze({
      protocol,
      channel: "health-codec.android-" + protocol,
      armName: "__healthCodecAndroidActuatorBootstrap",
      maxUnits: 1048576,
      maxValues: 131072,
      maxDepth: 64,
      nativeFloats: true,
      capture: (method: string, r: unknown) => capture(protocol, method, r),
      error: E,
    });
    specs.set(protocol, s);
  }
  return s;
}
/** Bind one explicitly transferred native port to its unguessable native token and session family.
 * Returns an inert request host suitable for createAndroidVibratorBridge or createAndroidVibratorManagerBridge.
 * Uses 15 ordinary request credits plus a reserved close credit;no automatic retries,login,SDK install or playback.
 * Frames are bounded to 1 Mi UTF-16 units,131072 values and depth64. Native SDK/target gates remain authoritative.
 * Reusing the same port/token/protocol returns the same host,including its closed tombstone;another binding throws busy.
 * Closing the transport aborts pending requests;it does not by itself acknowledge native motor cancellation.
 */
export function createAndroidActuatorPortHost<
  P extends AndroidActuatorPort,
  T extends AndroidActuatorProtocol,
>(
  port: P,
  token: string,
  options: { readonly protocol: T },
): AndroidActuatorPortHost<P, T> {
  fields(options, ["protocol"]);
  return createHapticsMessagePortHost(
    port,
    token,
    spec(options.protocol),
  ) as AndroidActuatorPortHost<P, T>;
}
/** Install in the trusted top frame before native AndroidActuatorWebView.offer().
 * Native arms a fresh token before transferring a protocol-bound port to its exact allowed origin.
 * onHost can connect the selected device asynchronously. A failing callback closes that host and invokes onError.
 * The listener survives native lifecycle loss for a fresh explicit offer;it never reconnects or replays playback.
 * Pagehide,abort or close removes listeners/arm slot and closes the current host. No timer runs while idle.
 */
export function installAndroidActuatorBootstrap<
  T extends AndroidActuatorProtocol,
>(
  window: Window,
  options: AndroidActuatorBootstrapCallbacks<T>,
): AndroidActuatorBootstrap {
  const r = fields(options, [
      "protocol",
      "onHost",
      "onError",
      "signal",
      "transferTimeoutMs",
    ]),
    { protocol, ...callbacks } = r;
  return installHapticsBootstrap(
    window,
    callbacks as unknown as HapticsBootstrapCallbacks,
    spec(protocol as T),
  );
}
/** One-shot bootstrap with a bounded wait (default10s),retaining the accepted host's page/abort lifetime.
 * Install before the native page-finished/offer hook. A timeout releases the top-frame arm slot.
 */
export function waitForAndroidActuatorHost<T extends AndroidActuatorProtocol>(
  window: Window,
  options: AndroidActuatorBootstrapOptions<T>,
): Promise<AndroidActuatorPortHost<MessagePort, T>> {
  const r = fields(options, ["protocol", "signal", "timeoutMs"]),
    { protocol, ...wait } = r;
  return waitForHapticsHost(window, wait, spec(protocol as T)) as Promise<
    AndroidActuatorPortHost<MessagePort, T>
  >;
}

import {
  hapticsFields,
  assertHapticsSignal,
} from "../../local/haptics-request.js";
import { ownCueSession } from "../../local/haptics-cue-session.js";
import {
  UIKitFeedbackError as E,
  type UIKitFeedbackOptions,
  type UIKitFeedbackBridge,
  type UIKitFeedbackGenerator,
  type UIKitFeedbackCue,
  type UIKitFeedbackConnection,
  type UIKitFeedbackCapabilities,
  type UIKitFeedbackReceipt,
} from "./uikit-types.js";
export const uikitFeedbackFields = (v: unknown, keys: readonly string[]) =>
  hapticsFields(v, keys, () => new E("input"));
const styles = ["light", "medium", "heavy", "soft", "rigid"],
  notifications = ["success", "warning", "error"];
function generator(value: unknown): UIKitFeedbackGenerator {
  const v = uikitFeedbackFields(value, ["kind", "style"]);
  if (
    !["impact", "notification", "selection", "canvas"].includes(
      v.kind as string,
    )
  )
    throw new E("input");
  if (v.kind === "impact") {
    if (!styles.includes(v.style as string)) throw new E("input");
    return Object.freeze({
      kind: "impact",
      style: v.style,
    }) as UIKitFeedbackGenerator;
  }
  if (Object.hasOwn(v, "style")) throw new E("input");
  return Object.freeze({ kind: v.kind }) as UIKitFeedbackGenerator;
}
function cue(
  value: unknown,
  caps: UIKitFeedbackCapabilities,
): UIKitFeedbackCue {
  const kind = uikitFeedbackFields(value, [
    "kind",
    "style",
    "intensity",
    "at",
    "type",
    "event",
  ]).kind;
  const fields =
    kind === "impact"
      ? ["kind", "style", "intensity", "at"]
      : kind === "notification"
        ? ["kind", "type", "at"]
        : kind === "selection"
          ? ["kind", "at"]
          : kind === "canvas"
            ? ["kind", "event", "at"]
            : [];
  const v = uikitFeedbackFields(value, fields);
  generator(kind === "impact" ? { kind, style: v.style } : { kind });
  if (
    kind === "impact" &&
    Object.hasOwn(v, "intensity") &&
    (typeof v.intensity !== "number" ||
      !Number.isFinite(v.intensity) ||
      v.intensity < 0 ||
      v.intensity > 1)
  )
    throw new E("input");
  if (kind === "notification" && !notifications.includes(v.type as string))
    throw new E("input");
  if (
    kind === "canvas" &&
    !["alignment", "pathCompleted"].includes(v.event as string)
  )
    throw new E("input");
  let at: Readonly<{ x: number; y: number }> | undefined;
  if (Object.hasOwn(v, "at")) {
    const p = uikitFeedbackFields(v.at, ["x", "y"]);
    if (
      typeof p.x !== "number" ||
      !Number.isFinite(p.x) ||
      typeof p.y !== "number" ||
      !Number.isFinite(p.y)
    )
      throw new E("input");
    at = Object.freeze({ x: p.x, y: p.y });
  }
  if (kind === "canvas" && !at) throw new E("input");
  if ((kind === "canvas" && !caps.canvas) || (at && !caps.location))
    throw new E("unsupported");
  return Object.freeze({
    ...v,
    ...(at ? { at } : {}),
  }) as unknown as UIKitFeedbackCue;
}
/** Explicit optional UIKit host. Native discrete cues have no completion/cancellation API. */
export async function connectUIKitFeedback<B extends UIKitFeedbackBridge>(
  input: UIKitFeedbackOptions<B>,
  signal?: AbortSignal,
): Promise<UIKitFeedbackConnection<B>> {
  const o = uikitFeedbackFields(input, [
      "bridge",
      "signal",
      "requestTimeoutMs",
      "closeTimeoutMs",
    ]),
    bridge = input.bridge;
  if (!bridge || typeof bridge.request !== "function") throw new E("input");
  const budget = (v: unknown, d: number) => {
    const n = v ?? d;
    if (!Number.isSafeInteger(n) || Number(n) < 1 || Number(n) > 60000)
      throw new E("input");
    return Number(n);
  };
  const signals = [input.signal, signal].filter(
    (s): s is AbortSignal => s !== undefined,
  );
  for (const s of signals) assertHapticsSignal(s, () => new E("input"));
  const owner = await ownCueSession({
    target: bridge,
    open: () => bridge.request("open", {}),
    close: (session) => bridge.request("close", { session }),
    requestMs: budget(o.requestTimeoutMs, 5000),
    closeMs: budget(o.closeTimeoutMs, 2000),
    signals,
    error: (code, raw) => (raw instanceof E ? raw : new E(code, raw)),
    validOpen: (v) =>
      !!v &&
      typeof v.session === "string" &&
      !!v.session &&
      !!v.capabilities &&
      ["ios", "mac-catalyst"].includes(v.capabilities.platform) &&
      ["viewBound", "location", "canvas"].every(
        (k) =>
          typeof (v.capabilities as unknown as Record<string, unknown>)[k] ===
          "boolean",
      ) &&
      v.capabilities.physicalOutput === "unknown" &&
      v.capabilities.physicalStop === false &&
      v.capabilities.completion === false &&
      Number.isSafeInteger(v.capabilities.maxGenerators) &&
      v.capabilities.maxGenerators === 8 &&
      Array.isArray(v.capabilities.impactStyles) &&
      styles.every((s) => v.capabilities.impactStyles.includes(s as never)) &&
      Array.isArray(v.capabilities.notificationTypes) &&
      notifications.every((s) =>
        v.capabilities.notificationTypes.includes(s as never),
      ),
    validClose: (v, s) =>
      !!v &&
      v.session === s &&
      v.released === true &&
      v.outputStop === "unsupported" &&
      Number.isSafeInteger(v.releasedGenerators) &&
      v.releasedGenerators >= 0 &&
      v.releasedGenerators <= 8,
  });
  const caps = Object.freeze({
    ...owner.opened.capabilities,
    impactStyles: Object.freeze([...owner.opened.capabilities.impactStyles]),
    notificationTypes: Object.freeze([
      ...owner.opened.capabilities.notificationTypes,
    ]),
  });
  function receipt(raw: UIKitFeedbackReceipt, expected: readonly string[]) {
    if (
      !raw ||
      raw.session !== owner.session ||
      raw.accepted !== true ||
      !expected.includes(raw.method) ||
      !Number.isSafeInteger(raw.generators) ||
      raw.generators < 0 ||
      raw.generators > 8
    )
      throw new E("protocol");
    return raw;
  }
  const connection: UIKitFeedbackConnection<B> = {
    api: Object.freeze({ bridge, opened: owner.opened }),
    get closed() {
      return owner.closed;
    },
    get closeResult() {
      return owner.closeResult;
    },
    profile: () => owner.opened,
    close: owner.close,
    async prepare(request, s) {
      const g = generator(request);
      if (g.kind === "canvas" && !caps.canvas)
        return Promise.reject(new E("unsupported"));
      return owner.run(
        async (session) =>
          receipt(await bridge.request("prepare", { session, generator: g }), [
            "prepare",
          ]),
        s,
      );
    },
    async play(request, s) {
      const c = cue(request, caps),
        method =
          c.kind === "impact"
            ? "impactOccurred"
            : c.kind === "notification"
              ? "notificationOccurred"
              : c.kind === "selection"
                ? "selectionChanged"
                : c.event === "alignment"
                  ? "alignmentOccurred"
                  : "pathCompleted";
      return owner.run(
        async (session) =>
          receipt(await bridge.request("play", { session, cue: c }), [method]),
        s,
      );
    },
    async release(request, s) {
      const g = generator(request);
      return owner.run(
        async (session) =>
          receipt(await bridge.request("release", { session, generator: g }), [
            "release",
          ]),
        s,
      );
    },
    async snapshot(s) {
      return owner.run(async (session) => {
        const raw = await bridge.request("snapshot", { session });
        if (
          !raw ||
          raw.session !== session ||
          !Number.isSafeInteger(raw.generators) ||
          raw.generators < 0 ||
          raw.generators > 8 ||
          !Array.isArray(raw.generatorKeys) ||
          raw.generatorKeys.length !== raw.generators ||
          raw.generatorKeys.some((k) => typeof k !== "string")
        )
          throw new E("protocol");
        return raw;
      }, s);
    },
  };
  return Object.freeze(connection);
}

import { hapticsFields } from "../../local/haptics-request.js";
import { WeartError } from "./error.js";
import {
  weartHands,
  weartPoints,
  weartJsonQueries,
  weartCsvControls,
} from "./constants.js";
import type {
  WeartCommand,
  WeartCommandScope,
  WeartHand,
  WeartPoint,
} from "./types.js";
const fields = (v: unknown, keys: readonly string[]) =>
  hapticsFields(v, keys, () => new WeartError("input"));
const encoder = new TextEncoder();
const numeric = (
  v: unknown,
  min = -Number.MAX_VALUE,
  max = Number.MAX_VALUE,
) => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw new WeartError("input");
  return v;
};
function vector(v: unknown): readonly number[] {
  if (!Array.isArray(v) || v.length !== 3 || Reflect.ownKeys(v).length !== 4)
    throw new WeartError("input");
  return [0, 1, 2].map((i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !d.enumerable || !("value" in d)) throw new WeartError("input");
    return numeric(d.value);
  });
}
const token = (v: unknown) => {
  if (
    typeof v !== "string" ||
    !v.length ||
    v.length > 128 ||
    !/^[A-Za-z0-9_.-]+$/.test(v)
  )
    throw new WeartError("input");
  return v;
};
function target(r: Record<string, unknown>): readonly [WeartHand, WeartPoint] {
  if (
    !weartHands.includes(r.handSide as WeartHand) ||
    !weartPoints.includes(r.point as WeartPoint)
  )
    throw new WeartError("input");
  return [r.handSide as WeartHand, r.point as WeartPoint];
}
const join = (values: readonly (string | number)[]) =>
  values
    .map((v) => (typeof v === "number" && Object.is(v, -0) ? "-0" : String(v)))
    .join(":");
function encode(request: WeartCommand): {
  text: string;
  scope: WeartCommandScope;
} {
  const r = fields(request, [
    "type",
    "tracking",
    "clientType",
    "clientVersion",
    "handSide",
    "point",
    "level",
    "force",
    "index",
    "velocity",
    "volume",
    "ts",
  ]);
  const type = r.type;
  if (weartJsonQueries.includes(type as (typeof weartJsonQueries)[number])) {
    const v = fields(request, ["type", "ts"]);
    if (typeof v.ts !== "number" || !Number.isSafeInteger(v.ts))
      throw new WeartError("input");
    return {
      text: JSON.stringify({ type, ts: v.ts }),
      scope:
        type === "MW_GET_STATUS" ||
        type === "WA_GET_STATUS" ||
        type === "DEVICES_GET_STATUS"
          ? "query"
          : "middleware-control",
    };
  }
  if (weartCsvControls.includes(type as (typeof weartCsvControls)[number])) {
    fields(request, ["type"]);
    return { text: type as string, scope: "middleware-control" };
  }
  if (type === "StartFromClient") {
    if (r.tracking === "DEFAULT") {
      fields(request, ["type", "tracking"]);
      return { text: "StartFromClient", scope: "middleware-control" };
    }
    const v = fields(request, [
      "type",
      "tracking",
      "clientType",
      "clientVersion",
    ]);
    if (v.tracking !== "WEART_HAND") throw new WeartError("input");
    return {
      text: [
        "StartFromClient",
        token(v.clientType),
        token(v.clientVersion),
        "TrackType1",
      ].join(":"),
      scope: "middleware-control",
    };
  }
  if (type === "temperature") {
    const v = fields(request, ["type", "handSide", "point", "level"]);
    return {
      text: join([type, numeric(v.level, 0, 1), ...target(v)]),
      scope: "target-output",
    };
  }
  if (type === "force") {
    const v = fields(request, ["type", "handSide", "point", "force"]);
    return {
      text: join([type, ...vector(v.force), ...target(v)]),
      scope: "target-output",
    };
  }
  if (type === "texture") {
    const v = fields(request, [
      "type",
      "handSide",
      "point",
      "index",
      "velocity",
      "volume",
    ]);
    const index = numeric(v.index, 0, 255);
    if (!Number.isInteger(index) || (index > 21 && index !== 255))
      throw new WeartError("input");
    return {
      text: join([
        type,
        index,
        ...vector(v.velocity),
        numeric(v.volume, 0, 100),
        ...target(v),
      ]),
      scope: "target-output",
    };
  }
  if (
    type === "stopTemperature" ||
    type === "stopForce" ||
    type === "stopTexture"
  ) {
    const v = fields(request, ["type", "handSide", "point"]);
    return { text: [type, ...target(v)].join(":"), scope: "target-output" };
  }
  throw new WeartError("input");
}
/** Produce one complete '~'-terminated native command. No socket, timer, SDK or actuator is touched.
 * Force/velocity remain full native vectors. A future managed executor must enforce its own units,
 * finite hold, target ownership, worker watchdog and output authorization before writing these bytes.
 */
export function encodeWeartCommand(request: WeartCommand): Uint8Array {
  return encoder.encode(encode(request).text + "~");
}
/** Pure classifier for an embedding executor's allowlist; this is not an authorization grant. */
export function weartCommandScope(request: WeartCommand): WeartCommandScope {
  return encode(request).scope;
}

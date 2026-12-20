import {
  AndroidVibratorError as E,
  type AndroidVibratorEffect,
} from "./vibrator-types.js";
import {
  vibratorFields as fields,
  vibratorArray,
  vibratorInteger as int,
  vibratorPlay,
  vibratorAttributes,
} from "./vibrator-request.js";
import type {
  AndroidVibratorManagerPlay,
  AndroidVibratorTarget,
} from "./manager-types.js";
import { effectEntries } from "./envelope-request.js";
export function managerTarget(
  v: unknown,
  openedIds?: readonly number[],
): AndroidVibratorTarget {
  if (v === "default") return v;
  if (!int(v, 0, 2147483647)) throw new E("input");
  if (openedIds && !openedIds.includes(v)) throw new E("unavailable");
  return v;
}
export function managerPlay(
  input: unknown,
  sdk: number,
  openedIds: readonly number[] | undefined,
  sdkFull?: number,
): AndroidVibratorManagerPlay {
  const r = fields(input, ["combination", "attributes"]),
    h = fields(r.combination, ["kind", "effect", "effects"]);
  let combination: AndroidVibratorManagerPlay["combination"];
  if (h.kind === "all") {
    fields(r.combination, ["kind", "effect"]);
    combination = Object.freeze({
      kind: "all",
      effect: vibratorPlay({ effect: h.effect }, sdk, sdkFull).effect,
    });
  } else if (h.kind === "parallel") {
    fields(r.combination, ["kind", "effects"]);
    const ids = new Set<number>();
    let cost = 0;
    const effects = vibratorArray(h.effects, 64, (v) => {
      const row = fields(v, ["vibratorId", "effect"]),
        id = managerTarget(row.vibratorId, openedIds);
      if (id === "default" || ids.has(id)) throw new E("input");
      ids.add(id);
      const effect = vibratorPlay({ effect: row.effect }, sdk, sdkFull).effect;
      cost += effectEntries(effect);
      if (cost > 8192) throw new E("input");
      return Object.freeze({ vibratorId: id, effect });
    });
    if (!effects.length) throw new E("input");
    combination = Object.freeze({ kind: "parallel", effects });
  } else throw new E("input");
  if (openedIds && !openedIds.length) throw new E("unavailable");
  if (!Object.hasOwn(r, "attributes")) return Object.freeze({ combination });
  const attributes = vibratorAttributes(r.attributes, sdk, 31);
  if (attributes.kind !== "vibration") throw new E("input");
  return Object.freeze({ combination, attributes });
}

import { parseBoundedJson } from "../../files/json.js";
import { BidsError } from "./types.js";
import type { BidsJsonValue } from "./model.js";
/** Shared bounded JSON boundary;BIDS retains its public error vocabulary. */
export function parseBidsJson(
  text: string,
  maxValues: number,
  maxDepth: number,
): BidsJsonValue {
  return parseBoundedJson(
    text,
    maxValues,
    maxDepth,
    (code) => new BidsError(code === "capacity" ? "bounds" : "json"),
  );
}

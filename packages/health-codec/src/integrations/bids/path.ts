import { BidsError } from "./types.js";
import { utf8Length } from "../../files/binary.js";
import type { BidsName } from "./types.js";
import {
  bidsEntityOrder,
  bidsIndexEntities,
  bidsExtensions,
} from "./schema.js";
/** Strict portable dataset-relative paths; no decoding, normalization, traversal, URI or absolute path support. */
export function bidsPath(input: string): string {
  if (
    typeof input !== "string" ||
    input.length === 0 ||
    input.length > 4096 ||
    /[\\:%?#\x00-\x1f\x7f]/.test(input)
  )
    throw new BidsError("path");
  try {
    utf8Length(input);
  } catch {
    throw new BidsError("path");
  }
  const parts = input.split("/");
  if (
    parts.length > 64 ||
    parts.some(
      (p) =>
        !p ||
        p === "." ||
        p === ".." ||
        p.endsWith(".") ||
        p.endsWith(" ") ||
        /[<>"|*]/.test(p) ||
        /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(p),
    )
  )
    throw new BidsError("path");
  return input;
}
/** Syntax/entity ordering parser, not a suffix/modality conformance validator. Unknown entity names are rejected. */
export function parseBidsName(input: string): BidsName {
  const path = bidsPath(input),
    slash = path.lastIndexOf("/"),
    directory = path.slice(0, slash < 0 ? 0 : slash),
    filename = path.slice(slash + 1);
  const extension =
    bidsExtensions.find((ext) => filename.endsWith(ext)) ??
    filename.slice(
      filename.indexOf(".") < 0 ? filename.length : filename.indexOf("."),
    );
  if (!extension || extension === ".") throw new BidsError("path");
  const fields = filename.slice(0, -extension.length).split("_"),
    suffix = fields.pop()!;
  if (!/^[A-Za-z0-9]+$/.test(suffix)) throw new BidsError("path");
  const entities: Record<string, string> = Object.create(null);
  let last = -1;
  for (const field of fields) {
    const m = /^([a-z]+)-([A-Za-z0-9+]+)$/.exec(field);
    if (!m) throw new BidsError("path");
    const index = bidsEntityOrder.indexOf(m[1]);
    if (
      index <= last ||
      index < 0 ||
      (bidsIndexEntities.has(m[1]) && !/^\d+$/.test(m[2]))
    )
      throw new BidsError("path");
    last = index;
    entities[m[1]] = m[2];
  }
  // Subject/session scope in the path must agree with the filename, including exact label spelling.
  for (const part of directory.split("/")) {
    const m = /^(sub|ses)-([A-Za-z0-9+]+)$/.exec(part);
    if (m && entities[m[1]] !== m[2]) throw new BidsError("path");
  }
  return Object.freeze({
    path,
    directory,
    suffix,
    extension,
    entities: Object.freeze(entities),
  });
}

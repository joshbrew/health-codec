import { HealthImportError, importInteger } from "../../files/binary.js";
import type { PhilipsPrs1Selector } from "./types.js";

/** Internal shared admission before opening a selected handle;never silently erase malformed selector values by spreading. */
export function prs1Selector<S extends PhilipsPrs1Selector = {}>(input?: S): S {
  if (input === undefined) return {} as S;
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new HealthImportError("input");
  const keys = [
    "fileVersion",
    "headerType",
    "family",
    "familyVersion",
    "extension",
    "sessionId",
  ];
  const result: Record<string, number> = {};
  for (const key of Reflect.ownKeys(input)) {
    if (typeof key !== "string" || !keys.includes(key))
      throw new HealthImportError("input");
    const value = (input as unknown as Record<string, number>)[key];
    importInteger(value, 0, key === "sessionId" ? 0xffffffff : 255);
    if (
      (key === "fileVersion" && value !== 2 && value !== 3) ||
      (key === "headerType" && value !== 0 && value !== 1)
    )
      throw new HealthImportError("input");
    result[key] = value;
  }
  return result as unknown as S;
}

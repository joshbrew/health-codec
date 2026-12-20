import { isAbsolute } from "node:path";
import { bioGraphDevice } from "health-codec/files/biograph";
import { HealthImportError } from "health-codec/files/binary";
import { openOwnedBinaryFile } from "../../transports/files/binary-file.mjs";

/** Inert host-pinned selected BioGraph export. No remote path/source/layout selection or extra file backend. */
export function bioGraphFileDevice(options) {
  const path = options?.path;
  if (
    typeof path !== "string" ||
    !isAbsolute(path) ||
    path.length > 4096 ||
    path.includes("\0")
  )
    throw new HealthImportError("input");
  const { path: _, ...pinned } = options;
  return bioGraphDevice({
    ...pinned,
    open: (input, signal) => {
      if (
        !input ||
        typeof input !== "object" ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(input)) ||
        Reflect.ownKeys(input).length
      )
        throw new HealthImportError("input");
      return openOwnedBinaryFile(path, signal);
    },
  });
}

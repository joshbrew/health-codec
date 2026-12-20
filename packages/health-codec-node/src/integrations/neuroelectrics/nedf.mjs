import { isAbsolute } from "node:path";
import { neuroelectricsNedfDevice } from "health-codec/files/neuroelectrics-nedf";
import { HealthImportError } from "health-codec/files/binary";
import { openOwnedBinaryFile } from "../../transports/files/binary-file.mjs";
/** Inert host-fixed regular-file registration;no remote path,reader configuration or source identity selection. */
export function neuroelectricsNedfFileDevice(options) {
  const path = options?.path;
  if (
    typeof path !== "string" ||
    !isAbsolute(path) ||
    path.length > 4096 ||
    path.includes("\0")
  )
    throw new HealthImportError("input");
  const { path: _, ...pinned } = options;
  return neuroelectricsNedfDevice({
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

import { openOwnedBinaryFile } from "../../transports/files/binary-file.mjs";
import { isAbsolute } from "node:path";
import { nexusEdfDevice } from "health-codec/local/nexus";
import { HealthImportError } from "health-codec/files/edf";
/** Trusted absolute file path;remote setup cannot choose files,source attribution,parser limits or mappings. No file is opened on construction. */
export function nexusFileDevice(mapping, options) {
  const path = options?.path;
  if (
    typeof path !== "string" ||
    !isAbsolute(path) ||
    path.length > 4096 ||
    path.includes("\0")
  )
    throw new HealthImportError("input");
  const { path: _, ...pinned } = options;
  return nexusEdfDevice(mapping, {
    ...pinned,
    open: (_input, signal) => openOwnedBinaryFile(path, signal),
  });
}

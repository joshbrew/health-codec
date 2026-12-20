import { createRequire } from "node:module";
import { nodeBackendStatus, OptionalBackendError } from "./requirements.mjs";

const require = createRequire(import.meta.url);

function installedSpecifier(id) {
  const { installed, requirement } = nodeBackendStatus(id);
  if (!installed) throw new OptionalBackendError(id, "BACKEND_MISSING");
  return requirement.specifier;
}

/** Load a selected backend for a synchronous native or socket factory. */
export function loadNodeBackend(id) {
  const specifier = installedSpecifier(id);
  try {
    return require(specifier);
  } catch {
    throw new OptionalBackendError(id, "BACKEND_LOAD_FAILED");
  }
}

/** Load a selected backend for an asynchronous ESM or native factory. */
export async function importNodeBackend(id) {
  const specifier = installedSpecifier(id);
  try {
    return await import(specifier);
  } catch {
    throw new OptionalBackendError(id, "BACKEND_LOAD_FAILED");
  }
}

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { openWireProcess } from "../../../transports/process/wire-process.mjs";
import {
  nativeObject,
  nativeInteger,
  nativeList,
  nativePath,
} from "../../../transports/process/native-validation.mjs";

export class DsiSdkNativeError extends Error {
  constructor(code) {
    super(`DSI SDK: ${code}`);
    this.name = "DsiSdkNativeError";
    this.code = code;
  }
}
const E = DsiSdkNativeError;
let schema;
const declarations = () =>
  (schema ??= JSON.parse(
    readFileSync(new URL("./abi.json", import.meta.url), "utf8"),
  ));
export function pinDsiRuntimeOptions(input) {
  const o = nativeObject(
    input,
    [
      "pythonExecutable",
      "libraryPath",
      "librarySha256",
      "expectedApiVersion",
      "bridgePath",
      "signal",
      "timeoutMs",
      "closeTimeoutMs",
    ],
    E,
  );
  for (const key of ["pythonExecutable", "libraryPath"])
    o[key] = nativePath(o[key], E);
  if (
    typeof o.librarySha256 !== "string" ||
    !/^[a-f0-9]{64}$/.test(o.librarySha256)
  )
    throw new E("input");
  if (
    typeof o.expectedApiVersion !== "string" ||
    !/^[\x20-\x7e]{1,256}$/.test(o.expectedApiVersion)
  )
    throw new E("input");
  if (o.bridgePath !== undefined) o.bridgePath = nativePath(o.bridgePath, E);
  if (o.signal !== undefined && !(o.signal instanceof AbortSignal))
    throw new E("input");
  o.timeoutMs = nativeInteger(o.timeoutMs ?? 30000, 1, 120000, E);
  o.closeTimeoutMs = nativeInteger(o.closeTimeoutMs ?? 2000, 1, 30000, E);
  return o;
}
export function validateDsiRuntimeReport(input, o) {
  const v = nativeObject(
      input,
      [
        "profile",
        "declarationHeaderVersion",
        "apiVersion",
        "apiVersionBytes",
        "librarySha256",
        "platform",
        "pointerBits",
        "byteOrder",
        "cIntBits",
        "cSizeTBits",
        "cLongBits",
        "probeExports",
        "availableExports",
        "missingExports",
        "deviceOpened",
        "vendorPythonImported",
        "installedBinaryAbiAccepted",
      ],
      E,
    ),
    d = declarations();
  if (
    v.profile !== d.profile ||
    v.declarationHeaderVersion !== d.headerVersion ||
    v.apiVersion !== o.expectedApiVersion ||
    v.librarySha256 !== o.librarySha256 ||
    !["win32", "linux"].includes(v.platform) ||
    v.pointerBits !== 64 ||
    v.byteOrder !== "little" ||
    v.cIntBits !== 32 ||
    v.cSizeTBits !== 64 ||
    ![32, 64].includes(v.cLongBits) ||
    v.deviceOpened !== false ||
    v.vendorPythonImported !== false ||
    v.installedBinaryAbiAccepted !== false
  )
    throw new E("backend-version");
  const raw = v.apiVersionBytes;
  if (
    !ArrayBuffer.isView(raw) ||
    Object.getPrototypeOf(raw) !== Uint8Array.prototype ||
    !(raw.buffer instanceof ArrayBuffer) ||
    raw.buffer.byteLength > 256 ||
    raw.length !== o.expectedApiVersion.length ||
    raw.some((c, i) => c !== o.expectedApiVersion.charCodeAt(i))
  )
    throw new E("format");
  const declared = Object.keys(d.declaredExports),
    available = nativeList(v.availableExports, 2, declared.length, E),
    missing = nativeList(v.missingExports, 0, declared.length, E),
    all = [...available, ...missing],
    probe = nativeList(v.probeExports, 2, 2, E);
  if (
    all.length !== declared.length ||
    new Set(all).size !== all.length ||
    all.some((n) => !declared.includes(n)) ||
    probe.some((n, i) => n !== Object.keys(d.functions)[i]) ||
    probe.some((n) => !available.includes(n))
  )
    throw new E("format");
  return {
    ...v,
    apiVersionBytes: new Uint8Array(raw),
    availableExports: available,
    missingExports: missing,
    probeExports: probe,
  };
}
/** Lazy explicit owned runtime inventory. Importing this module starts no process. */
export async function inspectDsiSdkRuntime(input) {
  const o = pinDsiRuntimeOptions(input);
  if (o.signal?.aborted) throw new E("aborted");
  const pipe = openWireProcess({
    executable: o.pythonExecutable,
    args: [
      "-u",
      "-B",
      o.bridgePath ?? fileURLToPath(new URL("./probe.py", import.meta.url)),
    ],
    signal: o.signal,
    timeoutMs: o.timeoutMs,
    closeTimeoutMs: o.closeTimeoutMs,
    maxBytes: 131072,
    Error: E,
  });
  let value, close, failure;
  try {
    value = validateDsiRuntimeReport(
      await pipe.request("inspect", {
        libraryPath: o.libraryPath,
        librarySha256: o.librarySha256,
        expectedApiVersion: o.expectedApiVersion,
        leaseMs: 30000,
      }),
      o,
    );
  } catch (error) {
    failure = error;
  }
  close = await pipe.close();
  if (failure) {
    failure.close = close;
    throw failure;
  }
  if (close.deviceOpened !== false || close.forced || !close.processExited) {
    const e = new E("backend");
    e.close = close;
    throw e;
  }
  return { ...value, close };
}

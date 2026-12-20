import { fileURLToPath } from "node:url";
import { openWireProcess } from "../../../transports/process/wire-process.mjs";
import { DsiSdkNativeError as E } from "./runtime.mjs";
const leases = new Set();
export function openDsiOwner(o) {
  let key = o.port;
  if (process.platform === "win32") {
    if (key.startsWith("\\\\.\\")) key = key.slice(4);
    key = key.toUpperCase();
  }
  if (leases.has(key)) throw new E("ownership");
  leases.add(key);
  let pipe;
  try {
    pipe = openWireProcess({
      executable: o.pythonExecutable,
      args: [
        "-u",
        "-B",
        o.bridgePath ?? fileURLToPath(new URL("./bridge.py", import.meta.url)),
      ],
      signal: o.signal,
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      maxBytes: 8388608,
      Error: E,
      onExit: () => leases.delete(key),
    });
  } catch (e) {
    leases.delete(key);
    throw e;
  }
  return pipe;
}

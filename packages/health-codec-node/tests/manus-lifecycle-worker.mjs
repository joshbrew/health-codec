import { parentPort } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { createManusProcessHost } from "../src/manus.mjs";
import { closeOwnedNativeSessions } from "../src/native/lifecycle.mjs";
import { sdk } from "./manus-gateway-proof.mjs";
try {
  const host = createManusProcessHost({
    executable: process.execPath,
    args: [fileURLToPath(new URL("./manus-cleanup-peer.mjs", import.meta.url))],
    sdk,
    closeTimeoutMs: 1000,
  });
  await host.open();
  let malformed = false;
  try {
    await host.close();
  } catch {
    malformed = true;
  }
  let retained = 0;
  for (let i = 0; i < 2; i++)
    try {
      await closeOwnedNativeSessions();
    } catch {
      retained++;
    }
  parentPort.postMessage({
    malformed,
    retained,
    processExited: host.api.lastProcessClose?.processExited,
  });
} catch (e) {
  parentPort.postMessage({ error: String(e) });
}

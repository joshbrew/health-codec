import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
export const fixturePsk = Uint8Array.from({ length: 32 }, (_, i) => i + 1);
export async function startEsphomePeer(options = {}) {
  const child = spawn(
    process.env.HEALTH_CODEC_PYTHON ?? "python",
    [
      fileURLToPath(new URL("./esphome-peer.py", import.meta.url)),
      JSON.stringify(options),
    ],
    { windowsHide: true, env: process.env, stdio: ["ignore", "pipe", "pipe"] },
  );
  let errors = "";
  child.stderr.on("data", (b) => (errors += b));
  const exited = new Promise((r) => child.once("exit", r));
  let timer;
  const ready = await new Promise((resolve, reject) => {
    let text = "";
    timer = setTimeout(() => reject(Error("Peer startup timed out")), 10000);
    child.on("error", reject);
    child.stdout.on("data", (data) => {
      text += data;
      const line = text.indexOf("\n");
      if (line >= 0) {
        try {
          resolve(JSON.parse(text.slice(0, line)));
        } catch (e) {
          reject(e);
        }
      }
    });
    child.once("exit", () => reject(Error("Peer exited: " + errors)));
  }).finally(() => clearTimeout(timer));
  return {
    options: {
      host: "127.0.0.1",
      port: ready.port,
      targetUserId: "participant",
      connectionId: "native-fixture",
      encryption:
        options.mode === "plaintext"
          ? { mode: "plaintext", allowInsecureLocal: true }
          : { mode: "noise", psk: fixturePsk },
      startupTimeoutMs: 1000,
      readTimeoutMs: 500,
      closeTimeoutMs: 100,
    },
    async close() {
      if (child.exitCode === null) {
        child.kill();
        await exited;
      }
    },
  };
}

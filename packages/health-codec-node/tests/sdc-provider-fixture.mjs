import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
const python = process.env.HEALTH_CODEC_TEST_SDC_PYTHON;
export async function provider(t, tls) {
  const p = spawn(
    python,
    [
      "-I",
      "-B",
      "-u",
      fileURLToPath(new URL("./fixtures/sdc/provider.py", import.meta.url)),
      ...(tls ? [JSON.stringify(tls)] : []),
    ],
    { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] },
  );
  let diagnostic = "";
  p.stderr.on("data", (c) => {
    if (diagnostic.length < 4096) diagnostic += c;
  });
  const lines = createInterface({ input: p.stdout })[Symbol.asyncIterator]();
  let exit;
  const exited = new Promise((r) => (exit = r));
  p.on("close", exit);
  t.after(async () => {
    p.stdin.end('{"operation":"close"}\n');
    const kill = setTimeout(() => p.kill("SIGKILL"), 2000);
    await exited;
    clearTimeout(kill);
  });
  const next = async () => {
    const line = await lines.next();
    assert.equal(line.done, false, "Synthetic provider exited: " + diagnostic);
    return JSON.parse(line.value);
  };
  const first = await next();
  return {
    url: first.url,
    command: async (value) => {
      p.stdin.write(JSON.stringify(value) + "\n");
      return next();
    },
  };
}

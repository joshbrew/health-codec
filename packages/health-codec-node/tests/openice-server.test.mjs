import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { setTimeout as delay } from "node:timers/promises";
import { startHealthDemoWorker } from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
const python = process.env.HEALTH_CODEC_TEST_DDS_PYTHON;
test(
  "real DDS→isolated process→worker HTTP→browser-compatible client preserves native values/clocks/identity",
  { skip: !python, timeout: 20000 },
  async (t) => {
    const url = new URL("./openice-server-fixture.mjs", import.meta.url);
    url.searchParams.set("python", python);
    const host = await startHealthDemoWorker({
      moduleUrl: url,
      ownerId: "fixture-owner",
      deviceIds: ["monitor"],
      allowedOrigins: [],
      sockets: false,
    });
    const client = await connectHealthServer(host.url, { token: host.token }),
      monitor = await client.start("monitor");
    const folder = await mkdtemp(join(tmpdir(), "health-codec-dds-http-")),
      path = join(folder, "writer.xml");
    const p = spawn(
      python,
      [
        "-I",
        "-B",
        "-u",
        fileURLToPath(
          new URL("./fixtures/openice/publisher.py", import.meta.url),
        ),
        "214",
        path,
        "synthetic-udi",
        "published-xml",
      ],
      { windowsHide: true, stdio: ["pipe", "pipe", "ignore"] },
    );
    const lines = createInterface({ input: p.stdout })[Symbol.asyncIterator]();
    let resolveExit;
    const exited = new Promise((r) => (resolveExit = r));
    p.on("close", resolveExit);
    t.after(async () => {
      await client.close();
      await host.close();
      p.stdin.end('{"operation":"close"}\n');
      const timer = setTimeout(() => p.kill("SIGKILL"), 2000);
      await exited;
      clearTimeout(timer);
      await unlink(path).catch(() => {});
      await rmdir(folder);
    });
    const next = async () => {
      const line = await lines.next();
      assert.equal(line.done, false);
      return JSON.parse(line.value);
    };
    assert.equal((await next()).ready, true);
    const deadline = performance.now() + 8000;
    while (true) {
      p.stdin.write(
        '{"operation":"matches","topics":["Numeric","SampleArray"]}\n',
      );
      const match = await next();
      if (match.matches.Numeric && match.matches.SampleArray) break;
      assert.ok(performance.now() < deadline);
      await delay(50);
    }
    p.stdin.write('{"operation":"write","topics":["Numeric","SampleArray"]}\n');
    assert.equal((await next()).written, true);
    const hr = await monitor.getHeartRate({ waitMs: 1000 });
    assert.equal(hr.status, "ok");
    assert.equal(hr.data.heartRate.samples.length, 1);
    assert.equal(hr.data.heartRate.samples[0].data.value, 72.5);
    assert.equal(
      hr.data.heartRate.samples[0].info.source_timestamp,
      1700000000123456789n,
    );
    const ecg = await monitor.getEcg({ waitMs: 1000 });
    assert.equal(ecg.status, "ok");
    const sample = ecg.data.ecg.samples.find((x) => x.info.valid_data);
    assert.ok(sample.data.values instanceof Float32Array);
    assert.ok(Number.isNaN(sample.data.values[2]));
    assert.ok(Object.is(sample.data.values[0], -0));
    assert.equal(sample.data.values[3], Infinity);
  },
);

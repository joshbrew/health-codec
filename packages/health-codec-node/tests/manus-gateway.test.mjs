import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createManusProcessHost } from "../src/manus.mjs";
import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
import { sdk, runProof } from "./manus-gateway-proof.mjs";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import { manusDevice } from "health-codec/local/manus";
import { createHealthApi } from "health-codec/api";
const executable = process.env.HEALTH_CODEC_MANUS_GATEWAY_EXECUTABLE,
  options = { skip: !executable, timeout: 10000 };
function raw() {
  const child = spawn(executable, ["--gateway"], {
    windowsHide: true,
    stdio: ["pipe", "pipe", "pipe"],
  });
  let bytes = Buffer.alloc(0),
    messages = [],
    waiters = [];
  child.stdin.on("error", () => {});
  child.stderr.resume();
  child.stdout.on("data", (chunk) => {
    bytes = Buffer.concat([bytes, chunk]);
    while (bytes.length >= 4 && bytes.length >= 4 + bytes.readUInt32LE()) {
      const n = bytes.readUInt32LE(),
        value = decodeHealthWire(bytes.subarray(4, n + 4));
      bytes = bytes.subarray(n + 4);
      if (waiters.length) waiters.shift()(value);
      else messages.push(value);
    }
  });
  return {
    child,
    send(value) {
      const body = encodeHealthWire(value),
        h = Buffer.alloc(4);
      h.writeUInt32LE(body.length);
      child.stdin.write(Buffer.concat([h, body]));
    },
    next() {
      if (messages.length) return Promise.resolve(messages.shift());
      return new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => reject(Error("Native gateway reply timeout")),
          3000,
        );
        waiters.push((v) => {
          clearTimeout(timer);
          resolve(v);
        });
      });
    },
  };
}
test("process host creation and close are inert before open", async () => {
  const h = createManusProcessHost({
    executable: executable ?? "C:/missing/manus.exe",
    sdk,
  });
  assert.equal(h.api.processStats().ordinaryPending, 0);
  assert.equal((await h.close()).initialized, false);
  assert.equal(h.api.lastProcessClose, undefined);
});

test(
  "malformed clean-looking native receipt stays in the cleanup registry after process exit",
  { timeout: 5000 },
  async () => {
    const worker = new Worker(
      new URL("./manus-lifecycle-worker.mjs", import.meta.url),
    );
    try {
      const [result] = await once(worker, "message");
      assert.deepEqual(result, {
        malformed: true,
        retained: 2,
        processExited: true,
      });
    } finally {
      await worker.terminate();
    }
  },
);
test("executable path and argv are explicit own-data input", () => {
  assert.throws(() => createManusProcessHost({ executable: "manus", sdk }));
  assert.throws(() =>
    createManusProcessHost({
      executable: executable ?? "C:/x.exe",
      sdk,
      args: ["x\0y"],
    }),
  );
});
test(
  "actual native gateway runs common data and commands beside a pending read",
  options,
  async () => {
    assert.equal((await runProof(executable)).actualNativeGateway, true);
  },
);

test(
  "common stop reaches the actual native gateway while the ordinary coordinator is full",
  options,
  async () => {
    const host = createManusProcessHost({
        executable,
        args: ["--gateway"],
        sdk,
      }),
      definition = manusDevice({ host, expectedSdkVersion: "3.2.1" }),
      api = createHealthApi({ hands: definition }, { maxConcurrent: 1 }),
      hands = await api
        .device("hands")
        .start({ gloves: [{ id: 42, familyType: 9, side: 1 }] });
    try {
      await hands.getActivity();
      assert.equal(
        (
          await hands.command("output", {
            gloveId: 42,
            holdMs: 500,
            powers: [0.1, 0, 0, 0, 0],
          })
        ).data.accepted,
        true,
      );
      const read = hands.getActivity();
      await new Promise((r) => setTimeout(r, 20));
      assert.equal((await hands.command("outputStatus")).status, "busy");
      const stopped = await hands.command("stop", { gloveId: 42 });
      assert.equal(stopped.status, "ok");
      assert.equal(stopped.data.outcome, "sdk-zero-dispatched");
      await api.close();
      assert.equal((await read).status, "closed");
      assert.equal(
        definition.api.lastCloseResult.native.haptics.active.length,
        0,
      );
    } finally {
      await api.close();
      await host.close().catch(() => {});
    }
  },
);
test(
  "actual native gateway preserves reordered intent fences and stop retry identity",
  options,
  async () => {
    const host = createManusProcessHost({
      executable,
      args: ["--gateway"],
      sdk,
    });
    try {
      const opened = await host.open(),
        sessionId = opened.connection.sessionId;
      const context = {
        sessionId,
        signal: new AbortController().signal,
        timeoutMs: 1000,
      };
      assert.equal(
        (await host.haptics.stop(42, { sessionId, intent: 2n })).outcome,
        "idle",
      );
      await assert.rejects(
        host.haptics.output(
          { gloveId: 42, holdMs: 200, powers: [0.1, 0, 0, 0, 0] },
          { ...context, intent: 1n },
        ),
        (e) => e.code === "superseded",
      );
      const cue = await host.haptics.output(
        { gloveId: 42, holdMs: 200, powers: [0.1, 0, 0, 0, 0] },
        { ...context, intent: 3n },
      );
      assert.equal(cue.cueId, 1n);
      await assert.rejects(
        host.haptics.stop(42, { sessionId, intent: 2n }),
        (e) => e.code === "superseded",
      );
      const first = await host.haptics.stop(42, { sessionId, intent: 4n }),
        second = await host.haptics.stop(42, { sessionId, intent: 4n });
      assert.deepEqual(second, first);
    } finally {
      await host.close();
    }
  },
);
test(
  "native finite expiry does not wait for a JavaScript read loop",
  options,
  async () => {
    const host = createManusProcessHost({
      executable,
      args: ["--gateway"],
      sdk,
    });
    try {
      const opened = await host.open(),
        context = {
          sessionId: opened.connection.sessionId,
          signal: new AbortController().signal,
          timeoutMs: 1000,
        };
      await host.haptics.output(
        { gloveId: 42, holdMs: 30, powers: [0.1, 0, 0, 0, 0] },
        { ...context, intent: 1n },
      );
      await new Promise((r) => setTimeout(r, 80));
      const state = await host.haptics.status(context);
      assert.equal(state.active.length, 0);
      assert.equal(state.lastStops[0].reason, "hold-expired");
      assert.equal(state.lastStops[0].physicalConfirmation, "not-reported");
    } finally {
      await host.close();
    }
  },
);
test(
  "native diagnostics are redirected away from the wire channel",
  options,
  async () => {
    const host = createManusProcessHost({
      executable,
      args: ["--gateway-log"],
      sdk,
    });
    await host.open();
    await host.close();
    assert.ok(host.api.lastProcessClose.stderrBytes > 0);
  },
);
test(
  "read-only selected gateway needs no haptics policy",
  options,
  async () => {
    const config = structuredClone(sdk);
    delete config.haptics;
    const host = createManusProcessHost({
      executable,
      args: ["--gateway"],
      sdk: config,
    });
    try {
      const opened = await host.open();
      assert.equal(opened.haptics, undefined);
      assert.equal(host.haptics, undefined);
      assert.equal((await host.read()).stream, "connected");
    } finally {
      await host.close();
    }
  },
);
test(
  "close while sensor wait is blocked returns a native cleanup receipt",
  options,
  async () => {
    const host = createManusProcessHost({
      executable,
      args: ["--gateway"],
      sdk,
    });
    await host.open();
    for (let i = 0; i < 3; i++) await host.read();
    const read = host.read();
    read.catch(() => {});
    await new Promise((r) => setTimeout(r, 10));
    const done = await host.close();
    await read.catch(() => {});
    assert.equal(done.forced, false);
    assert.equal(host.api.lastProcessClose.processExited, true);
    assert.equal(host.api.processStats().receiveBufferBytes, 0);
  },
);
test(
  "pipe EOF cleans up an owned cue and reports source progress",
  options,
  async () => {
    const p = raw();
    try {
      p.send({ id: 1, method: "open", args: { sdk, timeoutMs: 1000 } });
      const opened = await p.next(),
        sessionId = opened.value.connection.sessionId;
      p.send({
        id: 2,
        method: "output",
        args: {
          sessionId,
          intent: 1n,
          timeoutMs: 1000,
          request: { gloveId: 42, holdMs: 500, powers: [0.1, 0, 0, 0, 0] },
        },
      });
      assert.equal((await p.next()).value.accepted, true);
      const exit = once(p.child, "close");
      p.child.stdin.end();
      const last = await p.next();
      await exit;
      assert.equal(last.type, "failed");
      assert.equal(last.cleanup.haptics.active.length, 0);
      assert.equal(last.cleanup.haptics.lastStops[0].reason, "close");
    } finally {
      p.child.kill();
    }
  },
);
test(
  "native parser rejects duplicate keys,cycles,overflow and unsupported nodes before SDK initialization",
  options,
  async () => {
    const cases = [
      '{"version":1,"version":1,"root":null,"nodes":[]}',
      '{"version":1,"root":{"r":0},"nodes":[{"t":"object","p":1,"v":[["x",{"r":0}]]}]}',
      '{"version":1,"root":{"s":"bigint","v":"18446744073709551616"},"nodes":[]}',
      '{"version":1,"root":null,"nodes":[{"t":"date","v":0}]}',
      '{"version":1,"root":{"r":0},"nodes":[{"t":"object","p":1,"v":[["id",1],["id",2]]}]}',
      '{"version":1,"root":"\\ud800","nodes":[]}',
    ];
    for (const text of cases) {
      const p = raw();
      try {
        const b = Buffer.from(text),
          h = Buffer.alloc(4);
        h.writeUInt32LE(b.length);
        p.child.stdin.end(Buffer.concat([h, b]));
        const result = await p.next();
        assert.equal(result.type, "failed");
        assert.equal(result.cleanup.initialized, false);
      } finally {
        p.child.kill();
      }
    }
  },
);
test(
  "native request frame capacity and truncation fail without initializing SDK",
  options,
  async () => {
    for (const input of [
      Buffer.from([0, 0, 32, 0]),
      Buffer.from([1, 0]),
      Buffer.from([4, 0, 0, 0, 123]),
    ]) {
      const p = raw();
      try {
        p.child.stdin.end(input);
        const result = await p.next();
        assert.equal(result.type, "failed");
        assert.equal(result.cleanup.initialized, false);
      } finally {
        p.child.kill();
      }
    }
  },
);
test(
  "wrong native session ends the gateway instead of rerouting by glove ID",
  options,
  async () => {
    const p = raw();
    try {
      p.send({ id: 1, method: "open", args: { sdk, timeoutMs: 1000 } });
      await p.next();
      p.send({
        id: 2,
        method: "status",
        args: { sessionId: 999, timeoutMs: 1000 },
      });
      let r = await p.next();
      if (r.id === 2) assert.equal(r.error.code, "session");
      else assert.equal(r.type, "failed");
      p.child.stdin.end();
    } finally {
      p.child.kill();
    }
  },
);
test(
  "unconfirmed native stop is delivered before terminal cleanup",
  options,
  async () => {
    const host = createManusProcessHost({
        executable,
        args: ["--gateway-zero-failure"],
        sdk,
      }),
      d = manusDevice({ host, expectedSdkVersion: "3.2.1" }),
      api = createHealthApi({ hands: d }),
      hands = await api
        .device("hands")
        .start({ gloves: [{ id: 42, familyType: 9, side: 1 }] });
    try {
      await hands.command("output", {
        gloveId: 42,
        holdMs: 500,
        powers: [0.1, 0, 0, 0, 0],
      });
      const stopped = await hands.command("stop", { gloveId: 42 });
      assert.equal(stopped.status, "ok");
      assert.equal(stopped.data.outcome, "unconfirmed");
      await api.close();
      assert.equal(d.api.lastStopResults[0].outcome, "unconfirmed");
      assert.equal(d.api.lastCloseResult.native.haptics.quarantined, true);
      assert.equal(d.api.lastCloseResult.native.forced, true);
    } finally {
      await api.close();
      await host.close().catch(() => {});
    }
  },
);
test(
  "hung process produces unconfirmed cleanup rather than a manufactured native receipt",
  { timeout: 5000 },
  async () => {
    const host = createManusProcessHost({
      executable: process.execPath,
      args: [
        fileURLToPath(new URL("./manus-process-peer.mjs", import.meta.url)),
      ],
      sdk,
      requestTimeoutMs: 30,
      closeTimeoutMs: 50,
    });
    await assert.rejects(host.open(), (e) => e.code === "deadline");
    assert.equal(host.api.lastProcessClose.terminated, true);
    assert.equal(host.api.lastProcessClose.native, undefined);
    await assert.rejects(host.close());
  },
);
test("missing executable remains a backend-missing failure with no native progress", async () => {
  const host = createManusProcessHost({
    executable: fileURLToPath(
      new URL("./does-not-exist-manus.exe", import.meta.url),
    ),
    sdk,
  });
  await assert.rejects(host.open(), (e) => e.code === "backend-missing");
  assert.equal(host.api.lastProcessClose.native, undefined);
});
test(
  "Integrated gateway maps explicit auto-assignment without a remote host",
  options,
  async () => {
    const config = structuredClone(sdk);
    config.mode = "integrated";
    config.autoUserAssignment = false;
    delete config.host;
    const host = createManusProcessHost({
      executable,
      args: ["--gateway"],
      sdk: config,
    });
    try {
      assert.equal((await host.open()).connection.compatible, true);
    } finally {
      await host.close();
    }
  },
);

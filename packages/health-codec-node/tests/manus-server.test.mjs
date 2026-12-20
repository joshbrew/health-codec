import test from "node:test";
import assert from "node:assert/strict";
import {
  createHealthService,
  startHealthDemoWorker,
} from "health-codec-node/server";
import {
  connectHealthServer,
  healthSocketTransport,
} from "health-codec/api/remote";
import { decodeHealthWire } from "health-codec/rpc/wire";
import { manusServerModule } from "../examples/manus-server-devices.mjs";
import { sdk } from "./manus-gateway-proof.mjs";
const executable = process.env.HEALTH_CODEC_MANUS_GATEWAY_EXECUTABLE,
  options = { skip: !executable, timeout: 15000 };
const config = (commands = [], args = ["--gateway"]) => ({
  host: { executable, sdk, args },
  selection: { gloves: [{ id: 42, familyType: 9, side: 1 }] },
  commands,
});
const grant = {
    subject: "owner",
    targetUserId: "participant",
    deviceIds: ["hands"],
  },
  auth = { token: "owner", transport: "test" };
async function request(s, id, command) {
  const result = await s.request(auth, id, command),
    reply = decodeHealthWire(result.bytes);
  assert.equal(reply.ok, true);
  return { id: result.sessionId, value: reply.value };
}
async function until(fn) {
  for (let i = 0; i < 300; i++) {
    if (fn()) return;
    await new Promise((r) => setTimeout(r, 5));
  }
  assert.fail("State change did not arrive");
}

test(
  "MANUS server configuration is inert,cloned,pinned and command-allowlisted",
  options,
  () => {
    const c = config(["stop"]),
      r = manusServerModule(c);
    c.host.args[0] = "attacker";
    const stored = decodeHealthWire(r.moduleUrl.searchParams.get("config"));
    assert.equal(stored.host.args[0], "--gateway");
    assert.equal(r.resourceKeys.hands, "manus:remote:127.0.0.1");
    assert.throws(() => manusServerModule({ ...config(), commands: ["api"] }));
    assert.throws(() =>
      manusServerModule({ ...config(), source: { targetUserId: "attacker" } }),
    );
    const invalid = config();
    invalid.host.sdk = { ...sdk, host: { ...sdk.host, ipAddress: "hostname" } };
    assert.throws(() => manusServerModule(invalid));
  },
);

for (const sockets of [false, true])
  test(
    `MANUS ${sockets ? "socket" : "HTTP"} stop and close cross saturated client,listener and service lanes`,
    options,
    async () => {
      const selected = manusServerModule(config(["output", "stop"])),
        moduleUrl = new URL("./manus-admission-fixture.mjs", import.meta.url);
      moduleUrl.searchParams.set("source", String(selected.moduleUrl));
      const host = await startHealthDemoWorker({
        ...selected,
        moduleUrl,
        ownerId: "owner",
        deviceIds: ["hands"],
        allowedOrigins: [],
        sockets,
        cleanupTimeoutMs: 7000,
      });
      let client;
      const pending = [];
      try {
        client = sockets
          ? await connectHealthServer(
              healthSocketTransport(
                host.url.replace("http:", "ws:") + "/socket",
                { token: host.token },
              ),
            )
          : await connectHealthServer(host.url, { token: host.token });
        const hands = await client.start("hands");
        assert.deepEqual((await hands.capabilities()).reservedCommands, [
          "stop",
        ]);
        await hands.getActivity();
        assert.equal(
          (
            await hands.command("output", {
              gloveId: 42,
              holdMs: 1000,
              powers: [0.1, 0, 0, 0, 0],
            })
          ).data.accepted,
          true,
        );
        pending.push(hands.getActivity().catch((e) => e));
        for (let i = 0; i < 3; i++)
          pending.push(hands.getProfile({ stall: true }).catch((e) => e));
        let full = false;
        for (let i = 0; i < 200; i++) {
          if ((await host.stats()).pending === 4) {
            full = true;
            break;
          }
          await new Promise((r) => setTimeout(r, 5));
        }
        assert.equal(full, true);
        await assert.rejects(hands.command("outputStatus"), { code: "busy" });
        const stopped = await hands.command("stop", { gloveId: 42 });
        assert.equal(stopped.status, "ok");
        assert.equal(stopped.data.outcome, "sdk-zero-dispatched");
        await client.close();
        assert.deepEqual(await host.close(), { forced: false });
        await Promise.all(pending);
      } finally {
        await client?.close().catch(() => {});
        await host.close();
        await Promise.all(pending);
      }
    },
  );

test(
  "framework-neutral saturated service still authenticates a reserved MANUS stop",
  options,
  async () => {
    const s = createHealthService({
      ...manusServerModule(config(["output", "stop"])),
      maxPending: 1,
      authorize: (a) => ({ ...grant, subject: a.token }),
      cleanupTimeoutMs: 7000,
    });
    let pending;
    try {
      const a = await request(s, undefined, { operation: "list" });
      await request(s, a.id, { operation: "start", deviceId: "hands" });
      await request(s, a.id, {
        operation: "read",
        deviceId: "hands",
        metric: "activity",
      });
      await request(s, a.id, {
        operation: "command",
        deviceId: "hands",
        command: "output",
        request: { gloveId: 42, holdMs: 1000, powers: [0.1, 0, 0, 0, 0] },
      });
      pending = s
        .request(auth, a.id, {
          operation: "read",
          deviceId: "hands",
          metric: "activity",
        })
        .catch((e) => e);
      await until(() => s.stats().pending === 1);
      await assert.rejects(
        s.request({ ...auth, token: "other" }, a.id, {
          operation: "command",
          deviceId: "hands",
          command: "stop",
          request: { gloveId: 42 },
        }),
        { code: "forbidden" },
      );
      await assert.rejects(
        s.request(auth, a.id, {
          operation: "command",
          deviceId: "hands",
          command: "output",
          reserved: true,
        }),
        { code: "busy" },
      );
      const stopped = await request(s, a.id, {
        operation: "command",
        deviceId: "hands",
        command: "stop",
        request: { gloveId: 42 },
      });
      assert.equal(stopped.value.data.outcome, "sdk-zero-dispatched");
    } finally {
      assert.deepEqual(await s.close(), { forced: false });
      await pending;
    }
  },
);

test(
  "actual gateway behind HTTP keeps exact data,host setup and default-denied output",
  options,
  async () => {
    const host = await startHealthDemoWorker({
      ...manusServerModule(config()),
      ownerId: "owner",
      deviceIds: ["hands"],
      allowedOrigins: [],
      sockets: false,
      cleanupTimeoutMs: 7000,
    });
    let client;
    try {
      client = await connectHealthServer(host.url, { token: host.token });
      const d = await client.start("hands", {
        executable: "attacker",
        gloves: [],
      });
      assert.equal(d.api, undefined);
      assert.equal(client.targetUserId, "owner");
      const frame = await d.getActivity();
      assert.equal(frame.status, "ok");
      assert.equal(
        frame.data.activity.gloves[0].sample.publishTime.time,
        18446744073709551615n,
      );
      assert.equal(
        Object.is(frame.data.activity.gloves[0].sample.data.data[0], -0),
        true,
      );
      await assert.rejects(
        d.command("output", {
          gloveId: 42,
          holdMs: 20,
          powers: [0.1, 0, 0, 0, 0],
        }),
        { code: "forbidden" },
      );
      await d.disconnect();
      await client.close();
      assert.deepEqual(await host.close(), { forced: false });
    } finally {
      await client?.close().catch(() => {});
      await host.close();
    }
  },
);

test(
  "framework-neutral MANUS RPC excludes another session and releases only after confirmed cleanup",
  options,
  async () => {
    const s = createHealthService({
      ...manusServerModule(config(["output", "stop"])),
      authorize: () => grant,
      cleanupTimeoutMs: 7000,
    });
    try {
      const a = await request(s, undefined, { operation: "list" }),
        b = await request(s, undefined, { operation: "list" });
      await request(s, a.id, { operation: "start", deviceId: "hands" });
      await assert.rejects(
        s.request(auth, b.id, { operation: "start", deviceId: "hands" }),
        { code: "busy" },
      );
      const cue = await request(s, a.id, {
        operation: "command",
        deviceId: "hands",
        command: "output",
        request: { gloveId: 42, holdMs: 500, powers: [0.1, 0, 0, 0, 0] },
      });
      assert.equal(cue.value.data.accepted, true);
      const stop = await request(s, a.id, {
        operation: "command",
        deviceId: "hands",
        command: "stop",
        request: { gloveId: 42 },
      });
      assert.equal(stop.value.data.outcome, "sdk-zero-dispatched");
      await request(s, a.id, { operation: "disconnect", deviceId: "hands" });
      await request(s, b.id, { operation: "start", deviceId: "hands" });
      assert.equal(s.stats().quarantinedResources, 0);
    } finally {
      assert.deepEqual(await s.close(), { forced: false });
    }
  },
);

test(
  "uncertain native stop survives process exit and worker destruction as resource quarantine",
  options,
  async () => {
    const s = createHealthService({
      ...manusServerModule(
        config(["output", "stop"], ["--gateway-zero-failure"]),
      ),
      authorize: () => grant,
      cleanupTimeoutMs: 7000,
    });
    try {
      const a = await request(s, undefined, { operation: "list" }),
        b = await request(s, undefined, { operation: "list" });
      await request(s, a.id, { operation: "start", deviceId: "hands" });
      await request(s, a.id, {
        operation: "command",
        deviceId: "hands",
        command: "output",
        request: { gloveId: 42, holdMs: 500, powers: [0.1, 0, 0, 0, 0] },
      });
      const result = await request(s, a.id, {
        operation: "command",
        deviceId: "hands",
        command: "stop",
        request: { gloveId: 42 },
      });
      assert.equal(result.value.data.outcome, "unconfirmed");
      await assert.rejects(
        s.request(auth, a.id, { operation: "disconnect", deviceId: "hands" }),
        { code: "source" },
      );
      await until(() => s.stats().quarantinedResources === 1);
      await assert.rejects(
        s.request(auth, b.id, { operation: "start", deviceId: "hands" }),
        { code: "busy" },
      );
    } finally {
      assert.deepEqual(await s.close(), { forced: true });
    }
  },
);

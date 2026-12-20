import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import {
  connectHealthServer,
  healthSocketTransport,
} from "health-codec/api/remote";
for (const sockets of [false, true])
  test(
    `${sockets ? "socket" : "HTTP"} bounded reserved saturation leaves ordinary work and terminal cleanup available`,
    { timeout: 10000 },
    async () => {
      const host = await startHealthDemoWorker({
          moduleUrl: new URL("./rpc-admission-fixture.mjs", import.meta.url),
          ownerId: "owner",
          deviceIds: ["sensor"],
          sockets,
        }),
        pending = [];
      let client;
      try {
        client = sockets
          ? await connectHealthServer(
              healthSocketTransport(
                host.url.replace("http:", "ws:") + "/socket",
                { token: host.token },
              ),
            )
          : await connectHealthServer(host.url, { token: host.token });
        const d = await client.start("sensor");
        for (let i = 0; i < 4; i++)
          pending.push(d.command("stop", { stall: true }).catch((e) => e));
        let full = false;
        for (let i = 0; i < 200; i++) {
          if ((await host.stats()).pending === 4) {
            full = true;
            break;
          }
          await new Promise((r) => setTimeout(r, 5));
        }
        assert.equal(full, true);
        await assert.rejects(d.command("stop"), { code: "busy" });
        await assert.rejects(d.disconnect(), { code: "busy" });
        assert.equal((await d.getProfile()).data.profile.available, true);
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

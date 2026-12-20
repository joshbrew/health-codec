import assert from "node:assert/strict";
import { createHealthService } from "health-codec-node/server";
import { decodeHealthWire } from "health-codec/rpc/wire";
export async function proveDatexResources({ failure = "none" } = {}) {
  const moduleUrl = new URL(
    "./datex-active-server-fixture.mjs",
    import.meta.url,
  );
  if (failure === "stop") moduleUrl.searchParams.set("forced", "1");
  if (failure === "startup") moduleUrl.searchParams.set("startup-failure", "1");
  const service = createHealthService({
    moduleUrl,
    resourceKeys: { monitor: "one-physical-datex-endpoint" },
    authorize: (auth) => ({
      subject: auth.token,
      targetUserId: "owner-" + auth.token,
      deviceIds: ["monitor"],
    }),
  });
  const auth = (id) => ({ token: id, transport: "test" });
  const send = async (owner, id, command) => {
    const r = await service.request(auth(owner), id, command),
      wire = decodeHealthWire(r.bytes);
    assert.equal(wire.ok, true);
    return { id: r.sessionId, value: wire.value };
  };
  try {
    const a = await send("a", undefined, { operation: "list" }),
      b = await send("b", undefined, { operation: "list" });
    const start = { operation: "start", deviceId: "monitor" };
    if (failure === "startup")
      await assert.rejects(send("a", a.id, start), { code: "source" });
    else {
      await send("a", a.id, start);
      await assert.rejects(send("b", b.id, start), { code: "busy" });
      const r = await send("a", a.id, {
        operation: "read",
        deviceId: "monitor",
        metric: "heartRate",
      });
      assert.equal(r.value.raw.source.targetUserId, "owner-a");
      assert.equal(r.value.raw.receivedPacketIndex, 0);
      if (failure === "stop")
        await assert.rejects(
          send("a", a.id, { operation: "disconnect", deviceId: "monitor" }),
          { code: "source" },
        );
      else
        await send("a", a.id, { operation: "disconnect", deviceId: "monitor" });
    }
    if (failure !== "none") {
      await assert.rejects(send("a", a.id, start), (e) =>
        ["session", "closed"].includes(e.code),
      );
      // Failed receipt must not release the physical endpoint to another subject/session.
      await assert.rejects(send("b", b.id, start), { code: "busy" });
      assert.deepEqual(await service.close(), { forced: true });
    } else {
      await send("b", b.id, start);
      const r = await send("b", b.id, {
        operation: "read",
        deviceId: "monitor",
        metric: "heartRate",
      });
      assert.equal(r.value.raw.source.targetUserId, "owner-b");
      assert.equal(r.value.raw.receivedPacketIndex, 0);
      await send("b", b.id, { operation: "disconnect", deviceId: "monitor" });
      assert.deepEqual(await service.close(), { forced: false });
    }
    return {
      crossSubjectPhysicalLease: true,
      confirmedHandoff: failure === "none",
      forcedEndpointRetained: failure !== "none",
      failure,
      sourceIsolation: true,
      physicalHardware: false,
      optionalBackendsInstalled: 0,
    };
  } finally {
    await service.close();
  }
}

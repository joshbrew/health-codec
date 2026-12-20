import test from "node:test";
import assert from "node:assert/strict";
import * as s2 from "../dist/local/viatom/oxy-s2.js";
import * as s3 from "../dist/local/viatom/oxy-s3.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { s2Peer } from "./fixtures/viatom-oxy-s2.mjs";
import { allS3Streams, s3Wave } from "./fixtures/viatom-oxy-s3.mjs";
import { gattFixture, info, reply } from "./fixtures/viatom.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0));
test("S2 exact model65/profile/E8FB selection and native schema metadata survive structural GATT without hidden controls", async () => {
  assert.strictEqual(s2.createViatomS2, all.createViatomS2);
  assert.strictEqual(s2.ViatomError, s3.ViatomError);
  assert.equal("createViatomAutomatic" in all, false);
  assert.equal("viatomAutomaticDevice" in all, false);
  const p = s2Peer(),
    g = gattFixture("oxy2", s2.viatomS2Gatt, { peer: p }),
    c = s2.createViatomS2({
      ...p.options,
      openLink: undefined,
      device: g.options.device,
    });
  await c.ready;
  assert.deepEqual(g.requested, [
    s2.viatomS2Gatt.service,
    s2.viatomS2Gatt.command,
    s2.viatomS2Gatt.response,
  ]);
  assert.deepEqual(
    p.calls.map((x) => x[1]),
    [225],
  );
  const m = c.metadata();
  assert.equal(m.family, "oxy-s2");
  assert.equal(m.info.family, "oxy-s2");
  assert.equal(m.info.headerProfile, "oxy-s2-info38-sdk139");
  assert.equal(m.model, "BBSM S2");
  assert.equal(m.sdkModelId, 65);
  assert.equal(m.lastAcknowledgedMask, null);
  await c.close();
});
test("all four feeds retain full raw/native fields and their own family/source/indexes over the shared engine", async () => {
  const p = s2Peer(),
    c = s2.createViatomS2(p.options);
  await c.ready;
  for (const cmd of [17, 18, 19, 20]) p.emit(cmd);
  const rows = [];
  for (let i = 0; i < 4; i++) rows.push(await c.read());
  assert.deepEqual(
    rows.map((r) => r.data.kind),
    ["parameters", "wave", "ppg", "accelerometer"],
  );
  assert.ok(
    rows.every(
      (r) =>
        r.kind === "oxy-s2" &&
        r.frame.family === "oxy-s2" &&
        r.source.targetUserId === "fixture-owner",
    ),
  );
  assert.equal(rows[0].data.pulseRate, 65535);
  assert.equal(rows[0].data.sleep.startTimestampRaw, 2147483648);
  assert.deepEqual([...rows[1].data.values], [156, 10, 156, 20, 246]);
  assert.equal(rows[2].data.infrared[0], 4294967295);
  assert.equal(rows[3].data.x[0], -32768);
  p.emit(19);
  assert.equal((await c.read()).startIndex, 2);
  assert.equal(c.stats().retainedBytes, 0);
  await c.close();
});
test("explicit four-feed masks are snapshotted and pushes can interleave with pending controls", async () => {
  const p = s2Peer({
      respond: ({ command }) => {
        if (command === 16) p.emit(19);
      },
    }),
    c = s2.createViatomS2({ ...p.options, streams: allS3Streams() });
  await c.ready;
  assert.deepEqual(
    p.calls.map((x) => x[1]),
    [225, 16],
  );
  assert.equal(p.calls.at(-1)[7], 15);
  assert.equal((await c.read()).data.kind, "ppg");
  const mask = {
      parameters: false,
      wave: false,
      ppg: false,
      accelerometer: false,
    },
    wait = c.setStreaming(mask);
  mask.ppg = true;
  const ack = await wait;
  assert.equal(ack.mask, 0);
  assert.equal(ack.frame.family, "oxy-s2");
  assert.equal(ack.streams.ppg, false);
  assert.equal(c.metadata().lastAcknowledgedMask, 0);
  const close = await c.close();
  assert.equal(close.nativeAcquisitionStopped, false);
  assert.equal(close.discardedFrames, 1);
});
test("S2 and S3 use the same exclusive link lease and cannot steal one another's session", async () => {
  const p = s2Peer(),
    c = s2.createViatomS2(p.options);
  await c.ready;
  const other = s3.createViatomS3({
    ...p.options,
    profile: "oxy-s3-sdk139-plaintext",
    model: "BBSM S3",
  });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  assert.equal(p.state.closeCalls, 0);
  p.emit(20);
  assert.equal((await c.read()).data.kind, "accelerometer");
  await c.close();
  assert.equal(p.state.closeCalls, 1);
});
test("stable identity pins reject changes before feed enable while volatile native calendar/packet/reserved fields may refresh", async () => {
  const p = s2Peer({
      respond: ({ command }) => {
        if (command === 225) {
          const b = info("oxy2");
          b[24] ^= 1;
          b[31] ^= 1;
          b[33] = 99;
          return b;
        }
      },
    }),
    c = s2.createViatomS2(p.options);
  await c.ready;
  const i = await c.getInfo();
  assert.equal(i.data.raw[33], 99);
  assert.equal(i.frame.family, "oxy-s2");
  await c.close();
  const q = s2Peer({
      respond: ({ command }) => {
        if (command === 225) {
          const b = info("oxy2");
          b[38] ^= 1;
          return b;
        }
      },
    }),
    d = s2.createViatomS2({ ...q.options, streams: allS3Streams() });
  await assert.rejects(d.ready, (e) => e.code === "ownership");
  assert.deepEqual(
    q.calls.map((x) => x[1]),
    [225],
  );
  await d.close();
});
test("S2 getters retain exact paired optical/XYZ/sleep/native hints and no background polling", async () => {
  const p = s2Peer(),
    d = createHealthApi({
      s2: s2.viatomS2Device(
        {
          ppg: "raw-optical",
          accelerometer: true,
          sleep: true,
          heartRate: true,
          profile: true,
        },
        p.options,
      ),
    }).device("s2");
  assert.equal(p.calls.length, 0);
  await d.start({});
  p.emit(19);
  assert.equal((await d.getPpg()).data.ppg.redSdkSigned[0], -2147483648);
  p.emit(20);
  assert.deepEqual(
    [...(await d.getAccelerometer()).data.accelerometer.z],
    [-1, -2],
  );
  p.emit(17);
  assert.equal((await d.getSleep()).data.sleep.wakeCountRaw, 255);
  p.emit(17);
  assert.equal((await d.getHeartRate()).data.heartRate.values[0], 65535);
  assert.equal((await d.getProfile()).data.profile.sdkModelId, 65);
  assert.equal(d.api.connection().metadata().family, "oxy-s2");
  assert.deepEqual(
    p.calls.map((x) => x[1]),
    [225],
  );
  await d.disconnect();
});
test("S2 frame/allocation budgets,partial packets and faults clear retained references instead of evicting silently", async () => {
  const p = s2Peer(),
    c = s2.createViatomS2({ ...p.options, maxBufferedFrames: 1 });
  await c.ready;
  p.emit(18);
  p.emit(18);
  await tick();
  assert.equal(c.closed, true);
  assert.equal(c.stats().retainedBytes, 0);
  await c.close();
  const q = s2Peer(),
    d = s2.createViatomS2(q.options);
  await d.ready;
  const b = reply("oxy2", 18, 77, s3Wave());
  q.state.notifications(b.slice(0, 9));
  const r = await d.close();
  assert.equal(r.partialBytes, 9);
  assert.equal(r.forced, false);
});
test("S2 wrong response counters fail explicitly;preserve mode keeps raw counter without a continuity promise", async () => {
  for (const responseCounter of ["echo-request", "preserve"]) {
    const p = s2Peer({
        respond: ({ command }) => {
          if (command === 16) {
            queueMicrotask(() =>
              p.state.notifications(reply("oxy2", 16, 99, Uint8Array.of(7))),
            );
            return { noReply: true };
          }
        },
      }),
      c = s2.createViatomS2({ ...p.options, responseCounter });
    await c.ready;
    if (responseCounter === "preserve")
      assert.equal((await c.setStreaming(allS3Streams())).frame.sequence, 99);
    else
      await assert.rejects(
        c.setStreaming(allS3Streams()),
        (e) => e.code === "ownership",
      );
    await c.close();
  }
});
test("invalid model/profile/identity/provider/bounds fail before opening a selected S2 link", () => {
  const p = s2Peer();
  for (const extra of [
    { model: "BBSM S3" },
    { model: "Si PO6" },
    { profile: "oxy-s3-sdk139-plaintext" },
    { expectedInfoPayload: new Uint8Array(38) },
    { responseCounter: "guess" },
    { maxBufferedBytes: 0 },
    { maxPayloadBytes: 37 },
    { streams: { ppg: true } },
  ])
    assert.throws(() => s2.createViatomS2({ ...p.options, ...extra }));
  assert.equal(p.calls.length, 0);
});

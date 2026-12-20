import test from "node:test";
import assert from "node:assert/strict";
import {
  createViatom,
  viatomDevice,
  openViatomHidLink,
  encodeViatomHidReport,
  decodeViatomHidReport,
  encodeViatomOxy2Auth,
  ViatomError,
} from "../dist/local/viatom.js";
import { openHidPort } from "../dist/local/ports.js";
import { createHealthApi } from "../dist/api/index.js";
import { hidFixture } from "./fixtures/viatom-hid.mjs";
import { nativeName } from "./fixtures/viatom-files.mjs";
import { recording } from "./fixtures/viatom.mjs";
const code = (c) => (e) => e instanceof ViatomError && e.code === c,
  tick = () => new Promise((r) => setTimeout(r, 2));
test("all63 native HID payload widths preserve zero/marker/sync bytes and exact padding", () => {
  for (let n = 1; n <= 63; n++) {
    const bytes = Uint8Array.from(
        { length: n },
        (_, i) => [0, 165, 156, 246, 255][i % 5],
      ),
      raw = encodeViatomHidReport(bytes);
    assert.equal(raw.length, 64);
    assert.equal(raw[0], n);
    assert.ok(raw.slice(1 + n).every((x) => x === 0));
    const d = decodeViatomHidReport(raw);
    assert.deepEqual(d.bytes, bytes);
    raw.fill(7);
    assert.equal(d.raw[0], n);
  }
});
test("malformed sizes,report ids,length prefixes and padding fail instead of clamping", () => {
  for (const n of [0, 63, 65])
    assert.throws(
      () => decodeViatomHidReport(new Uint8Array(n)),
      code("format"),
    );
  for (const n of [0, 64, 255]) {
    const b = new Uint8Array(64);
    b[0] = n;
    assert.throws(() => decodeViatomHidReport(b), code("format"));
  }
  const b = encodeViatomHidReport(Uint8Array.of(0));
  b[63] = 1;
  assert.throws(() => decodeViatomHidReport(b), code("format"));
  assert.throws(
    () => decodeViatomHidReport(encodeViatomHidReport(Uint8Array.of(1)), 1),
    code("unsupported"),
  );
  assert.throws(
    () => encodeViatomHidReport(new Uint8Array()),
    code("capacity"),
  );
  assert.throws(
    () => encodeViatomHidReport(new Uint8Array(64)),
    code("capacity"),
  );
});
test("VID/PID,host-selected id,descriptors and mutually exclusive routes reject before native open", () => {
  for (const patch of [
    { family: "oxy" },
    { expectedDeviceId: "other" },
    { device: {} },
    { openLink: () => {} },
  ]) {
    const f = hidFixture();
    assert.throws(() => createViatom({ ...f.options, ...patch }));
    assert.equal(f.hidState.opens, 0);
  }
  for (const patch of [
    { vendorId: 1 },
    { productId: 1 },
    { collections: [] },
    {
      collections: [
        {
          inputReports: [
            { reportId: 1, items: [{ reportSize: 8, reportCount: 64 }] },
          ],
        },
      ],
    },
    {
      collections: [
        {
          inputReports: [
            { reportId: 0, items: [{ reportSize: 8, reportCount: 63 }] },
          ],
          outputReports: [],
        },
      ],
    },
  ]) {
    const f = hidFixture();
    Object.assign(f.device, patch);
    assert.throws(() => createViatom(f.options));
    assert.equal(f.hidState.opens, 0);
  }
});
test("HID readonly INFO/live/common getters retain native bytes and63-byte write capacity", async () => {
  const f = hidFixture(),
    d = createHealthApi({
      d: viatomDevice({ heartRate: true, ppg: true, profile: true }, f.options),
    }).device("d");
  assert.equal(f.hidState.opens, 0);
  await d.start({});
  try {
    const p = await d.getProfile();
    assert.equal(p.data.profile.hid.reportBytes, 64);
    assert.equal(p.data.profile.source, undefined);
    const r = await d.getHeartRate();
    assert.equal(r.raw.source.transport, "web-hid");
    assert.equal(r.data.heartRate.values[0], 65);
    assert.equal((await d.getPpg()).data.ppg[0].values[1], 156);
    assert.ok(d.api.connection().stats().hid.receivedReports > 0);
    assert.ok(
      f.hidState.sent.every((r) => r.reportId === 0 && r.raw.length === 64),
    );
  } finally {
    await d.disconnect();
  }
  assert.equal(f.device.opened, false);
  assert.equal(f.hidState.closes, 1);
});
test("USB native setup uses desktop u32 time and HID identity without a BLE MTU assertion", async () => {
  const f = hidFixture({ native: true }),
    c = createViatom(f.options);
  await c.ready;
  const p = c.metadata().preparation;
  assert.equal(p.profile, "o2rings-hid-no-reply");
  assert.equal(p.transport.kind, "hid");
  assert.equal("attMtu" in p.transport, false);
  const auth = f.fileState.commands.find((x) => x.command === 255);
  assert.deepEqual(
    auth.payload,
    encodeViatomOxy2Auth(1700000000, "0000", "desktop-u32le"),
  );
  assert.notDeepEqual(auth.payload, encodeViatomOxy2Auth(1700000000));
  assert.equal(f.hidState.sent.find((r) => r.raw[2] === 255).raw[0], 24); // one USB report,not two BLE chunks
  assert.equal((await c.listFiles()).files[0].name, nativeName);
  assert.deepEqual((await c.readFile(nativeName)).bytes, recording("oxy2"));
  const end = await c.close();
  assert.equal(end.fileReadClosed, true);
  assert.equal(end.autoRtSwitch, "zero-acknowledged");
});
test("transport-specific setup modes cannot mix a HID selection and a BLE MTU profile", () => {
  const f = hidFixture({ native: true });
  assert.throws(
    () =>
      createViatom({
        ...f.options,
        fileAccess: {
          ...f.options.fileAccess,
          mode: "t8520-no-reply",
          transport: {
            deviceId: "selected",
            attMtu: 517,
            notificationMode: "notification",
          },
        },
      }),
    code("input"),
  );
  assert.throws(
    () =>
      createViatom({
        ...f.options,
        fileAccess: { ...f.options.fileAccess, expectedBranch: "2D010002" },
      }),
    code("input"),
  );
  assert.equal(f.hidState.opens, 0);
});
test("report traces preserve full native containers and observer mutation cannot alter decoding", async () => {
  const f = hidFixture(),
    logs = [],
    c = createViatom({
      ...f.options,
      hid: {
        ...f.options.hid,
        onReport: async (r) => {
          logs.push({
            direction: r.direction,
            raw: r.raw.slice(),
            bytes: r.bytes.slice(),
            hostTimeMs: r.hostTimeMs,
          });
          r.raw.fill(0);
          r.bytes.fill(0);
          if (r.direction === "received")
            await new Promise((resolve) => setTimeout(resolve, 5));
        },
      },
    });
  await c.ready;
  const r = await c.read();
  assert.equal(r.readings[0].spo2, 97);
  assert.equal(
    r.frames.at(-1).receivedTimeMs,
    logs.filter((r) => r.direction === "received").at(-1).hostTimeMs,
  );
  await c.close();
  assert.ok(logs.some((r) => r.direction === "written"));
  assert.ok(logs.some((r) => r.direction === "received"));
  assert.ok(
    logs.every((r) => r.raw.length === 64 && r.raw[0] === r.bytes.length),
  );
});
test("passive HID event subscription has no idle read timeout or polling writes", async () => {
  const f = hidFixture(),
    link = openViatomHidLink(f.options.hid, "selected", { timeoutMs: 20 });
  await link.ready;
  let count = 0;
  await link.subscribe(() => count++);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(link.closed, false);
  assert.equal(count, 0);
  assert.equal(f.hidState.sent.length, 0);
  f.device.emit(encodeViatomHidReport(Uint8Array.of(1)));
  await tick();
  assert.equal(count, 1);
  await link.close();
});
test("shared HID ownership prevents stealing and releases only after native acknowledgement", async () => {
  const f = hidFixture(),
    c = createViatom(f.options);
  await c.ready;
  assert.throws(
    () => openHidPort(f.device),
    (e) => e.code === "ownership",
  );
  const second = createViatom(f.options);
  await assert.rejects(second.ready, code("ownership"));
  await second.close();
  assert.equal(f.device.opened, true);
  await c.close();
  const p = openHidPort(f.device);
  await p.ready;
  await p.close();
});
test("disconnect events filter the exact granted object and close only the selected session", async () => {
  const f = hidFixture(),
    c = createViatom(f.options);
  await c.ready;
  const other = new Event("disconnect");
  Object.assign(other, { device: {} });
  f.events.dispatchEvent(other);
  assert.equal(c.closed, false);
  const event = new Event("disconnect");
  Object.assign(event, { device: f.device });
  f.events.dispatchEvent(event);
  await tick();
  assert.equal(c.closed, true);
  assert.equal(f.device.opened, false);
  await c.close();
});
test("invalid input reports fail visibly and never get passed to the frame parser", async () => {
  for (const [bytes, id] of [
    [new Uint8Array(64), 0],
    [encodeViatomHidReport(Uint8Array.of(1)), 7],
  ]) {
    const f = hidFixture(),
      c = createViatom(f.options);
    await c.ready;
    f.device.emit(bytes, id);
    await tick();
    assert.equal(c.closed, true);
    await c.close();
    assert.equal(f.device.opened, false);
  }
});
test("bounded trace backpressure closes on native queue overflow without silently dropping reports", async () => {
  const f = hidFixture();
  let hold = false,
    release;
  const wait = new Promise((r) => (release = r));
  const c = createViatom({
    ...f.options,
    hid: {
      ...f.options.hid,
      maxQueuedReports: 1,
      onReport: async (r) => {
        if (hold && r.direction === "received") await wait;
      },
    },
  });
  await c.ready;
  hold = true;
  const pending = c.read();
  await tick();
  for (let i = 0; i < 3; i++)
    f.device.emit(encodeViatomHidReport(Uint8Array.of(1)));
  await assert.rejects(pending, code("capacity"));
  release();
  const close = await c.close();
  assert.equal(close.forced, false);
  assert.equal(f.device.opened, false);
});
test("observer failures are normalized and close native ownership without exposing diagnostic text", async () => {
  const f = hidFixture(),
    c = createViatom({
      ...f.options,
      hid: {
        ...f.options.hid,
        onReport: () => {
          throw Error("private HID trace");
        },
      },
    });
  await assert.rejects(
    c.ready,
    (e) => e.code === "transport" && e.message === "Viatom transport",
  );
  await c.close();
  assert.equal(f.device.opened, false);
});
test("raw link output validates bounds,serializes writes and snapshots before native await", async () => {
  const f = hidFixture(),
    link = openViatomHidLink(f.options.hid, "selected");
  await link.ready;
  let release;
  f.device.sendReport = async (id, raw) => {
    await new Promise((r) => (release = r));
    f.hidState.sent.push({ reportId: id, raw: raw.slice() });
  };
  const input = Uint8Array.of(1, 2),
    written = link.write(input);
  input.fill(0);
  await tick();
  await assert.rejects(link.write(Uint8Array.of(3)), code("busy"));
  release();
  await written;
  assert.deepEqual([...f.hidState.sent[0].raw.slice(1, 3)], [1, 2]);
  await assert.rejects(link.write(new Uint8Array(64)), code("capacity"));
  await link.close();
});
test("a late HID open is closed and quarantined until pending native work settles", async () => {
  const f = hidFixture();
  let release;
  const original = f.device.open.bind(f.device);
  f.device.open = async () => {
    await new Promise((r) => (release = r));
    await original();
  };
  const a = new AbortController(),
    c = createViatom({ ...f.options, signal: a.signal, closeTimeoutMs: 5 });
  await tick();
  a.abort();
  await assert.rejects(c.ready, code("aborted"));
  assert.equal((await c.close()).forced, true);
  assert.throws(
    () => openHidPort(f.device),
    (e) => e.code === "ownership",
  );
  release();
  await tick();
  await tick();
  assert.equal(f.device.opened, false);
});
test("512-byte native file chunks span HID reports without truncation,extra bytes or a second whole-file history", async () => {
  const bytes = Uint8Array.from({ length: 1537 }, (_, i) => i % 256),
    f = hidFixture({ native: true, bytes, chunkBytes: 512 }),
    c = createViatom(f.options);
  await c.ready;
  const r = await c.readFile(nativeName);
  assert.equal(r.chunks, 4);
  assert.deepEqual(r.bytes, bytes);
  assert.ok(c.stats().hid.receivedReports > 27);
  assert.ok(f.hidState.sent.every((r) => r.raw[0] <= 63));
  await c.close();
});
test("descriptor-less host HID providers use the same explicit identity/report contract", async () => {
  const f = hidFixture();
  f.device.collections = undefined;
  const c = createViatom(f.options);
  await c.ready;
  assert.equal((await c.read()).readings[0].pulseRate, 65);
  await c.close();
});
test("USB native preparation rejects unreviewed firmware before transmitting AUTH", async () => {
  const f = hidFixture({ native: true, firmware: [1, 0, 6, 0] }),
    c = createViatom(f.options);
  await assert.rejects(c.ready, code("ownership"));
  assert.deepEqual(
    f.fileState.commands.map((c) => c.command),
    [225],
  );
  await c.close();
  assert.equal(f.device.opened, false);
});

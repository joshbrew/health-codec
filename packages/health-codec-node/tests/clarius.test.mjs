import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  openClariusCast,
  inspectClariusCast,
  clariusCastNativeDevice,
} from "../src/clarius.mjs";
import { createHealthApi } from "health-codec/api";
const dll =
  process.env.HEALTH_CODEC_CLARIUS_FIXTURE_LIBRARY ??
  fileURLToPath(
    new URL(
      "../../../.temp/clarius-reference/clarius-fixture.dll",
      import.meta.url,
    ),
  );
const python = execFileSync(
  process.env.HEALTH_CODEC_PYTHON ?? "python",
  ["-c", "import sys;print(sys.executable)"],
  { encoding: "utf8", windowsHide: true },
).trim();
const base = {
  pythonExecutable: python,
  libraryPath: dll,
  librarySha256: existsSync(dll)
    ? createHash("sha256").update(readFileSync(dll)).digest("hex")
    : "0".repeat(64),
};
const options = (port = 19001, extra = {}) => ({
  ...base,
  source: {
    targetUserId: "synthetic-owner",
    connectionId: "test",
    deviceId: "fixture",
    transport: "native",
  },
  address: "127.0.0.1",
  port,
  certificate: "synthetic-fixture-only",
  storeDir: fileURLToPath(
    new URL("../../../.temp/clarius-reference", import.meta.url),
  ),
  maxBufferedReadings: 16,
  ...extra,
});
const native = existsSync(dll)
  ? test
  : (name, fn) =>
      test(
        name,
        {
          skip: "Compile the original native fixture against separately supplied Cast13.1 headers first.",
        },
        fn,
      );
async function gone(c) {
  const deadline = Date.now() + 3000;
  while (!c.stats().processExited && Date.now() < deadline)
    await new Promise((r) => setTimeout(r, 5));
  assert.equal(c.stats().processExited, true);
  assert.equal(c.stats().receiveBufferBytes, 0);
}
native(
  "stdlib host inspects compiled native layout without SDK init/connect",
  async () => {
    const r = await inspectClariusCast(base);
    assert.equal(r.defaultInitZero, true);
    assert.equal(
      r.runtime.structures.CusInitParams.offsets.newImageReadyFn,
      48,
    );
    assert.equal(r.runtime.structures.CusRawImageInfo.offsets.samplingRate, 32);
    assert.equal(r.runtime.vendorPythonImported, false);
    assert.equal(r.closeResult.forced, false);
    assert.equal(r.closeResult.processExited, true);
    assert.equal(r.closeResult.destroyStatus, null);
  },
);
native(
  "all nine native callback kinds cross a real C worker thread and retain borrowed-memory snapshots",
  async () => {
    const c = await openClariusCast(options());
    try {
      const events = [];
      for (let i = 0; i < 9; i++) events.push(await c.read());
      assert.deepEqual(
        events.map((e) => e.kind),
        [
          "processed",
          "raw",
          "spectral",
          "imu",
          "ready",
          "freeze",
          "button",
          "progress",
          "error",
        ],
      );
      assert.deepEqual([...events[0].data], [1, 2, 3, 4, 5, 6, 7, 8]);
      assert.equal(events[0].info.tm, (1n << 63n) - 1n);
      assert.equal(events[0].info.originX, -4);
      assert.equal(events[0].info.tgc[9].gain, 39);
      assert.equal(events[0].positions[0].tm, -(1n << 63n));
      assert.equal(events[0].positions[0].qw, 2);
      assert.deepEqual([...events[1].data], [0, 128, 255, 127]);
      assert.equal(events[1].info.samplingRate, 60);
      assert.equal(events[1].info.vsound, 1540);
      assert.deepEqual([...events[2].data], [9, 8]);
      assert.equal("tm" in events[2].info, false);
      assert.equal(events[3].position.tm, 9007199254740993n);
      assert.equal(events[4].timestamp, 9007199254740993n);
      assert.equal(events[8].message, "synthetic diagnostic");
      assert.deepEqual(
        { ...(await c.probeInfo()) },
        {
          version: 3,
          elements: 192,
          pitch: 123,
          radius: 20,
          frequency: 5000000,
        },
      );
      const s = await c.status();
      assert.equal(s.delivered, 9);
      assert.equal(s.retainedReadings, 0);
      assert.equal(s.reservedReadings, 0);
      assert.ok(s.highReadings <= 16);
      assert.equal(await c.read(), null);
      assert.equal(c.stats().pending, false);
    } finally {
      const a = c.close(),
        b = c.close();
      assert.equal(a, b);
      const r = await a;
      assert.equal(r.destroyStatus, 0);
      assert.equal(r.disconnectCallbackStatus, 0);
      assert.equal(r.forced, false);
      assert.equal(r.processExited, true);
      await gone(c);
    }
  },
);
native(
  "native pinning rejects a wrong binary checksum before loading",
  async () => {
    await assert.rejects(
      inspectClariusCast({ ...base, librarySha256: "0".repeat(64) }),
      (e) => e.code === "ownership" && e.closeResult.processExited === true,
    );
  },
);
native(
  "connect request error,revision mismatch and missing completion do not report ready",
  async () => {
    for (const [port, code] of [
      [19002, "device"],
      [19003, "backend-version"],
      [19004, "deadline"],
    ])
      await assert.rejects(
        openClariusCast(options(port, { connectionTimeoutMs: 25 })),
        (e) => e.code === code && e.closeResult.processExited === true,
      );
  },
);
native(
  "partial SDK initialization failure still destroys owned native resources",
  async () => {
    await assert.rejects(
      openClariusCast(options(19001, { width: 7 })),
      (e) =>
        e.code === "device" &&
        e.nativeStatus === -1 &&
        e.closeResult.destroyStatus === 0 &&
        e.closeResult.processExited === true,
    );
  },
);
native(
  "callback queue count and byte overflow fail acquisition and clear the child",
  async () => {
    for (const extra of [
      { maxBufferedReadings: 1 },
      { maxBufferedBytes: 1024 },
    ]) {
      const c = await openClariusCast(options(19005, extra));
      try {
        await new Promise((r) => setTimeout(r, 30));
        await assert.rejects(c.read(), (e) => e.code === "capacity");
      } finally {
        await c.close();
        await gone(c);
      }
    }
  },
);
native(
  "oversized layout,null payload,invalid positions and packed bits fail before unsafe pointer reads",
  async () => {
    for (const [port, code] of [
      [19008, "capacity"],
      [19009, "format"],
      [19010, "format"],
      [19013, "unsupported"],
    ]) {
      const c = await openClariusCast(options(port));
      try {
        await assert.rejects(c.read(), (e) => e.code === code);
      } finally {
        await c.close();
        await gone(c);
      }
    }
  },
);
native(
  "busy native operations reject without closing the active demand",
  async () => {
    const c = await openClariusCast(options(19014, { readWaitMs: 100 }));
    try {
      const first = c.read();
      await assert.rejects(c.status(), (e) => e.code === "busy");
      assert.equal(await first, null);
      assert.equal(c.closed, false);
    } finally {
      await c.close();
    }
  },
);
native(
  "failed native disconnect callback is an unconfirmed cleanup receipt",
  async () => {
    const c = await openClariusCast(options(19007));
    const r = await c.close();
    assert.equal(r.forced, true);
    assert.equal(r.disconnectCallbackStatus, -1);
    assert.equal(r.destroyStatus, 0);
    assert.equal(r.processExited, true);
  },
);
native(
  "stalled native destroy is terminated on the host close budget",
  async () => {
    const c = await openClariusCast(
      options(19006, { closeTimeoutMs: 150, disconnectTimeoutMs: 50 }),
    );
    const r = await c.close();
    assert.equal(r.forced, true);
    await gone(c);
  },
);
native(
  "aborted pending native read cannot retain a child or deliver late data",
  async () => {
    const life = new AbortController(),
      c = await openClariusCast(
        options(19014, {
          signal: life.signal,
          readWaitMs: 1000,
          closeTimeoutMs: 150,
          disconnectTimeoutMs: 50,
        }),
      );
    const pending = c.read();
    life.abort();
    await assert.rejects(pending, (e) => e.code === "aborted");
    const r = await c.close();
    assert.equal(r.forced, true);
    await gone(c);
  },
);
native(
  "native idle lease stops acquisition without a hidden keepalive",
  async () => {
    const c = await openClariusCast(options(19014, { leaseMs: 1000 }));
    await new Promise((r) => setTimeout(r, 1150));
    await assert.rejects(c.read(), (e) =>
      ["backend", "closed"].includes(e.code),
    );
    await c.close();
    await gone(c);
  },
);
native(
  "failed explicit probe-info query returns native status and closes the owned session",
  async () => {
    const c = await openClariusCast(options(19015));
    try {
      await assert.rejects(
        c.probeInfo(),
        (e) =>
          e.code === "device" &&
          e.nativeStatus === -1 &&
          e.closeResult.processExited === true,
      );
    } finally {
      await c.close();
      await gone(c);
    }
  },
);
native(
  "host-pinned common definition consumes generic getters and preserves all native tools",
  async () => {
    const definition = clariusCastNativeDevice(options()),
      device = createHealthApi({ probe: definition }).device("probe");
    assert.equal(device.state(), "setup-required");
    await device.start({});
    try {
      const image = await device.getImaging();
      assert.equal(image.status, "ok");
      assert.equal(image.data.imaging.info.originX, -4);
      assert.equal(image.raw.positions[0].qw, 2);
      assert.equal(
        (await device.api.connection().probeInfo()).frequency,
        5000000,
      );
      assert.equal(definition.getSleep, undefined);
    } finally {
      await device.disconnect();
      assert.equal(definition.api.lastCloseResult.forced, false);
    }
    const bad = createHealthApi({
      probe: clariusCastNativeDevice(options()),
    }).device("probe");
    await assert.rejects(bad.start({ address: "other" }));
    await bad.disconnect();
  },
);
test("inert host construction validates paths,limits,output budget and ownership without opening an SDK", () => {
  for (const extra of [
    { libraryPath: "relative.dll" },
    { width: 8192, height: 8192 },
    { connectionTimeoutMs: 30000 },
    {
      source: {
        targetUserId: "test",
        connectionId: "x",
        deviceId: "x",
        transport: "bluetooth",
      },
    },
    { maxPositions: 1025 },
  ])
    assert.throws(() => clariusCastNativeDevice(options(19001, extra)));
  const life = new AbortController();
  assert.throws(
    () => clariusCastNativeDevice(options(19001, { signal: life.signal })),
    { code: "input" },
  );
});

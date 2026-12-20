import test from "node:test";
import assert from "node:assert/strict";
import * as v from "../dist/local/viatom/bbsm-bs1.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { bs1Peer, bs1Frame, bs1Realtime } from "./fixtures/viatom-bs1.mjs";
import {
  bs1RecordPeer,
  bs1StoredBytes,
} from "./fixtures/viatom-bs1-records.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0)),
  invalid = [
    "authentication",
    "createCipher",
    "key",
    "sessionKey",
    "encryptionKey",
    "token",
    "authToken",
    "cipher",
    "encryptedReplyCommands",
    "expectedInfoPayload",
    "pollIntervalMs",
    "unknownOption",
  ];

test("BS1 access contract is canonical/deeply frozen, concrete and visible on native/common and stored acquisition metadata", async () => {
  assert.strictEqual(v.viatomBs1Access, all.viatomBs1Access);
  assert.ok(Object.isFrozen(v.viatomBs1Access));
  assert.ok(Object.isFrozen(v.viatomBs1Access.encryptedSession));
  assert.ok(Object.isFrozen(v.viatomBs1Access.encryptedSession.requirements));
  assert.equal(v.viatomBs1Access.nativeHandshake, false);
  assert.equal(v.viatomBs1Access.automaticEncryptionDetection, false);
  assert.equal(v.viatomBs1Access.encryptedSession.implemented, false);
  assert.equal(
    v.viatomBs1Access.encryptedSession.status,
    "requires-session-contract",
  );
  assert.equal(v.viatomBs1Access.encryptedSession.requirements.length, 6);
  const p = bs1Peer(),
    d = createHealthApi({
      bs1: v.viatomBs1Device({ profile: true }, p.options),
    }).device("bs1");
  try {
    await d.start({});
    assert.deepEqual(
      Object.keys(d.api.connection()).sort(),
      [
        "ready",
        "closed",
        "getInfo",
        "getBattery",
        "getConfig",
        "getRtData",
        "getFileList",
        "readFile",
        "readFileContent",
        "read",
        "readBatch",
        "metadata",
        "stats",
        "close",
      ].sort(),
    );
    assert.strictEqual(
      d.api.connection().metadata().security,
      v.viatomBs1Access,
    );
    assert.strictEqual(
      (await d.getProfile()).data.profile.security,
      v.viatomBs1Access,
    );
    assert.deepEqual(p.state.calls, []);
  } finally {
    await d.disconnect();
  }
  const q = bs1RecordPeer(),
    f = createHealthApi({
      file: v.viatomBs1FileDevice(
        { profile: true },
        { native: { ...q.options, fileName: "A" } },
      ),
    }).device("file");
  try {
    await f.start({});
    assert.strictEqual(
      f.api.connection().acquisition.metadata.security,
      v.viatomBs1Access,
    );
  } finally {
    await f.disconnect();
  }
});
test("unknown/security options reject before getters/openLink/provider calls for native,common and native-file wrappers", () => {
  let opened = 0,
    read = 0;
  const p = bs1RecordPeer(),
    options = {
      ...p.options,
      openLink: () => {
        opened++;
        return p.link;
      },
    };
  for (const key of invalid)
    for (const value of [
      undefined,
      {},
      () => {
        read++;
      },
    ]) {
      const input = { ...options, [key]: value };
      assert.throws(
        () => v.createViatomBs1(input),
        (e) => e.code === "input",
      );
      assert.throws(
        () => v.viatomBs1Device({ profile: true }, input),
        (e) => e.code === "input",
      );
      assert.throws(
        () =>
          v.viatomBs1FileDevice(
            { events: true },
            { native: { ...input, fileName: "A" } },
          ),
        (e) => e.code === "input",
      );
    }
  for (const key of ["authentication", Symbol("security")]) {
    const input = { ...options, fileName: "A" };
    Object.defineProperty(input, key, {
      get() {
        read++;
        throw Error("Must not evaluate ignored options");
      },
      enumerable: false,
    });
    assert.throws(
      () => v.viatomBs1FileDevice({ events: true }, { native: input }),
      (e) => e.code === "input",
    );
    const native = { ...options };
    Object.defineProperty(native, key, { value: undefined, enumerable: false });
    assert.throws(
      () => v.createViatomBs1(native),
      (e) => e.code === "input",
    );
    assert.throws(
      () => v.viatomBs1Device({ profile: true }, native),
      (e) => e.code === "input",
    );
  }
  assert.equal(opened, 0);
  assert.equal(read, 0);
  assert.deepEqual(p.state.calls, []);
});
test("file definition root/download options reject security fields including hidden/symbol/undefined keys without evaluating getters", () => {
  const p = bs1RecordPeer();
  let reads = 0;
  for (const key of [...invalid, Symbol("cipher")]) {
    const download = {};
    Object.defineProperty(download, key, {
      get() {
        reads++;
        return {};
      },
      enumerable: true,
    });
    assert.throws(
      () =>
        v.viatomBs1FileDevice(
          { events: true },
          { native: { ...p.options, fileName: "A", download } },
        ),
      (e) => e.code === "input",
    );
    const root = {
      bytes: bs1StoredBytes(),
      fileName: "saved.dat",
      source: p.options.source,
    };
    Object.defineProperty(root, key, { value: undefined, enumerable: false });
    assert.throws(
      () => v.viatomBs1FileDevice({ events: true }, root),
      (e) => e.code === "input",
    );
  }
  for (const download of [
    null,
    0,
    false,
    "cipher",
    [],
    { signal: new AbortController().signal },
    { maxBytes: 512 },
  ])
    assert.throws(
      () =>
        v.viatomBs1FileDevice(
          { events: true },
          { native: { ...p.options, fileName: "A", download } },
        ),
      (e) => e.code === "input",
    );
  assert.equal(reads, 0);
  assert.deepEqual(p.state.calls, []);
});
test("direct file calls use the canonical strict option boundary before remote START and leave the healthy session usable", async () => {
  const p = bs1RecordPeer(),
    c = v.createViatomBs1(p.options);
  await c.ready;
  for (const key of [...invalid, Symbol("cipher")]) {
    const options = {};
    Object.defineProperty(options, key, {
      value: undefined,
      enumerable: false,
    });
    await assert.rejects(c.readFile("A", options), (e) => e.code === "input");
    await assert.rejects(
      c.readFileContent("A", options),
      (e) => e.code === "input",
    );
  }
  for (const options of [null, [], false, 0, "cipher"])
    await assert.rejects(c.readFile("A", options), (e) => e.code === "input");
  assert.deepEqual(p.state.calls, []);
  assert.equal(c.closed, false);
  assert.equal((await c.getInfo()).data.kind, "info");
  await c.close();
});
test("all256 FF package types fail before native event/query exposure and clear queued plaintext without bootstrap", async () => {
  for (let type = 0; type < 256; type++) {
    const p = bs1Peer(),
      c = v.createViatomBs1(p.options);
    await c.ready;
    p.emitRaw(bs1Frame(2, bs1Realtime()));
    const borrowed = bs1Frame(
      255,
      Uint8Array.of(83, 89, 78, 84, 72, 69, 84, 73, 67),
      type,
    );
    p.emitRaw(borrowed);
    await assert.rejects(
      c.read(),
      (e) => e.code === "access-required" && !("response" in e),
    );
    assert.equal(c.stats().queuedFrames, 0);
    assert.equal(c.stats().queuedBytes, 0);
    assert.deepEqual(p.state.calls, []);
    assert.equal(borrowed[7], 83);
    await c.close();
  }
});
test("coalesced/fragmented FF closes pending reads and never becomes a native raw/key event or a cleanup bootstrap", async () => {
  for (const split of [0, 1, 7, 8, 15]) {
    const p = bs1Peer({ hold: true }),
      c = v.createViatomBs1(p.options);
    await c.ready;
    const pending = c.getRtData();
    await tick();
    const protectedFrame = bs1Frame(
        255,
        Uint8Array.of(83, 89, 78, 84, 72, 69, 84, 73, 67),
      ),
      wire = Uint8Array.from([
        ...bs1Frame(2, bs1Realtime()),
        ...protectedFrame,
      ]);
    p.emitRaw(wire.slice(0, split));
    p.emitRaw(wire.slice(split));
    await assert.rejects(
      pending,
      (e) => e.code === "access-required" || e.code === "closed",
    );
    assert.equal(c.stats().queuedFrames, 0);
    assert.deepEqual(
      p.state.calls.map((b) => b[1]),
      [2],
    );
    assert.equal(
      JSON.stringify([c.metadata(), c.stats()]).includes("SYNTHETIC"),
      false,
    );
    await c.close();
  }
});
test("file transfer FF closes the owner without a partial file or claimed END acknowledgment", async () => {
  const p = bs1RecordPeer({ hold: 243 }),
    c = v.createViatomBs1(p.options),
    pending = c.readFileContent("A");
  await tick();
  p.emitRaw(bs1Frame(255, Uint8Array.of(9, 8, 7)));
  await assert.rejects(pending, (e) => e.code === "access-required");
  assert.equal(c.metadata().fileReadClosed, false);
  assert.deepEqual(
    p.state.calls.map((b) => b[1]),
    [242, 243],
  );
  await c.close();
});
test("config ACK1 and realtime2 remain BS1 semantics; command byte FF is distinct from raw/header byte FF", async () => {
  const p = bs1Peer({ packageType: 255 }),
    c = v.createViatomBs1(p.options);
  await c.ready;
  p.emitRaw(bs1Frame(1, Uint8Array.of(255)));
  assert.equal((await c.read()).data.kind, "opaque");
  const r = await c.getRtData();
  assert.equal(r.data.kind, "realtime");
  assert.equal(r.frame.packageTypeRaw, 255);
  assert.equal(r.data.battery.percentRaw, 255);
  await c.close();
});
test("common failures stay sanitized and disconnect, while standalone decode does not mutate caller-owned raw frames", async () => {
  const p = bs1Peer({ hold: true }),
    d = createHealthApi({
      bs1: v.viatomBs1Device({ respiration: true }, p.options),
    }).device("bs1");
  await d.start({});
  const pending = d.getRespiration();
  await tick();
  p.emitRaw(bs1Frame(255, new TextEncoder().encode("SYNTHETIC-ACCESS-BODY")));
  const failure = await pending;
  assert.equal(failure.status, "source-error");
  assert.equal(failure.code, "access-required");
  assert.equal(JSON.stringify(failure).includes("SYNTHETIC"), false);
  await d.disconnect();
  const raw = bs1Frame(255, Uint8Array.of(1, 2, 3)),
    frame = v.createViatomBs1Decoder().push(raw)[0],
    copy = frame.raw.slice();
  assert.throws(
    () => v.decodeViatomBs1Data(frame),
    (e) => e.code === "access-required",
  );
  assert.deepEqual(frame.raw, copy);
});

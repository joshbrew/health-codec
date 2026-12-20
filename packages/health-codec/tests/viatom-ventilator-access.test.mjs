import test from "node:test";
import assert from "node:assert/strict";
import * as v from "../dist/local/viatom/ventilator.js";
import * as all from "../dist/local/viatom.js";
import {
  ventilatorPeer,
  ventilatorFrame,
  ventilatorEvent,
} from "./fixtures/viatom-ventilator.mjs";
import {
  ventilatorRecordPeer,
  ventilatorStatistics,
} from "./fixtures/viatom-ventilator-records.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0));
const invalidKeys = [
  "authentication",
  "createCipher",
  "encryptedReplyCommands",
  "authToken",
  "token",
  "key",
  "encryptionKey",
  "cipher",
  "fileAccess",
  "security",
  "sessionKey",
  "authEncoding",
  "expectedInfoPayload",
  "pressureUnit",
  "pollIntervalMs",
  "unknownOption",
];
test("one canonical deeply frozen access boundary appears in every model metadata without opening an encrypted session", async () => {
  assert.strictEqual(v.viatomVentilatorAccess, all.viatomVentilatorAccess);
  assert.equal(Object.isFrozen(v.viatomVentilatorAccess), true);
  assert.equal(
    Object.isFrozen(v.viatomVentilatorAccess.encryptedSession),
    true,
  );
  assert.equal(
    Object.isFrozen(v.viatomVentilatorAccess.encryptedSession.requirements),
    true,
  );
  assert.equal(v.viatomVentilatorAccess.encryptedSession.implemented, false);
  assert.equal(
    v.viatomVentilatorAccess.encryptedSession.status,
    "requires-session-contract",
  );
  assert.equal(v.viatomVentilatorAccess.nativeHandshake, false);
  for (const model of Object.keys(v.viatomVentilatorModels)) {
    const p = ventilatorPeer(),
      c = v.createViatomVentilator({ ...p.options, model });
    await c.ready;
    assert.strictEqual(c.metadata().security, v.viatomVentilatorAccess);
    assert.equal(p.state.calls.length, 0);
    await c.close();
  }
});
test("every unknown/security connection option including undefined values rejects before native or common I/O", () => {
  let opened = 0,
    providerCalls = 0;
  const p = ventilatorPeer(),
    options = {
      ...p.options,
      openLink: () => {
        opened++;
        return p.link;
      },
    };
  for (const key of invalidKeys)
    for (const value of [
      undefined,
      () => {
        providerCalls++;
      },
      {},
    ]) {
      assert.throws(
        () => v.createViatomVentilator({ ...options, [key]: value }),
        (e) => e.code === "input",
      );
      assert.throws(
        () =>
          v.viatomVentilatorDevice(
            { profile: true },
            { ...options, [key]: value },
          ),
        (e) => e.code === "input",
      );
      assert.throws(
        () =>
          v.viatomVentilatorStatisticsDevice(
            { respiration: true },
            { native: { ...options, fileName: "a.stat", [key]: value } },
          ),
        (e) => e.code === "input",
      );
    }
  assert.equal(opened, 0);
  assert.equal(providerCalls, 0);
  assert.equal(p.state.calls.length, 0);
});
test("nonenumerable and symbol options cannot disappear through a wrapper and silently weaken the access boundary", () => {
  const p = ventilatorPeer();
  for (const key of ["authentication", Symbol("authentication")]) {
    const native = { ...p.options };
    Object.defineProperty(native, key, { value: {}, enumerable: false });
    assert.throws(
      () => v.createViatomVentilator(native),
      (e) => e.code === "input",
    );
    const selected = { ...p.options, fileName: "a.stat" };
    Object.defineProperty(selected, key, { value: {}, enumerable: false });
    assert.throws(
      () =>
        v.viatomVentilatorStatisticsDevice(
          { respiration: true },
          { native: selected },
        ),
      (e) => e.code === "input",
    );
  }
  assert.equal(p.state.calls.length, 0);
});
test("statistics wrapper consumes only its own fields and rejects root/download security settings before I/O", async () => {
  const p = ventilatorRecordPeer();
  for (const key of invalidKeys) {
    assert.throws(
      () =>
        v.viatomVentilatorStatisticsDevice(
          { respiration: true },
          {
            bytes: ventilatorStatistics(),
            source: p.options.source,
            [key]: {},
          },
        ),
      (e) => e.code === "input",
    );
    assert.throws(
      () =>
        v.viatomVentilatorStatisticsDevice(
          { respiration: true },
          {
            native: {
              ...p.options,
              fileName: "a.stat",
              download: { [key]: {} },
            },
          },
        ),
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
        v.viatomVentilatorStatisticsDevice(
          { respiration: true },
          { native: { ...p.options, fileName: "a.stat", download } },
        ),
      (e) => e.code === "input",
    );
  assert.equal(p.state.calls.length, 0);
});
test("all protected commands,success/failure headers and short/key-sized bodies fail before event retention, with no handshake writes", async () => {
  for (const command of [1, 2, 255])
    for (const type of [0, 1, 243, 255])
      for (const size of [0, 1, 4, 20, 32]) {
        const p = ventilatorPeer(),
          c = v.createViatomVentilator(p.options);
        await c.ready;
        p.emitRaw(ventilatorFrame(55, ventilatorEvent()));
        assert.equal(c.stats().queuedFrames, 1);
        const body = new Uint8Array(size).fill(90),
          wire = ventilatorFrame(command, body, type);
        p.emitRaw(wire);
        await tick();
        await assert.rejects(
          c.read(),
          (e) =>
            e.code === "access-required" &&
            !Object.hasOwn(e, "response") &&
            !Object.hasOwn(e, "payload"),
        );
        assert.equal(c.stats().queuedFrames, 0);
        assert.equal(c.stats().queuedBytes, 0);
        assert.equal(p.state.calls.length, 0);
        assert.deepEqual(wire, ventilatorFrame(command, body, type));
        await c.close();
      }
});
test("a protected packet cancels active queries/transfers without leaking material or inventing END or cipher cleanup", async () => {
  for (const file of [false, true]) {
    const p = file
        ? ventilatorRecordPeer({ holdCommand: 51 })
        : ventilatorPeer({ hold: true }),
      c = v.createViatomVentilator(p.options);
    await c.ready;
    const pending = file ? c.readFile("a.stat") : c.getRtParam();
    const rejected = assert.rejects(
      pending,
      (e) => e.code === "access-required" && !Object.hasOwn(e, "response"),
    );
    await tick();
    p.emitRaw(ventilatorFrame(255, new Uint8Array(20).fill(90)));
    await rejected;
    assert.equal(c.stats().queuedBytes, 0);
    assert.equal(c.metadata().security.encryptedSession.implemented, false);
    assert.equal(c.metadata().fileReadClosed, file ? false : null);
    assert.equal(
      p.state.calls.some((b) => [1, 2, 255].includes(b[1])),
      false,
    );
    await c.close();
  }
});
test("encoder and native surface provide no authentication writer or implicit OxyII cipher fallback", async () => {
  for (const selector of [
    1,
    2,
    255,
    "auth",
    "encrypt",
    "bootstrap",
    "oxy2-ble-key-reply",
  ])
    assert.throws(() => v.encodeViatomVentilatorQuery(selector));
  const p = ventilatorPeer(),
    c = v.createViatomVentilator(p.options);
  await c.ready;
  for (const key of [
    "authenticate",
    "encrypt",
    "setEncryptKey",
    "createCipher",
    "exchange",
    "send",
  ])
    assert.equal(key in c, false);
  assert.equal(p.state.calls.length, 0);
  await c.close();
});

import test from "node:test";
import assert from "node:assert/strict";
import * as oxy from "../dist/local/viatom/oxy2-models.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  allS3Streams,
  s3Payload,
  s3Parameters,
} from "./fixtures/viatom-oxy-s3.mjs";
import { info, gattFixture } from "./fixtures/viatom.mjs";
import { cipherFixture, fixtureKey } from "./fixtures/viatom-cipher.mjs";
import { rawPpgPayload } from "./fixtures/viatom-raw-ppg.mjs";
import {
  encryptedAutomaticPeer,
  peerCrypto,
  providerFactory,
  settled,
  tick,
} from "./fixtures/viatom-oxy2-encrypted.mjs";
const code = (n) => (e) => e instanceof oxy.ViatomError && e.code === n;

test("key-reply streaming exposes canonical factories and typed non-secret security receipts,with exact setup and encrypted requested mask", async () => {
  assert.strictEqual(
    oxy.createViatomOxy2EncryptedAutomatic,
    all.createViatomOxy2EncryptedAutomatic,
  );
  assert.strictEqual(
    oxy.viatomOxy2EncryptedAutomaticDevice,
    all.viatomOxy2EncryptedAutomaticDevice,
  );
  for (const key of [
    "oxy2EncryptedPolicy",
    "snapshotOxy2Encrypted",
    "createViatomCipherOwner",
  ])
    assert.equal(key in all, false);
  const p = encryptedAutomaticPeer(),
    c = oxy.createViatomOxy2EncryptedAutomatic({
      ...p.options,
      streams: allS3Streams(),
    });
  try {
    await c.ready;
    const m = c.metadata();
    assert.equal(m.sdkModelId, 220);
    assert.equal(m.profile, "oxy2-automatic-sdk139-key-reply");
    assert.equal(m.security.auth, "key-reply-observed");
    assert.equal(m.security.transport.attMtu, 517);
    assert.deepEqual(m.security.encryptedReplyCommands, [225, 17, 18, 19, 20]);
    assert.equal(m.lastAcknowledgedMask, 15);
    assert.deepEqual(
      p.fileState.commands.map((b) => b.command),
      [225, 255, 225, 16],
    );
    assert.deepEqual(p.fileState.commands.at(-1).payload, Uint8Array.of(15));
    assert.ok(m.infoResponse.decodedPayload instanceof Uint8Array);
    assert.notDeepEqual(m.infoResponse.payload, m.infoResponse.decodedPayload);
    assert.equal(m.info.serial, "SYNTHETIC");
    assert.ok(p.providerState.keyInput.every((b) => b === 0));
    assert.equal("key" in m.security, false);
  } finally {
    const r = await c.close();
    assert.equal(r.cipherClosed, true);
    assert.equal(r.forced, false);
    assert.ok(p.providerState.owned.every((b) => b === 0));
  }
});
test("all nine exact models bind selected E8FB and verify identity before AUTH or stream writes", async () => {
  for (const [model, policy] of Object.entries(oxy.viatomOxy2ModelProfiles)) {
    const peer = encryptedAutomaticPeer({ model }),
      g = gattFixture("oxy2", policy.gatt, { peer }),
      c = oxy.createViatomOxy2EncryptedAutomatic(g.options);
    try {
      await c.ready;
      assert.equal(c.metadata().sdkModelId, policy.sdkModelId);
      assert.deepEqual(g.requested, [
        policy.gatt.service,
        policy.gatt.command,
        policy.gatt.response,
      ]);
      assert.deepEqual(
        peer.fileState.commands.map((b) => b.command),
        [225, 255, 225],
      );
    } finally {
      await c.close();
    }
  }
  const p = encryptedAutomaticPeer({
      respond: ({ command, body }) => {
        if (command === 225) {
          const b = body.slice();
          b[38] ^= 1;
          return b;
        }
      },
    }),
    c = oxy.createViatomOxy2EncryptedAutomatic({
      ...p.options,
      streams: allS3Streams(),
    });
  await assert.rejects(c.ready, code("ownership"));
  assert.deepEqual(
    p.fileState.commands.map((b) => b.command),
    [225],
  );
  await c.close();
  assert.equal(p.providerState.opens, undefined);
});
test("ordered async decoding preserves every native field,ciphertext,decoded bytes,receipt time and per-feed indexes", async () => {
  const p = encryptedAutomaticPeer(),
    c = oxy.createViatomOxy2EncryptedAutomatic(p.options);
  await c.ready;
  try {
    const wires = [];
    for (const command of [17, 18, 19, 20])
      wires.push(
        p.emit(command, undefined, {
          receivedTimeMs: 123456789,
          status: 77,
          sequence: 255,
        }),
      );
    await settled(c);
    const rows = [];
    for (let i = 0; i < 4; i++) rows.push(await c.read());
    assert.deepEqual(
      rows.map((r) => r.data.kind),
      ["parameters", "wave", "ppg", "accelerometer"],
    );
    assert.deepEqual(
      rows.map((r) => r.index),
      [0, 1, 2, 3],
    );
    for (let i = 0; i < 4; i++) {
      const r = rows[i];
      assert.deepEqual(r.frame.raw, wires[i]);
      assert.deepEqual(r.frame.decodedPayload, s3Payload(17 + i));
      assert.notDeepEqual(r.frame.payload, r.frame.decodedPayload);
      assert.equal(r.frame.cipher, "aes-128-ecb-pkcs7");
      assert.equal(r.receivedTimeMs, 123456789);
      assert.equal(r.clock.timeMs, 123456789);
      assert.equal(r.frame.sequence, 255);
      assert.equal(r.frame.status, 77);
    }
    assert.equal(rows[0].data.sleep.startTimestampRaw, 2147483648);
    assert.equal(rows[0].data.intervalFlagsRaw, 228);
    assert.equal(rows[1].data.values.at(-1), 246);
    assert.equal(rows[2].data.infrared[0], 4294967295);
    assert.equal(rows[2].data.redSdkSigned[0], -2147483648);
    assert.deepEqual([...rows[3].data.x], [-32768, 0]);
    p.emit(19);
    await settled(c);
    assert.equal((await c.read()).startIndex, 2);
    assert.equal(c.stats().retainedBytes, 0);
    assert.equal(c.stats().pendingTransformBytes, 0);
  } finally {
    await c.close();
  }
});
test("all reply fragmentation widths preserve encrypted data without changing native row semantics", async () => {
  const p = encryptedAutomaticPeer(),
    c = oxy.createViatomOxy2EncryptedAutomatic(p.options);
  try {
    await c.ready;
    for (let fragment = 1; fragment <= 32; fragment++) {
      p.emit(19, undefined, { fragment });
      await settled(c);
      const r = await c.read();
      assert.equal(r.data.count, 2);
      assert.deepEqual([...r.data.motion], [255, 0]);
    }
  } finally {
    await c.close();
  }
});
test("common getters keep literal security/model hints and raw parameter/sleep/optical/XYZ packets through one FIFO", async () => {
  const p = encryptedAutomaticPeer({ model: "O2Ring S" }),
    d = createHealthApi({
      ring: oxy.viatomOxy2EncryptedAutomaticDevice(
        {
          ppg: "raw-optical",
          sleep: true,
          accelerometer: true,
          heartRate: true,
          profile: true,
        },
        p.options,
      ),
    }).device("ring");
  assert.equal(p.calls.length, 0);
  try {
    await d.start({});
    const c = d.api.connection();
    assert.equal(
      (await d.getProfile()).data.profile.security.cipher,
      "aes-128-ecb-pkcs7",
    );
    assert.equal(c.metadata().sdkModelId, 124);
    p.emit(19);
    await settled(c);
    const r = await d.getPpg();
    assert.equal(r.data.ppg.red[0], 2147483648);
    assert.ok(r.raw.frame.decodedPayload instanceof Uint8Array);
    p.emit(20);
    await settled(c);
    assert.equal((await d.getAccelerometer()).data.accelerometer.z[0], -1);
    p.emit(17);
    await settled(c);
    assert.equal((await d.getSleep()).data.sleep.wakeCountRaw, 255);
    p.emit(17);
    await settled(c);
    assert.equal((await d.getHeartRate()).data.heartRate.values[0], 65535);
  } finally {
    await d.disconnect();
  }
});
test("transport readback and decrypted INFO re-pin happen before feeds;wrong IDs/firmware never enable a mask", async () => {
  const p = encryptedAutomaticPeer();
  let observed = false;
  p.options.authentication.transport = async ({ deviceId, signal }) => {
    observed = true;
    assert.equal(deviceId, "selected");
    assert.equal(signal.aborted, false);
    return { deviceId, attMtu: 247, notificationMode: "notification" };
  };
  const c = oxy.createViatomOxy2EncryptedAutomatic(p.options);
  try {
    await c.ready;
    assert.equal(observed, true);
    assert.equal(c.metadata().security.transport.attMtu, 247);
  } finally {
    await c.close();
  }
  let n = 0;
  const q = encryptedAutomaticPeer({
      respond: ({ command, body }) => {
        if (command === 225) {
          const b = body.slice();
          if (n++ > 0) b[1] ^= 1;
          return b;
        }
      },
    }),
    d = oxy.createViatomOxy2EncryptedAutomatic({
      ...q.options,
      streams: allS3Streams(),
    });
  await assert.rejects(d.ready, code("ownership"));
  assert.deepEqual(
    q.fileState.commands.map((b) => b.command),
    [225, 255, 225],
  );
  const r = await d.close();
  assert.equal(r.cipherClosed, true);
});
test("explicit plaintext reply policy never guesses decryption from block alignment", async () => {
  const rows = Array.from({ length: 14 }, () => [4294967295, 2147483648, 255]),
    payload = rawPpgPayload(rows),
    p = encryptedAutomaticPeer({ encryptedReplies: [225, 17, 18, 20] }),
    c = oxy.createViatomOxy2EncryptedAutomatic(p.options);
  assert.equal(payload.length, 128);
  try {
    await c.ready;
    p.emit(19, payload);
    await settled(c);
    const r = await c.read();
    assert.equal(r.data.count, 14);
    assert.equal(r.frame.cipher, undefined);
    assert.equal(r.frame.decodedPayload, undefined);
    assert.deepEqual(r.frame.payload, payload);
    assert.equal(r.data.infrared[13], 4294967295);
  } finally {
    await c.close();
  }
});
test("ciphertext padding and malformed decoded layouts fail without plaintext fallback;empty native rows retain exact data meaning", async () => {
  for (const [command, payload, encrypt] of [
    [19, new Uint8Array(3), false],
    [19, Uint8Array.of(1, 0), true],
    [17, new Uint8Array(14), true],
    [20, Uint8Array.of(1, 0), true],
  ]) {
    const p = encryptedAutomaticPeer(),
      c = oxy.createViatomOxy2EncryptedAutomatic(p.options);
    await c.ready;
    p.emit(command, payload, { encrypt });
    await settled(c);
    assert.equal(c.closed, true);
    assert.equal(c.stats().retainedBytes, 0);
    assert.equal((await c.close()).cipherClosed, true);
  }
  const p = encryptedAutomaticPeer(),
    c = oxy.createViatomOxy2EncryptedAutomatic(p.options);
  try {
    await c.ready;
    for (const command of [19, 20]) {
      p.emit(command, Uint8Array.of(0, 0));
      await settled(c);
      assert.equal((await c.read()).data.count, 0);
    }
    p.emit(17, s3Parameters(false));
    await settled(c);
    assert.equal((await c.read()).data.sleep, null);
  } finally {
    await c.close();
  }
});
test("input frame/byte limits include slow in-flight decryption and reject floods without eviction or late delivery", async () => {
  for (const limits of [
    { maxPendingCipherFrames: 1 },
    { maxPendingCipherBytes: 140 },
  ]) {
    const state = {},
      p = encryptedAutomaticPeer({ providerState: state }),
      c = oxy.createViatomOxy2EncryptedAutomatic({
        ...p.options,
        ...limits,
        closeTimeoutMs: 15,
      });
    await c.ready;
    state.waitDecrypt = true;
    p.emit(19);
    await tick();
    p.emit(19);
    await tick();
    assert.equal(c.closed, true);
    assert.equal(c.stats().queuedFrames, 0);
    const receipt = await c.close();
    assert.equal(receipt.forced, true);
    for (const release of state.releases ?? []) release();
    await tick();
    assert.equal(c.stats().pendingTransformFrames, 0);
    assert.equal(c.stats().pendingTransformBytes, 0);
    assert.equal(c.stats().retainedBytes, 0);
  }
});
test("PKCS7 padding must fit the configured native frame bound before data allocation", async () => {
  const p = encryptedAutomaticPeer(),
    c = oxy.createViatomOxy2EncryptedAutomatic({
      ...p.options,
      maxPayloadBytes: 64,
    });
  await c.ready;
  p.emit(19, rawPpgPayload(Array.from({ length: 6 }, () => [1, 2, 3])));
  await settled(c);
  assert.equal((await c.read()).data.count, 6);
  p.emit(19, rawPpgPayload(Array.from({ length: 7 }, () => [1, 2, 3])));
  await settled(c);
  assert.equal(c.closed, true);
  await c.close();
});
test("key timeout,bad key body and missing cipher policy never fall back or expose backend diagnostic text", async () => {
  for (const options of [
    { missingKey: true },
    { keyPayload: new Uint8Array(20) },
    { providerState: { decryptReject: true } },
    { providerState: { encryptReject: true } },
  ]) {
    const p = encryptedAutomaticPeer(options),
      c = oxy.createViatomOxy2EncryptedAutomatic({
        ...p.options,
        streams: allS3Streams(),
        authentication: { ...p.options.authentication, authTimeoutMs: 15 },
      });
    await assert.rejects(
      c.ready,
      (e) => e instanceof oxy.ViatomError && !/private-/.test(e.message),
    );
    await c.close();
    assert.equal(c.closed, true);
  }
});
test("cancellation during a delayed provider factory erases temporary material and closes the late result exactly once", async () => {
  const state = { waitFactory: true },
    p = encryptedAutomaticPeer({ providerState: state }),
    a = new AbortController(),
    c = oxy.createViatomOxy2EncryptedAutomatic({
      ...p.options,
      signal: a.signal,
      closeTimeoutMs: 15,
    });
  const rejected = assert.rejects(c.ready);
  for (let i = 0; i < 30 && !state.releaseFactory; i++) await tick();
  assert.equal(typeof state.releaseFactory, "function");
  a.abort();
  await rejected;
  assert.equal((await c.close()).forced, true);
  state.releaseFactory();
  await tick();
  await tick();
  assert.ok(state.keyInput.every((b) => b === 0));
  assert.ok(state.owned.every((b) => b === 0));
  assert.equal(state.closes, 1);
  assert.equal(c.stats().queuedFrames, 0);
});
test("cipher providers share one lease across independently bundled demand and automatic entries;competitors cannot steal cleanup", async () => {
  const p = encryptedAutomaticPeer(),
    c = oxy.createViatomOxy2EncryptedAutomatic(p.options);
  await c.ready;
  const q = cipherFixture(peerCrypto);
  q.options.fileAccess.createCipher = () => p.providerState.provider;
  const demand = all.createViatom(q.options);
  await assert.rejects(demand.ready, code("ownership"));
  await demand.close();
  assert.equal(p.providerState.closes, undefined);
  p.emit(19);
  await settled(c);
  assert.equal((await c.read()).data.count, 2);
  assert.equal((await c.close()).cipherClosed, true);
});
test("failed provider disposal stays quarantined and reports forced cleanup without closing a borrowed provider again", async () => {
  const state = { closeReject: true },
    p = encryptedAutomaticPeer({ providerState: state }),
    c = oxy.createViatomOxy2EncryptedAutomatic(p.options);
  await c.ready;
  const receipt = await c.close();
  assert.equal(receipt.forced, true);
  assert.equal(receipt.cipherClosed, false);
  assert.equal(state.closes, 1);
  const q = encryptedAutomaticPeer();
  q.options.authentication.createCipher = () => state.provider;
  const d = oxy.createViatomOxy2EncryptedAutomatic(q.options);
  await assert.rejects(d.ready, code("ownership"));
  await d.close();
  assert.equal(state.closes, 1);
});
test("AUTH write fragments and consumed key reply are erased;late AUTH frames fail closed instead of entering the data FIFO", async () => {
  const p = encryptedAutomaticPeer(),
    parts = [],
    original = p.link.write;
  let authLeft = 0;
  p.link.write = async (part) => {
    if (part[0] === 165 && part[1] === 255)
      authLeft = part[5] + part[6] * 256 + 8;
    if (authLeft) {
      parts.push(part);
      authLeft -= part.length;
    }
    return original(part);
  };
  const c = oxy.createViatomOxy2EncryptedAutomatic(p.options);
  await c.ready;
  assert.ok(parts.length > 0);
  assert.ok(parts.every((p) => p.every((b) => b === 0)));
  p.emit(255, new Uint8Array(20), { encrypt: false });
  await settled(c);
  assert.equal(c.closed, true);
  assert.equal(c.stats().queuedFrames, 0);
  await c.close();
});
test("encryption options and incompatible workflows reject before any selected link is opened", () => {
  const p = encryptedAutomaticPeer();
  for (const extra of [
    { profile: "oxy2-automatic-sdk139-plaintext" },
    { model: "O2NCI" },
    { authentication: undefined },
    { maxPendingCipherFrames: 0 },
    { maxPendingCipherBytes: 0 },
    { fileAccess: undefined },
    { hid: undefined },
    { expectedInfo: {} },
    { maxPayloadBytes: 63 },
  ])
    assert.throws(() =>
      oxy.createViatomOxy2EncryptedAutomatic({ ...p.options, ...extra }),
    );
  for (const authentication of [
    { ...p.options.authentication, authEncoding: "guess" },
    { ...p.options.authentication, encryptedReplyCommands: [225, 225] },
    { ...p.options.authentication, encryptedReplyCommands: [255] },
    { ...p.options.authentication, createCipher: undefined },
    { ...p.options.authentication, authTimeoutMs: 0 },
    {
      ...p.options.authentication,
      transport: {
        deviceId: "wrong",
        attMtu: 517,
        notificationMode: "notification",
      },
    },
  ])
    assert.throws(() =>
      oxy.createViatomOxy2EncryptedAutomatic({ ...p.options, authentication }),
    );
  assert.equal(p.calls.length, 0);
});

test("mask encryption and incoming frame decryption never call an asynchronous provider concurrently", async () => {
  const p = encryptedAutomaticPeer(),
    factory = p.options.authentication.createCipher;
  let active = 0,
    peak = 0;
  p.options.authentication.createCipher = async (key, context) => {
    const c = await factory(key, context);
    return {
      ...c,
      get closed() {
        return c.closed;
      },
      async encrypt(bytes) {
        active++;
        peak = Math.max(peak, active);
        try {
          await tick();
          return await c.encrypt(bytes);
        } finally {
          active--;
        }
      },
      async decrypt(bytes) {
        active++;
        peak = Math.max(peak, active);
        try {
          await tick();
          return await c.decrypt(bytes);
        } finally {
          active--;
        }
      },
    };
  };
  const c = oxy.createViatomOxy2EncryptedAutomatic(p.options);
  try {
    await c.ready;
    const mask = c.setStreaming(allS3Streams());
    p.emit(19);
    await mask;
    await settled(c);
    assert.equal((await c.read()).data.count, 2);
    assert.equal(peak, 1);
    assert.equal(active, 0);
  } finally {
    await c.close();
  }
});

test("encrypted mask ACK policy is explicit and nested authentication choices are snapshotted by inert definitions", async () => {
  const selected = [16, 17, 18, 19, 20, 225],
    p = encryptedAutomaticPeer({
      encryptedReplies: selected,
      respond: ({ command }) => (command === 16 ? Uint8Array.of(7) : undefined),
    });
  const options = {
      ...p.options,
      authentication: {
        ...p.options.authentication,
        encryptedReplyCommands: [...selected],
      },
      streams: allS3Streams(),
    },
    d = createHealthApi({
      ring: oxy.viatomOxy2EncryptedAutomaticDevice(
        { profile: true, ppg: "raw-optical" },
        options,
      ),
    }).device("ring");
  options.authentication.encryptedReplyCommands.length = 0;
  options.authentication.transport.attMtu = 1;
  options.streams.ppg = false;
  try {
    await d.start({});
    const c = d.api.connection();
    assert.equal(c.metadata().lastAcknowledgedMask, 15);
    assert.equal(c.metadata().security.transport.attMtu, 517);
    const ack = await c.setStreaming(allS3Streams());
    assert.deepEqual(ack.frame.decodedPayload, Uint8Array.of(7));
    assert.equal(ack.frame.payload.length, 16);
    p.emit(19);
    await settled(c);
    assert.equal((await d.getPpg()).data.ppg.count, 2);
  } finally {
    await d.disconnect();
  }
});

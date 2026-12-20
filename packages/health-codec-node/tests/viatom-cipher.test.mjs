import test from "node:test";
import assert from "node:assert/strict";
import { createCipheriv, createDecipheriv } from "node:crypto";
import {
  createViatom,
  decodeViatomOxy2KeyReply,
  ViatomError,
} from "health-codec/local/viatom";
import { createViatomNodeCipher } from "health-codec-node/viatom";
import {
  cipherFixture,
  fixtureKey,
  keyReply,
} from "./fixtures/viatom-cipher.mjs";
import { nativeName } from "./fixtures/viatom-files.mjs";
import { recording } from "./fixtures/viatom.mjs";
import { hidFixture } from "./fixtures/viatom-hid.mjs";
import { rawPpgPayload } from "../../health-codec/tests/fixtures/viatom-raw-ppg.mjs";
const context = () => ({
  signal: new AbortController().signal,
  maxPayloadBytes: 8192,
});
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
const peer = {
  encrypt(p) {
    const c = createCipheriv("aes-128-ecb", fixtureKey, null);
    return new Uint8Array(Buffer.concat([c.update(p), c.final()]));
  },
  decrypt(p) {
    const c = createDecipheriv("aes-128-ecb", fixtureKey, null);
    return new Uint8Array(Buffer.concat([c.update(p), c.final()]));
  },
};
const open = (options = {}) => {
  const f = cipherFixture(peer, options);
  f.options.fileAccess.createCipher = createViatomNodeCipher;
  return f;
};

test("OxyII raw05 encrypts0701 request and decodes optical rows while preserving ciphertext/decoded bytes", async () => {
  const f = open({
      respond: ({ command, payload }) => {
        if (command === 5) {
          assert.deepEqual(payload, Uint8Array.of(7, 1));
          return rawPpgPayload();
        }
      },
    }),
    c = createViatom(f.options);
  try {
    await c.ready;
    const r = await c.getRawPpg();
    assert.equal(r.data.command, 5);
    assert.equal(r.data.infrared[0], 4294967295);
    assert.equal(r.frame.cipher, "aes-128-ecb-pkcs7");
    assert.deepEqual(r.frame.decodedPayload, rawPpgPayload());
    assert.notDeepEqual(r.frame.payload, r.frame.decodedPayload);
    assert.equal(r.frame.payload.length % 16, 0);
  } finally {
    const closed = await c.close();
    assert.equal(closed.cipherClosed, true);
  }
});
test("Node provider matches AES-128 published block vector and PKCS7 roundtrips", async () => {
  const key = Uint8Array.from(
      Buffer.from("000102030405060708090a0b0c0d0e0f", "hex"),
    ),
    c = await createViatomNodeCipher(key, context());
  const plain = Uint8Array.from(
      Buffer.from("00112233445566778899aabbccddeeff", "hex"),
    ),
    wire = c.encrypt(plain);
  assert.equal(
    Buffer.from(wire.slice(0, 16)).toString("hex"),
    "69c4e0d86a7b0430d8cdb78070b4c55a",
  );
  assert.deepEqual(c.decrypt(wire), plain);
  for (const n of [0, 1, 15, 16, 17, 255, 512, 8191]) {
    const p = Uint8Array.from({ length: n }, (_, i) => i % 256);
    assert.deepEqual(c.decrypt(c.encrypt(p)), p);
  }
  await c.close();
  assert.equal(c.closed, true);
  assert.throws(() => c.encrypt(plain), code("closed"));
});
test("Node provider owns key bytes,validates padding/capacity and honors abort", async () => {
  const key = fixtureKey.slice(),
    a = new AbortController(),
    c = await createViatomNodeCipher(key, {
      signal: a.signal,
      maxPayloadBytes: 32,
    });
  key.fill(0);
  assert.deepEqual(c.encrypt(Uint8Array.of(1)), peer.encrypt(Uint8Array.of(1)));
  assert.throws(() => c.encrypt(new Uint8Array(32)), code("capacity"));
  assert.throws(() => c.decrypt(new Uint8Array(15)), code("format"));
  assert.throws(() => c.decrypt(new Uint8Array(16)), code("format"));
  a.abort();
  assert.equal(c.closed, true);
  assert.throws(() => c.decrypt(new Uint8Array(16)), code("aborted"));
  await c.close();
});
test("strict XOR key decoder preserves caller bytes and rejects unknown key reply shapes", () => {
  const b = keyReply(),
    copy = b.slice();
  assert.deepEqual(decodeViatomOxy2KeyReply(b), fixtureKey);
  assert.deepEqual(b, copy);
  for (const payload of [
    new Uint8Array(0),
    new Uint8Array(19),
    new Uint8Array(257),
    new Uint8Array(20),
  ])
    assert.throws(() => decodeViatomOxy2KeyReply(payload));
});
test("explicit key setup decrypts expected data while preserving original wire response bytes", async () => {
  const f = open(),
    c = createViatom(f.options);
  await c.ready;
  const m = c.metadata();
  assert.equal(m.mode, "file-sync-encrypted");
  assert.equal(m.preparation.auth, "key-reply-observed");
  assert.equal(m.preparation.cipher, "aes-128-ecb-pkcs7");
  assert.equal(m.infoResponse.payload.length % 16, 0);
  assert.equal(m.infoResponse.decodedPayload.length, 60);
  const r = await c.read();
  assert.equal(r.readings[0].spo2, 97);
  assert.equal(r.frames[0].decodedPayload.length, 30);
  assert.equal(r.frames[0].payload.length, 32);
  assert.deepEqual(
    peer.decrypt(r.frames[0].payload),
    r.frames[0].decodedPayload,
  );
  assert.equal(r.frames[0].raw[5], 32);
  assert.equal((await c.getBattery()).percent, 85);
  assert.equal((await c.listFiles()).files[0].name, nativeName);
  const chunks = [],
    file = await c.readFile(nativeName, { onChunk: (r) => chunks.push(r) });
  assert.deepEqual(file.bytes, recording("oxy2"));
  assert.ok(
    chunks.every(
      (c) => c.raw.cipher === "aes-128-ecb-pkcs7" && c.raw.decodedPayload,
    ),
  );
  const close = await c.close();
  assert.equal(close.cipherClosed, true);
  assert.equal(close.fileReadClosed, true);
  assert.equal(close.forced, false);
});
test("HID key-reply contract uses actual report identity and the same cipher/download pipeline", async () => {
  const f = open({ fragment: 65535 }),
    h = hidFixture({ peer: f, inputChunk: 13 });
  const { transport, ...fileAccess } = f.options.fileAccess;
  const c = createViatom({
    ...h.options,
    fileAccess: {
      ...fileAccess,
      mode: "oxy2-hid-key-reply",
      authEncoding: "desktop-u32le",
    },
  });
  await c.ready;
  const p = c.metadata().preparation;
  assert.equal(p.transport.kind, "hid");
  assert.equal("attMtu" in p.transport, false);
  assert.equal((await c.read()).readings[0].pulseRate, 65);
  assert.deepEqual((await c.readFile(nativeName)).bytes, recording("oxy2"));
  const r = await c.close();
  assert.equal(r.cipherClosed, true);
  assert.equal(r.forced, false);
  assert.equal(h.device.opened, false);
});

test("key timeout/malformed reply/identity mismatch never falls back to plaintext", async () => {
  for (const options of [
    { missingKey: true },
    { keyPayload: new Uint8Array(16) },
    { keyPayload: new Uint8Array(20) },
  ]) {
    const f = open(options);
    let calls = 0;
    f.options.fileAccess.createCipher = () => {
      calls++;
      throw Error("not expected");
    };
    const c = createViatom(f.options);
    await assert.rejects(c.ready);
    assert.equal(calls, 0);
    assert.equal(f.fileState.opened, 0);
    assert.equal((await c.close()).cipherClosed, null);
  }
  const f = open(),
    c = createViatom({
      ...f.options,
      fileAccess: { ...f.options.fileAccess, expectedFirmware: [1, 0, 6, 0] },
    });
  await assert.rejects(c.ready, code("ownership"));
  assert.deepEqual(
    f.fileState.commands.map((c) => c.command),
    [225],
  );
  await c.close();
});
test("wire corruption/decryption errors close the native link and cipher without diagnostic leakage", async () => {
  for (const kind of ["unaligned", "padding"]) {
    const f = open({
        corrupt: (cmd, wire) =>
          cmd === 4
            ? kind === "unaligned"
              ? wire.slice(1)
              : new Uint8Array(wire.length)
            : wire,
      }),
      c = createViatom(f.options);
    await c.ready;
    await assert.rejects(
      c.read(),
      (e) =>
        ["format", "capacity"].includes(e.code) &&
        !e.message.includes("error:"),
    );
    assert.equal((await c.close()).cipherClosed, true);
    assert.equal(f.state.closeCalls, 1);
  }
});
test("explicit reply policy supports declared plaintext commands without alignment guessing", async () => {
  const list = [0, 225, 228, 241, 242, 243],
    f = open({ encryptedReplies: list }),
    c = createViatom(f.options);
  await c.ready;
  const r = await c.read();
  assert.equal(r.frames[0].cipher, undefined);
  assert.equal(r.frames[0].decodedPayload, undefined);
  assert.equal(r.readings[0].pulseRate, 65);
  await c.close();
});
test("temporary key material is erased and a late factory result is closed after cancellation", async () => {
  const f = open(),
    a = new AbortController();
  let captured,
    release,
    disposed = 0;
  f.options.fileAccess.createCipher = (key) => {
    captured = key;
    return new Promise(
      (r) =>
        (release = () =>
          r({
            algorithm: "aes-128-ecb-pkcs7",
            closed: false,
            encrypt: (p) => p,
            decrypt: (p) => p,
            close() {
              disposed++;
            },
          })),
    );
  };
  const c = createViatom({ ...f.options, signal: a.signal, closeTimeoutMs: 5 });
  while (!release) await new Promise((r) => setTimeout(r, 1));
  a.abort();
  await assert.rejects(c.ready);
  assert.equal((await c.close()).cipherClosed, false);
  release();
  await new Promise((r) => setTimeout(r, 5));
  assert.ok(captured.every((v) => v === 0));
  assert.equal(disposed, 1);
});
test("factory errors are normalized and invalid encryption policy rejects before transport setup", async () => {
  const f = open();
  f.options.fileAccess.createCipher = () => {
    throw Error("private key diagnostics");
  };
  const c = createViatom(f.options);
  await assert.rejects(c.ready, (e) => e.message === "Viatom transport");
  await c.close();
  for (const patch of [
    { expectedBranch: "bad" },
    { expectedFirmware: [1] },
    { encryptedReplyCommands: [0, 0] },
    { encryptedReplyCommands: [255] },
    { createCipher: undefined },
  ]) {
    const f = open();
    assert.throws(
      () =>
        createViatom({
          ...f.options,
          fileAccess: { ...f.options.fileAccess, ...patch },
        }),
      code("input"),
    );
    assert.equal(f.hidState?.opens ?? 0, 0);
  }
});

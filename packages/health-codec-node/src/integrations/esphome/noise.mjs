/** Independent Noise NNpsk0 composition over Node/OpenSSL primitives. No cipher,DH,hash or random-number primitive is implemented in JavaScript. Internal module,not a public crypto API. */
import {
  createHash,
  createHmac,
  createCipheriv,
  createDecipheriv,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  diffieHellman,
} from "node:crypto";
import { EsphomeNativeError as E } from "health-codec/local/esphome/native";
const empty = Buffer.alloc(0),
  protocol = Buffer.from("Noise_NNpsk0_25519_ChaChaPoly_SHA256"),
  prologue = Buffer.from("NoiseAPIInit\0\0"),
  privatePrefix = Buffer.from("302e020100300506032b656e04220420", "hex"),
  publicPrefix = Buffer.from("302a300506032b656e032100", "hex"),
  maximum = 18446744073709551615n;
const hash = (...chunks) => {
  const h = createHash("sha256");
  for (const c of chunks) h.update(c);
  return h.digest();
};
const hmac = (key, ...chunks) => {
  const h = createHmac("sha256", key);
  for (const c of chunks) h.update(c);
  return h.digest();
};
function hkdf(key, input, count) {
  const temporary = hmac(key, input),
    out = [];
  let previous = empty;
  try {
    for (let i = 1; i <= count; i++) {
      previous = hmac(temporary, previous, Buffer.of(i));
      out.push(previous);
    }
    return out;
  } finally {
    temporary.fill(0);
  }
}
function aead(key, n, ad, data, decrypt = false) {
  if (n >= maximum) throw new E("capacity");
  const nonce = Buffer.alloc(12);
  nonce.writeBigUInt64LE(n, 4);
  let body;
  try {
    if (decrypt) {
      if (data.length < 16) throw new E("authentication");
      const d = createDecipheriv("chacha20-poly1305", key, nonce, {
        authTagLength: 16,
      });
      d.setAAD(ad);
      d.setAuthTag(data.subarray(data.length - 16));
      body = d.update(data.subarray(0, data.length - 16));
      const tail = d.final();
      return Buffer.concat([body, tail]);
    }
    const c = createCipheriv("chacha20-poly1305", key, nonce, {
      authTagLength: 16,
    });
    c.setAAD(ad);
    body = c.update(data);
    return Buffer.concat([body, c.final(), c.getAuthTag()]);
  } catch {
    body?.fill(0);
    throw new E("authentication");
  } finally {
    nonce.fill(0);
  }
}
function cipher(key) {
  let n = 0n,
    closed = false;
  const secret = Buffer.from(key);
  return Object.freeze({
    encrypt(bytes) {
      if (closed) throw new E("closed");
      try {
        const out = aead(secret, n, empty, bytes);
        n++;
        return out;
      } catch (e) {
        this.close();
        throw e;
      }
    },
    decrypt(bytes) {
      if (closed) throw new E("closed");
      try {
        const out = aead(secret, n, empty, bytes, true);
        n++;
        return out;
      } catch (e) {
        this.close();
        throw e;
      }
    },
    close() {
      if (closed) return;
      closed = true;
      secret.fill(0);
    },
  });
}
/** ephemeralPrivate is reserved for deterministic internal interoperability fixtures;the public transport never supplies it. */
export function createNoiseInitiator(psk, ephemeralPrivate) {
  if (!(psk instanceof Uint8Array) || psk.length !== 32) throw new E("input");
  let h =
      protocol.length > 32
        ? hash(protocol)
        : Buffer.concat([protocol, Buffer.alloc(32 - protocol.length)]),
    ck = Buffer.from(h),
    key,
    privateKey,
    closed = false,
    started = false,
    finished = false,
    send,
    receive;
  const sharedKeys = [];
  const mixHash = (data) => {
    const next = hash(h, data);
    h.fill(0);
    h = next;
  };
  const mixKey = (input) => {
    const next = hkdf(ck, input, 2);
    ck.fill(0);
    key?.fill(0);
    [ck, key] = next;
  };
  const close = () => {
    if (closed) return;
    closed = true;
    ck.fill(0);
    h.fill(0);
    key?.fill(0);
    for (const v of sharedKeys) v.fill(0);
    privateKey = undefined;
    send?.close();
    receive?.close();
  };
  try {
    mixHash(prologue);
    const next = hkdf(ck, psk, 3);
    ck.fill(0);
    ck = next[0];
    mixHash(next[1]);
    next[1].fill(0);
    key = next[2];
  } catch {
    close();
    throw new E("authentication");
  }
  return Object.freeze({
    start() {
      if (closed || started) throw new E("closed");
      started = true;
      try {
        const pair = ephemeralPrivate
          ? {
              privateKey: createPrivateKey({
                key: Buffer.concat([
                  privatePrefix,
                  Buffer.from(ephemeralPrivate),
                ]),
                format: "der",
                type: "pkcs8",
              }),
            }
          : generateKeyPairSync("x25519");
        privateKey = pair.privateKey;
        const pub = createPublicKey(privateKey)
          .export({ format: "der", type: "spki" })
          .subarray(-32);
        mixHash(pub);
        mixKey(pub);
        const tag = aead(key, 0n, h, empty);
        mixHash(tag);
        return Buffer.concat([pub, tag]);
      } catch (e) {
        close();
        throw e instanceof E ? e : new E("authentication");
      }
    },
    finish(message) {
      if (closed || !started || finished) throw new E("closed");
      try {
        if (!(message instanceof Uint8Array) || message.length !== 48)
          throw new E("protocol");
        const pub = Buffer.from(message.subarray(0, 32));
        mixHash(pub);
        mixKey(pub);
        const remote = createPublicKey({
            key: Buffer.concat([publicPrefix, pub]),
            format: "der",
            type: "spki",
          }),
          shared = diffieHellman({ privateKey, publicKey: remote });
        sharedKeys.push(shared);
        mixKey(shared);
        const plain = aead(key, 0n, h, message.subarray(32), true);
        if (plain.length) throw new E("protocol");
        mixHash(message.subarray(32));
        const split = hkdf(ck, empty, 2);
        send = cipher(split[0]);
        receive = cipher(split[1]);
        for (const b of split) b.fill(0);
        for (const b of sharedKeys) b.fill(0);
        privateKey = undefined;
        ck.fill(0);
        key.fill(0);
        const handshakeHash = new Uint8Array(h);
        h.fill(0);
        finished = true;
        return Object.freeze({
          handshakeHash,
          encrypt: (bytes) => {
            if (closed) throw new E("closed");
            return send.encrypt(bytes);
          },
          decrypt: (bytes) => {
            if (closed) throw new E("closed");
            return receive.decrypt(bytes);
          },
          close,
        });
      } catch (e) {
        close();
        throw e instanceof E ? e : new E("authentication");
      }
    },
    close,
  });
}

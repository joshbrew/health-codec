import { createCipheriv, createDecipheriv } from "node:crypto";
import { cipherFixture, fixtureKey } from "./viatom-cipher.mjs";
import { info, reply } from "./viatom.mjs";
import { s3Payload } from "./viatom-oxy-s3.mjs";
export const tick = () => new Promise((r) => setTimeout(r, 0));
/** Independent test-only Node crypto peer;no production provider or SDK implementation imported. */
export const peerCrypto = {
  encrypt(p) {
    const c = createCipheriv("aes-128-ecb", fixtureKey, null);
    return new Uint8Array(Buffer.concat([c.update(p), c.final()]));
  },
  decrypt(p) {
    const c = createDecipheriv("aes-128-ecb", fixtureKey, null);
    return new Uint8Array(Buffer.concat([c.update(p), c.final()]));
  },
};
export function providerFactory(state = {}) {
  return async (key, context) => {
    state.keyInput = key;
    state.opens = (state.opens ?? 0) + 1;
    const owned = key.slice();
    state.owned = owned;
    if (state.waitFactory)
      await new Promise((resolve) => (state.releaseFactory = resolve));
    let closed = false;
    const check = () => {
      if (closed) throw Error("provider-closed");
    };
    const provider = {
      algorithm: "aes-128-ecb-pkcs7",
      get closed() {
        return closed;
      },
      async encrypt(p) {
        check();
        if (state.encryptReject) throw Error("private-encrypt-detail");
        const c = createCipheriv("aes-128-ecb", owned, null);
        return new Uint8Array(Buffer.concat([c.update(p), c.final()]));
      },
      async decrypt(p) {
        check();
        state.decrypts = (state.decrypts ?? 0) + 1;
        if (state.waitDecrypt)
          await new Promise((resolve) => (state.releases ??= []).push(resolve));
        if (state.decryptReject) throw Error("private-decrypt-detail");
        check();
        const c = createDecipheriv("aes-128-ecb", owned, null);
        return new Uint8Array(Buffer.concat([c.update(p), c.final()]));
      },
      async close() {
        state.closes = (state.closes ?? 0) + 1;
        if (state.closeReject) throw Error("private-close-detail");
        closed = true;
        owned.fill(0);
      },
    };
    state.provider = provider;
    return provider;
  };
}
export function encryptedAutomaticPeer({
  model = "O2MP",
  providerState = {},
  ...options
} = {}) {
  const encryptedReplies = options.encryptedReplies ?? [225, 17, 18, 19, 20],
    p = cipherFixture(peerCrypto, { ...options, encryptedReplies });
  const authentication = {
    authEncoding: "sdk-bit-shifts",
    transport: {
      deviceId: "selected",
      attMtu: 517,
      notificationMode: "notification",
    },
    createCipher: providerFactory(providerState),
    authTimeoutMs: 100,
    unixSeconds: 1700000000,
    encryptedReplyCommands: encryptedReplies,
  };
  return {
    ...p,
    providerState,
    options: {
      profile: "oxy2-automatic-sdk139-key-reply",
      model,
      source: p.options.source,
      expectedDeviceId: "selected",
      expectedInfoPayload: info(),
      responseCounter: "echo-request",
      openLink: p.options.openLink,
      timeoutMs: 100,
      closeTimeoutMs: 100,
      authentication,
    },
    emit(
      command,
      payload = s3Payload(command),
      {
        sequence = 203,
        status = 1,
        fragment = 3,
        encrypt = encryptedReplies.includes(command),
        receivedTimeMs,
      } = {},
    ) {
      const b = reply(
        "oxy2",
        command,
        sequence,
        encrypt && payload.length ? peerCrypto.encrypt(payload) : payload,
        status,
      );
      for (let i = 0; i < b.length; i += fragment)
        p.state.notifications(b.slice(i, i + fragment), receivedTimeMs);
      return b;
    },
  };
}
export async function settled(c) {
  for (let i = 0; i < 50; i++) {
    if (c.closed || !c.stats().pendingTransformFrames) return;
    await tick();
  }
  throw Error("cipher-stage-did-not-settle");
}

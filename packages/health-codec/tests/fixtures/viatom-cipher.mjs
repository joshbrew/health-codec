import { fileFixture } from "./viatom-files.mjs";
export const fixtureKey = Uint8Array.from({ length: 16 }, (_, i) => i + 16);
export function keyReply(key = fixtureKey) {
  const salt = [
      194, 167, 207, 80, 218, 254, 216, 133, 168, 248, 247, 234, 196, 67, 53,
      243,
    ],
    b = new Uint8Array(20);
  b.set([1, 16]);
  b.set(key, 4);
  return b.map((v, i) => v ^ salt[i % 16]);
}
export function cipherFixture(
  crypto,
  {
    missingKey = false,
    keyPayload = keyReply(),
    encryptedReplies = [0, 4, 5, 225, 228, 241, 242, 243],
    respond,
    corrupt,
    authEncoding = "sdk-bit-shifts",
    ...other
  } = {},
) {
  let active = false;
  const policy = new Set(encryptedReplies),
    f = fileFixture("oxy2", {
      ...other,
      decodeRequest: (cmd, payload) =>
        active && cmd !== 255 && payload.length
          ? crypto.decrypt(payload)
          : payload,
      encodeResponse: (cmd, payload) => {
        if (cmd === 255) return payload;
        if (active && policy.has(cmd) && payload.length) {
          const wire = crypto.encrypt(payload);
          return corrupt ? corrupt(cmd, wire) : wire;
        }
        return payload;
      },
      respond: (request) => {
        const { command } = request;
        if (command === 255) {
          if (missingKey) return { noReply: true };
          active = true;
          return keyPayload;
        }
        const custom = respond?.(request);
        if (custom !== undefined) return custom;
        if (command === 16) return new Uint8Array();
      },
    });
  return {
    ...f,
    options: {
      ...f.options,
      fileAccess: {
        mode: "oxy2-ble-key-reply",
        expectedBranch: "SYNTH001",
        expectedFirmware: [1, 0, 5, 0],
        authEncoding,
        transport: {
          deviceId: "selected",
          attMtu: 517,
          notificationMode: "notification",
        },
        autoRtSwitch: 0,
        clearFileReadState: true,
        authTimeoutMs: 100,
        encryptedReplyCommands: encryptedReplies,
        createCipher: () => {
          throw Error("inject a test cipher provider");
        },
      },
    },
  };
}

import { ViatomError } from "../../types.js";
import { viatomBound, viatomBytes, encodeViatomRequest } from "../../codec.js";
import {
  encodeViatomOxy2Auth,
  decodeViatomOxy2KeyReply,
  validateViatomTransport,
} from "../../auth.js";
import { createViatomCipherOwner } from "../../cipher-owner.js";
import {
  createViatomAutomatic,
  snapshotViatomAutomatic,
} from "../../oxy-auto/native.js";
import { decodeViatomS3Info } from "../../oxy-s3/codec.js";
import { viatomOxy2ModelProfiles } from "../profiles.js";
import type {
  ViatomAutomaticPolicy,
  ViatomAutomaticHooks,
} from "../../oxy-auto/types.js";
import type { ViatomOxy2Model } from "../types.js";
import type {
  ViatomOxy2EncryptedAutomaticOptions,
  ViatomOxy2EncryptedAutomaticConnection,
  ViatomOxy2AutomaticEncryptedCommand,
  ViatomOxy2AutomaticSecurity,
} from "./types.js";
const commands = Object.freeze([16, 17, 18, 19, 20, 225] as const);
export function oxy2EncryptedPolicy<M extends ViatomOxy2Model>(
  input: ViatomOxy2EncryptedAutomaticOptions<M>,
): ViatomAutomaticPolicy<
  "oxy2-automatic-sdk139-key-reply",
  M,
  (typeof viatomOxy2ModelProfiles)[M]["sdkModelId"],
  "oxy2"
> {
  if (
    !input ||
    input.profile !== "oxy2-automatic-sdk139-key-reply" ||
    !Object.hasOwn(viatomOxy2ModelProfiles, input.model) ||
    [
      "family",
      "fileAccess",
      "hid",
      "waveform",
      "expectedSerial",
      "expectedInfo",
      "createCipher",
    ].some((k) => Object.hasOwn(input, k))
  )
    throw new ViatomError("input");
  return Object.freeze({
    profile: input.profile,
    model: input.model,
    sdkModelId: viatomOxy2ModelProfiles[input.model].sdkModelId,
    family: "oxy2",
    gatt: viatomOxy2ModelProfiles[input.model].gatt,
  });
}
export function snapshotOxy2Encrypted<M extends ViatomOxy2Model>(
  input: ViatomOxy2EncryptedAutomaticOptions<M>,
): ViatomOxy2EncryptedAutomaticOptions<M> {
  const o = snapshotViatomAutomatic(input, oxy2EncryptedPolicy(input)),
    a = input.authentication;
  if (
    !a ||
    typeof a !== "object" ||
    Array.isArray(a) ||
    typeof a.createCipher !== "function" ||
    !["sdk-bit-shifts", "desktop-u32le"].includes(a.authEncoding) ||
    !a.transport ||
    Object.keys(a).some(
      (k) =>
        ![
          "authEncoding",
          "transport",
          "createCipher",
          "authTimeoutMs",
          "unixSeconds",
          "serialPrefix",
          "encryptedReplyCommands",
        ].includes(k),
    )
  )
    throw new ViatomError("input");
  const selected = a.encryptedReplyCommands ?? [225, 17, 18, 19, 20];
  if (
    !Array.isArray(selected) ||
    selected.length > commands.length ||
    new Set(selected).size !== selected.length ||
    selected.some((n) => !commands.includes(n))
  )
    throw new ViatomError("input");
  viatomBound(a.authTimeoutMs ?? 1000, 1, 10000);
  viatomBound(input.maxPendingCipherFrames ?? 32, 1, 4096);
  viatomBound(input.maxPendingCipherBytes ?? 1048576, 1, 67108864);
  const info = decodeViatomS3Info(o.expectedInfoPayload);
  if (info.branchBytes.some((b) => b < 32 || b > 126))
    throw new ViatomError("input");
  if (
    selected.includes(225) &&
    Math.ceil((o.expectedInfoPayload.length + 1) / 16) * 16 >
      (o.maxPayloadBytes ?? 8192)
  )
    throw new ViatomError("input");
  encodeViatomOxy2Auth(
    a.unixSeconds ?? Math.floor(Date.now() / 1000),
    a.serialPrefix,
    a.authEncoding,
  ).fill(0);
  const transport =
    typeof a.transport === "function"
      ? a.transport
      : validateViatomTransport(a.transport, o.expectedDeviceId);
  return {
    ...o,
    authentication: {
      ...a,
      transport,
      encryptedReplyCommands: [
        ...selected,
      ] as ViatomOxy2AutomaticEncryptedCommand[],
    },
    maxPendingCipherFrames: input.maxPendingCipherFrames,
    maxPendingCipherBytes: input.maxPendingCipherBytes,
  };
}
/**
 * Open an explicitly pinned OxyII key-reply streaming session. Startup validates plaintext INFO,host transport,FF key reply and encrypted INFO before any requested mask.
 * Async providers run through one ordered bounded stage;ciphertext/frame clocks and decodedPayload both survive.
 * Always await ready and close in finally. No no-reply fallback,key/firmware guessing,clock/config/file or backend installation.
 */
export function createViatomOxy2EncryptedAutomatic<
  const M extends ViatomOxy2Model,
>(
  input: ViatomOxy2EncryptedAutomaticOptions<M>,
): ViatomOxy2EncryptedAutomaticConnection<M> {
  const o = snapshotOxy2Encrypted(input),
    a = o.authentication,
    encrypted = new Set<number>(a.encryptedReplyCommands),
    max = o.maxPayloadBytes ?? 8192;
  let owner: ReturnType<typeof createViatomCipherOwner> | undefined,
    phase: "initial-info" | "await-key" | "active" = "initial-info",
    security: ViatomOxy2AutomaticSecurity | undefined;
  const hooks: ViatomAutomaticHooks<"oxy2"> = {
    sensitiveCommands: [255],
    maxPendingFrames: o.maxPendingCipherFrames,
    maxPendingBytes: o.maxPendingCipherBytes,
    async encode(command, sequence, body) {
      let payload = body;
      if (phase === "active" && body.length) {
        const provider = owner?.provider;
        if (!provider) throw new ViatomError("closed");
        payload = viatomBytes(await owner!.encrypt(body.slice()), 16, max);
        if (payload.length !== Math.ceil((body.length + 1) / 16) * 16)
          throw new ViatomError("format");
      }
      return encodeViatomRequest("oxy2", command, sequence, payload);
    },
    async transformFrame(frame) {
      if (frame.command === 255) {
        if (phase !== "await-key") {
          frame.payload.fill(0);
          frame.raw.fill(0);
          throw new ViatomError("access-required");
        }
        return frame;
      }
      if (phase === "initial-info") {
        if (frame.command !== 225) throw new ViatomError("access-required");
        return frame;
      }
      if (phase !== "active") throw new ViatomError("access-required");
      if (!encrypted.has(frame.command) || !frame.payload.length) return frame;
      if (frame.payload.length % 16) throw new ViatomError("format");
      const provider = owner?.provider;
      if (!provider) throw new ViatomError("closed");
      const decodedPayload = viatomBytes(
        await owner!.decrypt(frame.payload.slice()),
        Math.max(0, frame.payload.length - 16),
        frame.payload.length - 1,
      );
      return { ...frame, decodedPayload, cipher: "aes-128-ecb-pkcs7" };
    },
    async initialize(exchange, pin, context) {
      owner = createViatomCipherOwner({
        signal: context.signal,
        maxPayloadBytes: max,
      });
      pin(await exchange(225));
      const observe = a.transport;
      const transport = validateViatomTransport(
        typeof observe === "function"
          ? await context.bounded(async () =>
              observe({ deviceId: o.expectedDeviceId, signal: context.signal }),
            )
          : observe,
        o.expectedDeviceId,
      );
      const token = encodeViatomOxy2Auth(
        a.unixSeconds ?? Math.floor(Date.now() / 1000),
        a.serialPrefix,
        a.authEncoding,
      );
      let auth: Awaited<ReturnType<typeof exchange>> | undefined,
        key: Uint8Array | undefined;
      phase = "await-key";
      try {
        auth = await context.bounded(
          async () => exchange(255, token),
          a.authTimeoutMs ?? 1000,
        );
        key = decodeViatomOxy2KeyReply(auth.payload);
        await context.bounded(async () => {
          const material = key!;
          key = undefined;
          await owner!.open(material, a.createCipher);
        });
        context.check();
        phase = "active";
        pin(await exchange(225));
        security = {
          mode: "key-reply",
          auth: "key-reply-observed",
          cipher: "aes-128-ecb-pkcs7",
          authEncoding: a.authEncoding,
          encryptedReplyCommands: [...(a.encryptedReplyCommands ?? [])],
          transport: { ...transport, kind: "ble" },
          completedTimeMs: Date.now(),
        };
      } finally {
        token.fill(0);
        auth?.payload.fill(0);
        auth?.raw.fill(0);
        key?.fill(0);
      }
    },
    async dispose() {
      await owner?.close();
      return owner?.closedReceipt !== false;
    },
  };
  const c = createViatomAutomatic(o, oxy2EncryptedPolicy(o), hooks);
  let closing:
    ReturnType<ViatomOxy2EncryptedAutomaticConnection<M>["close"]> | undefined;
  return Object.freeze<ViatomOxy2EncryptedAutomaticConnection<M>>({
    ...c,
    get closed() {
      return c.closed;
    },
    metadata() {
      const metadata = c.metadata();
      if (!security) throw new ViatomError("busy");
      return { ...metadata, security: structuredClone(security) };
    },
    stats() {
      const stats = c.stats();
      return {
        ...stats,
        pendingTransformFrames: stats.pendingTransformFrames ?? 0,
        pendingTransformBytes: stats.pendingTransformBytes ?? 0,
      };
    },
    close() {
      return (closing ??= c
        .close()
        .then((r) => ({ ...r, cipherClosed: owner?.closedReceipt ?? null })));
    },
  });
}

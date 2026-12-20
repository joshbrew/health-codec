import { createViatomCipherOwner } from "./cipher-owner.js";
import {
  snapshotViatomBinaryIdentity,
  pinViatomBinaryInfo,
} from "./binary-identity.js";
import { decodeViatomOxy2Ppg } from "./oxy2-models/raw-ppg.js";
import { snapshotViatomIdentity, pinViatomInfo } from "./identity.js";
import { decodeViatomRawPpg } from "./oxy-models/raw-ppg.js";
import { createSource } from "../../core/index.js";
import { viatomLinkOwners as owners } from "./ownership.js";
import {
  openCommandGatt,
  type CommandGattLink,
} from "../../transports/bluetooth/command-gatt.js";
import {
  ViatomError,
  viatomGatt,
  type ViatomOptions,
  type ViatomConnection,
  type ViatomFrame,
  type ViatomInfo,
  type ViatomLiveReading,
  type ViatomCloseReport,
  type ViatomFamily,
  type ViatomFileOptions,
  type ViatomFileDownload,
  type ViatomOxy2Preparation,
  type ViatomOxy2TransportReceipt,
  type ViatomEncryptedReplyCommand,
  type ViatomConfig,
  type ViatomLive,
} from "./types.js";
import {
  openViatomHidLink,
  validateViatomHid,
  type ViatomHidLink,
} from "./hid.js";
import {
  viatomEncryptedReplyCommands,
  encodeViatomOxy2Auth,
  validateViatomTransport,
  decodeViatomOxy2KeyReply,
  isViatomKeyAccess,
  snapshotViatomAccess,
} from "./auth.js";
import { encodeViatomFileName, decodeViatomFileList } from "./files.js";
import {
  viatomBound,
  createViatomDecoder,
  encodeViatomRequest,
  decodeViatomInfo,
  decodeViatomLive,
  decodeViatomConfig,
  decodeViatomBattery,
  viatomBytes,
} from "./codec.js";
const bodyOf = (frame: ViatomFrame) => frame.decodedPayload ?? frame.payload;
/** Explicit read commands and opt-in T8520 file-sync preparation. No clock/alarm writes or background polling. */
export function createViatom<const F extends ViatomFamily>(
  input: ViatomOptions & { family: F },
): ViatomConnection<F> {
  return createViatomDemandSession(input) as ViatomConnection<F>;
}
type DemandConnection<F extends ViatomFamily, C, P> = Omit<
  ViatomConnection<F>,
  "getConfig"
> &
  (F extends "oxy2" ? { getConfig(): Promise<C> } : unknown) &
  ([P] extends [never]
    ? unknown
    : {
        getParameters(): Promise<{
          readonly data: P;
          readonly frame: ViatomFrame & {
            readonly family: F;
            readonly command: 2;
          };
          readonly source: ViatomOptions["source"];
        }>;
      });
/** Internal selected payload bindings on one canonical demand/file/ownership session.
 * Public generic client keeps its existing config contract;device folders supply source-specific readonly codecs. */
export function createViatomDemandSession<
  const F extends ViatomFamily,
  C = ViatomConfig,
  P = never,
>(
  input: ViatomOptions & { family: F },
  bindings: {
    readonly configuration?: (bytes: Uint8Array) => C;
    readonly parameters?: (bytes: Uint8Array) => P;
    readonly live?: (
      family: ViatomFamily,
      command: number,
      bytes: Uint8Array,
    ) => ViatomLive;
  } = {},
): DemandConnection<F, C, P> {
  const configuration = bindings.configuration ?? decodeViatomConfig,
    parameters = bindings.parameters,
    decodeLiveBinding = bindings.live ?? decodeViatomLive;
  const o = {
      ...input,
      hid: input.hid ? { ...input.hid } : undefined,
      source: createSource({
        ...input.source,
        deviceId: input.expectedDeviceId,
      }),
      fileAccess: snapshotViatomAccess(input.fileAccess),
      expectedInfo: snapshotViatomIdentity(input.expectedInfo, input.family),
      expectedInfoPayload: snapshotViatomBinaryIdentity(
        input.expectedInfoPayload,
        input.family,
      ),
    },
    timeout = viatomBound(o.timeoutMs ?? 5000, 1, 300000),
    closeTimeout = viatomBound(o.closeTimeoutMs ?? 2000, 1, 30000),
    pause = viatomBound(
      o.writePauseMs ?? (o.family === "oxy" ? 20 : 0),
      0,
      1000,
    ),
    decoder = createViatomDecoder(o.family, o.maxPayloadBytes);
  if (
    !["oxy", "oxy2"].includes(o.family) ||
    typeof o.expectedDeviceId !== "string" ||
    !o.expectedDeviceId.length ||
    o.expectedDeviceId.length > 256 ||
    [o.device, o.hid, o.openLink].filter(Boolean).length !== 1 ||
    (o.expectedSerial !== undefined &&
      (!["string", "number"].includes(typeof o.expectedSerial) ||
        !String(o.expectedSerial).length ||
        String(o.expectedSerial).length > 256 ||
        (typeof o.expectedSerial === "number" &&
          !Number.isFinite(o.expectedSerial))))
  )
    throw new ViatomError("input");
  if (o.hid) {
    if (o.family !== "oxy2") throw new ViatomError("unsupported");
    validateViatomHid(o.hid, o.expectedDeviceId);
  }
  if (o.fileAccess) {
    if (o.family !== "oxy2") throw new ViatomError("input");
    if (o.fileAccess.mode === "host-prepared-plaintext")
      viatomBound(o.fileAccess.maxChunkBytes, 1, 512);
    else if (
      o.fileAccess.mode === "t8520-no-reply" ||
      o.fileAccess.mode === "o2rings-hid-no-reply"
    ) {
      const a = o.fileAccess;
      if (
        !(
          a.mode === "t8520-no-reply" ? ["2D010001", "2D010002"] : ["2D010001"]
        ).includes(a.expectedBranch) ||
        (a.mode === "t8520-no-reply" ? !!o.hid : !o.hid) ||
        a.autoRtSwitch !== 0 ||
        (a.clearFileReadState !== undefined &&
          typeof a.clearFileReadState !== "boolean")
      )
        throw new ViatomError("input");
      if (a.mode === "t8520-no-reply" && typeof a.transport !== "function")
        validateViatomTransport(a.transport, o.expectedDeviceId);
      viatomBound(a.quietMs ?? 1000, 100, 5000);
      encodeViatomOxy2Auth(
        a.unixSeconds ?? Math.floor(Date.now() / 1000),
        a.serialPrefix,
        a.mode === "o2rings-hid-no-reply" ? "desktop-u32le" : "sdk-bit-shifts",
      ).fill(0);
    } else if (isViatomKeyAccess(o.fileAccess)) {
      const a = o.fileAccess;
      if (
        typeof a.expectedBranch !== "string" ||
        !/^[\x20-\x7e]{8}$/.test(a.expectedBranch) ||
        a.expectedFirmware.some(
          (v) => !Number.isInteger(v) || v < 0 || v > 255,
        ) ||
        typeof a.createCipher !== "function" ||
        a.autoRtSwitch !== 0 ||
        (a.mode === "oxy2-hid-key-reply" ? !o.hid : !!o.hid) ||
        !["sdk-bit-shifts", "desktop-u32le"].includes(a.authEncoding) ||
        (a.clearFileReadState !== undefined &&
          typeof a.clearFileReadState !== "boolean")
      )
        throw new ViatomError("input");
      if (a.mode === "oxy2-ble-key-reply" && typeof a.transport !== "function")
        validateViatomTransport(a.transport, o.expectedDeviceId);
      viatomBound(a.authTimeoutMs ?? 1000, 1, 10000);
      if (
        a.encryptedReplyCommands &&
        (new Set(a.encryptedReplyCommands).size !==
          a.encryptedReplyCommands.length ||
          a.encryptedReplyCommands.some(
            (c) => !viatomEncryptedReplyCommands.includes(c),
          ))
      )
        throw new ViatomError("input");
      encodeViatomOxy2Auth(
        a.unixSeconds ?? Math.floor(Date.now() / 1000),
        a.serialPrefix,
        a.authEncoding,
      ).fill(0);
    } else throw new ViatomError("input");
  }
  if (o.signal?.aborted) throw new ViatomError("aborted");
  const life = new AbortController(),
    pending = new Set<Promise<unknown>>();
  let link: CommandGattLink | undefined,
    owned = false,
    closed = false,
    busy = false,
    live = true,
    readyDone = false,
    info: ViatomInfo | undefined,
    closing: Promise<ViatomCloseReport> | undefined,
    sequence = 0,
    polls = 0,
    rawPpgSamples = 0,
    frames = 0,
    ignored = 0;
  let failure: ViatomError | undefined;
  let infoResponse: ViatomFrame | undefined;
  const cipherOwner = createViatomCipherOwner({
    signal: life.signal,
    maxPayloadBytes: o.maxPayloadBytes ?? 8192,
  });
  const encryptedReplies = new Set<number>(
    isViatomKeyAccess(o.fileAccess)
      ? (o.fileAccess.encryptedReplyCommands ?? viatomEncryptedReplyCommands)
      : [],
  );
  let hidLink: ViatomHidLink | undefined;
  let authGuard = false,
    authAttempted = false,
    autoRtSwitch: "not-written" | "possibly-zero" | "zero-acknowledged" =
      "not-written",
    preparation: ViatomOxy2Preparation | undefined;
  let fileState: "none" | "possibly-open" | "closed" = "none";
  let request:
    | {
        command: number;
        sequence: number;
        resolve: (r: ViatomFrame) => void;
        reject: (e: ViatomError) => void;
      }
    | undefined;
  const check = () => {
    if (closed || !live)
      throw new ViatomError(o.signal?.aborted ? "aborted" : "closed");
  };
  const normalize = (e: unknown) =>
    e instanceof ViatomError ? e : new ViatomError("transport");
  const track = <T>(p: Promise<T>) => {
    pending.add(p);
    void p.finally(() => pending.delete(p)).catch(() => {});
    return p;
  };
  const fail = (e?: unknown) => {
    failure ??= e ? normalize(e) : new ViatomError("transport");
    request?.reject(failure);
    void close();
  };
  async function bounded<T>(fn: () => Promise<T>, ms = timeout): Promise<T> {
    check();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled: (() => void) | undefined;
    try {
      return await Promise.race([
        track(
          Promise.resolve().then(() => {
            check();
            return fn();
          }),
        ),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            failure ??= new ViatomError("deadline");
            reject(failure);
            void close();
          }, ms);
        }),
        new Promise<never>((_, reject) => {
          cancelled = () =>
            reject(
              failure ??
                new ViatomError(o.signal?.aborted ? "aborted" : "closed"),
            );
          life.signal.addEventListener("abort", cancelled, { once: true });
          if (life.signal.aborted) cancelled();
        }),
      ]);
    } finally {
      clearTimeout(timer);
      if (cancelled) life.signal.removeEventListener("abort", cancelled);
    }
  }
  function receive(bytes: Uint8Array, receivedTimeMs = Date.now()) {
    if (closed) return;
    try {
      if (!Number.isSafeInteger(receivedTimeMs)) throw new ViatomError("input");
      for (const f of decoder.push(bytes)) {
        frames++;
        if (
          authAttempted &&
          f.command === 255 &&
          !(isViatomKeyAccess(o.fileAccess) && request?.command === 255)
        ) {
          f.payload.fill(0);
          f.raw.fill(0);
          throw new ViatomError("access-required", f.status);
        }
        if (authGuard) throw new ViatomError("ownership");
        const r = request;
        if (!r) {
          if (++ignored > 64) throw new ViatomError("capacity");
          continue;
        }
        if (
          f.sequence !== r.sequence ||
          (o.family === "oxy2" && f.command !== r.command)
        )
          throw new ViatomError("ownership");
        if (f.status !== (o.family === "oxy" ? 0 : 1))
          throw new ViatomError(
            f.status === 242 ? "access-required" : "device",
            f.status,
          );
        request = undefined;
        r.resolve({ ...f, receivedTimeMs });
      }
    } catch (e) {
      fail(e);
    }
  }
  async function writeFrame(bytes: Uint8Array, sensitive = false) {
    const limit = Math.min(o.hid ? 63 : 20, link!.maxWriteBytes);
    for (let p = 0; p < bytes.length; p += limit) {
      check();
      const part = bytes.slice(p, p + limit);
      try {
        await track(link!.write(part));
      } finally {
        if (sensitive) part.fill(0);
      }
      if (p + limit < bytes.length && pause)
        await new Promise((r) => setTimeout(r, pause));
    }
  }
  async function exchange(
    command: number,
    body: Uint8Array = new Uint8Array(0),
    block = 0,
    deadline = timeout,
  ): Promise<ViatomFrame> {
    check();
    if (request) throw new ViatomError("busy");
    const seq =
      o.family === "oxy" ? viatomBound(block, 0, 65535) : sequence++ & 255;
    return bounded(async () => {
      let wire = body;
      const sessionCipher = cipherOwner.provider;
      if (sessionCipher && body.length && command !== 255) {
        wire = viatomBytes(
          await track(Promise.resolve(cipherOwner.encrypt(body.slice()))),
          16,
          o.maxPayloadBytes ?? 8192,
        );
        if (wire.length !== Math.ceil((body.length + 1) / 16) * 16)
          throw new ViatomError("format");
      }
      check();
      const bytes = encodeViatomRequest(o.family, command, seq, wire);
      let resolve!: (f: ViatomFrame) => void, reject!: (e: ViatomError) => void;
      const reply = new Promise<ViatomFrame>((a, b) => {
        resolve = a;
        reject = b;
      });
      void reply.catch(() => {});
      request = { command, sequence: seq, resolve, reject };
      try {
        await writeFrame(bytes, command === 255);
        const frame = await reply;
        if (
          sessionCipher &&
          encryptedReplies.has(command) &&
          frame.payload.length
        ) {
          if (frame.payload.length % 16) throw new ViatomError("format");
          const decoded = viatomBytes(
            await track(
              Promise.resolve(cipherOwner.decrypt(frame.payload.slice())),
            ),
            Math.max(0, frame.payload.length - 16),
            frame.payload.length - 1,
          );
          check();
          return {
            ...frame,
            decodedPayload: decoded,
            cipher: "aes-128-ecb-pkcs7",
          };
        }
        return frame;
      } finally {
        request = undefined;
        if (command === 255) bytes.fill(0);
      }
    }, deadline);
  }
  async function prepareNativeFiles() {
    const a = o.fileAccess;
    if (!a || a.mode === "host-prepared-plaintext" || isViatomKeyAccess(a))
      return;
    if (
      info?.family !== "oxy2" ||
      new TextDecoder().decode(info.branchBytes) !== a.expectedBranch
    )
      throw new ViatomError("ownership");
    if (
      a.mode === "o2rings-hid-no-reply" &&
      info.firmware.some((v, i) => v !== [1, 0, 5, 0][i])
    )
      throw new ViatomError("ownership");
    let transport: ViatomOxy2TransportReceipt | undefined;
    if (a.mode === "t8520-no-reply") {
      const observe = a.transport;
      transport = validateViatomTransport(
        typeof observe === "function"
          ? await bounded(async () =>
              observe({ deviceId: o.expectedDeviceId, signal: life.signal }),
            )
          : observe,
        o.expectedDeviceId,
      );
    } else if (!hidLink) throw new ViatomError("input");
    const quiet = a.quietMs ?? 1000;
    authGuard = true;
    authAttempted = true;
    try {
      await bounded(async () => {
        const token = encodeViatomOxy2Auth(
          a.unixSeconds ?? Math.floor(Date.now() / 1000),
          a.serialPrefix,
          a.mode === "o2rings-hid-no-reply"
            ? "desktop-u32le"
            : "sdk-bit-shifts",
        );
        const frame = encodeViatomRequest("oxy2", 255, 0, token);
        try {
          await writeFrame(frame, true);
        } finally {
          token.fill(0);
          frame.fill(0);
        }
        await new Promise<void>((resolve, reject) => {
          const done = () => {
            clearTimeout(timer);
            life.signal.removeEventListener("abort", cancel);
            resolve();
          };
          const cancel = () => {
            clearTimeout(timer);
            life.signal.removeEventListener("abort", cancel);
            reject(failure ?? new ViatomError("closed"));
          };
          const timer = setTimeout(done, quiet);
          life.signal.addEventListener("abort", cancel, { once: true });
          if (life.signal.aborted) cancel();
        });
        if (decoder.bufferedBytes) throw new ViatomError("format");
      }, timeout + quiet);
    } finally {
      authGuard = false;
    }
    check();
    sequence = 0;
    autoRtSwitch = "possibly-zero";
    const auto = await exchange(16, Uint8Array.of(0));
    if (auto.payload.length) throw new ViatomError("format");
    autoRtSwitch = "zero-acknowledged";
    const configurationRaw = await exchange(0),
      configuration = decodeViatomConfig(configurationRaw.payload);
    let fileReadReset: ViatomFrame | undefined;
    if (a.clearFileReadState) {
      fileState = "possibly-open";
      fileReadReset = await exchange(244);
      if (fileReadReset.payload.length) throw new ViatomError("format");
      fileState = "closed";
    }
    const receipt = {
      auth: "no-reply-observed" as const,
      quietMs: quiet,
      autoRtSwitch: "zero-acknowledged" as const,
      configuration,
      configurationRaw,
      fileReadReset,
      completedTimeMs: Date.now(),
    };
    preparation =
      a.mode === "t8520-no-reply"
        ? {
            ...receipt,
            profile: a.mode,
            branch: a.expectedBranch,
            transport: { ...transport!, kind: "ble" },
          }
        : {
            ...receipt,
            profile: a.mode,
            branch: a.expectedBranch,
            transport: hidLink!.identity(),
          };
  }
  const stopCipher = () => cipherOwner.close();
  async function prepareKeyFiles() {
    const a = o.fileAccess;
    if (!isViatomKeyAccess(a)) return;
    const pinned = () => {
      if (
        info?.family !== "oxy2" ||
        new TextDecoder().decode(info.branchBytes) !== a.expectedBranch ||
        info.firmware.some((v, i) => v !== a.expectedFirmware[i])
      )
        throw new ViatomError("ownership");
    };
    pinned();
    const observe = a.mode === "oxy2-ble-key-reply" ? a.transport : undefined;
    const transport =
      a.mode === "oxy2-ble-key-reply"
        ? validateViatomTransport(
            typeof observe === "function"
              ? await bounded(async () =>
                  observe({
                    deviceId: o.expectedDeviceId,
                    signal: life.signal,
                  }),
                )
              : observe!,
            o.expectedDeviceId,
          )
        : hidLink!.identity();
    authAttempted = true;
    const token = encodeViatomOxy2Auth(
      a.unixSeconds ?? Math.floor(Date.now() / 1000),
      a.serialPrefix,
      a.authEncoding,
    );
    let auth: ViatomFrame | undefined, key: Uint8Array | undefined;
    try {
      auth = await exchange(255, token, 0, a.authTimeoutMs ?? 1000);
      key = decodeViatomOxy2KeyReply(auth.payload);
      await bounded(async () => {
        const material = key!;
        key = undefined;
        await cipherOwner.open(material, a.createCipher);
        if (closed) throw new ViatomError("closed");
      });
    } finally {
      token.fill(0);
      auth?.payload.fill(0);
      auth?.raw.fill(0);
      key?.fill(0);
    }
    check();
    autoRtSwitch = "possibly-zero";
    const auto = await exchange(16, Uint8Array.of(0));
    if (bodyOf(auto).length) throw new ViatomError("format");
    autoRtSwitch = "zero-acknowledged";
    const configurationRaw = await exchange(0),
      configuration = decodeViatomConfig(bodyOf(configurationRaw));
    infoResponse = await exchange(225);
    info = decodeViatomInfo("oxy2", bodyOf(infoResponse));
    pinned();
    pinViatomInfo(info, o.expectedSerial, o.expectedInfo);
    pinViatomBinaryInfo(info, o.expectedInfoPayload);
    let fileReadReset: ViatomFrame | undefined;
    if (a.clearFileReadState) {
      fileState = "possibly-open";
      fileReadReset = await exchange(244);
      if (bodyOf(fileReadReset).length) throw new ViatomError("format");
      fileState = "closed";
    }
    const receipt = {
      branch: a.expectedBranch,
      firmware: [...a.expectedFirmware] as [number, number, number, number],
      auth: "key-reply-observed" as const,
      cipher: "aes-128-ecb-pkcs7" as const,
      authEncoding: a.authEncoding,
      encryptedReplyCommands: [
        ...encryptedReplies,
      ] as ViatomEncryptedReplyCommand[],
      autoRtSwitch: "zero-acknowledged" as const,
      configuration,
      configurationRaw,
      fileReadReset,
      completedTimeMs: Date.now(),
    };
    preparation =
      a.mode === "oxy2-ble-key-reply"
        ? {
            ...receipt,
            profile: a.mode,
            transport: {
              ...(transport as ViatomOxy2TransportReceipt),
              kind: "ble",
            },
          }
        : { ...receipt, profile: a.mode, transport: hidLink!.identity() };
  }
  const abort = () => {
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  const ready = (async () => {
    link = await bounded(async () => {
      const candidate = await (o.openLink
        ? o.openLink(life.signal, fail)
        : o.hid
          ? (hidLink = openViatomHidLink(o.hid, o.expectedDeviceId, {
              signal: life.signal,
              timeoutMs: timeout,
              closeTimeoutMs: closeTimeout,
              onError: fail,
            }))
          : openCommandGatt(
              {
                device: o.device,
                expectedDeviceId: o.expectedDeviceId,
                protocol: viatomGatt[o.family],
                Error: ViatomError,
              },
              life.signal,
              fail,
            ));
      if (closed) {
        if (!owners.has(candidate)) await candidate.close();
        throw new ViatomError("closed");
      }
      return candidate;
    });
    if (!link || link.closed || owners.has(link))
      throw new ViatomError("ownership");
    owners.add(link);
    owned = true;
    if (link.id !== o.expectedDeviceId) throw new ViatomError("ownership");
    viatomBound(link.maxWriteBytes, 1, 512);
    await bounded(() => link!.ready);
    await bounded(() => link!.subscribe(receive));
    const frame = await exchange(o.family === "oxy" ? 20 : 225);
    infoResponse = frame;
    info = decodeViatomInfo(o.family, frame.payload);
    pinViatomInfo(info, o.expectedSerial, o.expectedInfo);
    pinViatomBinaryInfo(info, o.expectedInfoPayload);
    check();
    await prepareNativeFiles();
    await prepareKeyFiles();
    check();
    readyDone = true;
  })().catch((error) => {
    throw normalize(error);
  });
  void ready.catch((e) => fail(e));
  function close(): Promise<ViatomCloseReport> {
    if (closing) return closing;
    closed = true;
    decoder.reset();
    o.signal?.removeEventListener("abort", abort);
    request?.reject(new ViatomError(o.signal?.aborted ? "aborted" : "closed"));
    request = undefined;
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (r: ViatomCloseReport) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(r);
      };
      const timer = setTimeout(() => {
        live = false;
        if (owned || !link) life.abort();
        void (owned ? link?.close() : undefined);
        finish({
          forced: true,
          linkClosed: false,
          nativeAcquisitionStopped: false,
          fileReadClosed: fileState === "none" ? null : fileState === "closed",
          autoRtSwitch,
          cipherClosed: cipherOwner.closedReceipt,
        });
      }, closeTimeout);
      // Publish the lifetime promise before abort/native callbacks can reenter close().
      void Promise.resolve()
        .then(async () => {
          if (owned || !link) life.abort();
          const cipherStop = stopCipher();
          let forced = false,
            linkClosed = false;
          if (owned && link) {
            try {
              const r = await link.close();
              forced = r.forced;
              linkClosed = !r.forced && link.closed;
            } catch {
              forced = true;
            }
          }
          live = false;
          if (owned && link && linkClosed) {
            await Promise.allSettled([...pending]);
            owners.delete(link);
          } else if (!link && pending.size) forced = true;
          await cipherStop;
          finish({
            forced: forced || cipherOwner.closedReceipt === false,
            linkClosed,
            nativeAcquisitionStopped: false,
            fileReadClosed:
              fileState === "none" ? null : fileState === "closed",
            autoRtSwitch,
            cipherClosed: cipherOwner.closedReceipt,
          });
        })
        .catch(() =>
          finish({
            forced: true,
            linkClosed: false,
            nativeAcquisitionStopped: false,
            fileReadClosed:
              fileState === "none" ? null : fileState === "closed",
            autoRtSwitch,
            cipherClosed: cipherOwner.closedReceipt,
          }),
        );
    });
    return closing;
  }
  async function operation<T>(
    fn: () => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    check();
    if (busy) throw new ViatomError("busy");
    busy = true;
    const cancelled = () => fail(new ViatomError("aborted"));
    signal?.addEventListener("abort", cancelled, { once: true });
    try {
      if (signal?.aborted) cancelled();
      await ready;
      check();
      return await fn();
    } catch (e) {
      void close();
      throw normalize(e);
    } finally {
      signal?.removeEventListener("abort", cancelled);
      busy = false;
    }
  }
  const checkFileAccess = () => {
    check();
    if (o.family === "oxy2" && !o.fileAccess)
      throw new ViatomError("access-required");
  };
  async function readFile(
    name: string,
    options: ViatomFileOptions = {},
  ): Promise<ViatomFileDownload> {
    const body = encodeViatomFileName(o.family, name),
      max = viatomBound(options.maxBytes ?? 4194304, 1, 67108864),
      maxChunks = viatomBound(options.maxChunks ?? 8192, 1, 65536),
      duration = viatomBound(options.timeoutMs ?? 120000, 1, 3600000),
      signal = options.signal,
      onChunk = options.onChunk;
    if (onChunk !== undefined && typeof onChunk !== "function")
      throw new ViatomError("input");
    if (signal?.aborted) throw new ViatomError("aborted");
    checkFileAccess();
    return operation(async () => {
      const timer = setTimeout(
        () => fail(new ViatomError("deadline")),
        duration,
      );
      let start: ViatomFrame | undefined,
        end: ViatomFrame | undefined,
        attempted = false;
      try {
        if (signal?.aborted) {
          fail(new ViatomError("aborted"));
          check();
        }
        attempted = true;
        fileState = "possibly-open";
        start = await exchange(o.family === "oxy" ? 3 : 242, body);
        const startBody = bodyOf(start);
        if (startBody.length < 4) throw new ViatomError("format");
        const size = new DataView(
          startBody.buffer,
          startBody.byteOffset,
          startBody.byteLength,
        ).getUint32(0, true);
        if (size === 0) throw new ViatomError("format");
        if (size > max) throw new ViatomError("capacity");
        const bytes = new Uint8Array(size);
        let offset = 0,
          chunks = 0;
        while (offset < size) {
          if (chunks >= maxChunks) throw new ViatomError("capacity");
          const position = new Uint8Array(4);
          new DataView(position.buffer).setUint32(0, offset, true);
          const frame = await exchange(
              o.family === "oxy" ? 4 : 243,
              o.family === "oxy" ? undefined : position,
              chunks,
            ),
            n = bodyOf(frame).length;
          if (!n || n > size - offset) throw new ViatomError("format");
          if (
            o.fileAccess &&
            n >
              (o.fileAccess.mode === "host-prepared-plaintext"
                ? o.fileAccess.maxChunkBytes
                : 512)
          )
            throw new ViatomError("capacity");
          bytes.set(bodyOf(frame), offset);
          if (onChunk)
            await bounded(async () => {
              await onChunk({
                source: o.source,
                family: o.family,
                name,
                offset,
                total: size,
                block: chunks,
                done: offset + n === size,
                raw: frame,
              });
            });
          offset += n;
          chunks++;
        }
        end = await exchange(o.family === "oxy" ? 5 : 244);
        fileState = "closed";
        return {
          source: o.source,
          family: o.family,
          name,
          bytes,
          declaredBytes: size,
          chunks,
          start,
          end,
          complete: true,
        };
      } finally {
        // A malformed size/chunk or failed consumer still releases our own remote read handle if the link remains usable.
        try {
          if (attempted && !end && !closed) {
            await exchange(o.family === "oxy" ? 5 : 244);
            fileState = "closed";
          }
        } finally {
          clearTimeout(timer);
        }
      }
    }, signal);
  }
  return Object.freeze({
    ready,
    get closed() {
      return closed;
    },
    metadata() {
      if (!info || !readyDone) throw new ViatomError("closed");
      return {
        family: o.family,
        deviceId: o.expectedDeviceId,
        info: structuredClone(info),
        infoResponse: structuredClone(infoResponse!),
        mode: isViatomKeyAccess(o.fileAccess)
          ? "file-sync-encrypted"
          : o.fileAccess
            ? ("file-sync-plaintext" as const)
            : ("read-only-plaintext" as const),
        preparation: preparation ? structuredClone(preparation) : undefined,
        hid: hidLink?.identity(),
        expectedSerial:
          o.expectedSerial === undefined ? undefined : String(o.expectedSerial),
      };
    },
    close,
    stats: () => ({ frames, polls, ignored, hid: hidLink?.stats() }),
    listFiles: async () => {
      checkFileAccess();
      return operation(async () => {
        if (o.family === "oxy2" && o.expectedInfoPayload) {
          const refreshed = await exchange(225),
            next = decodeViatomInfo("oxy2", bodyOf(refreshed));
          pinViatomInfo(next, o.expectedSerial, o.expectedInfo);
          pinViatomBinaryInfo(next, o.expectedInfoPayload);
          info = next;
          infoResponse = refreshed;
        }
        const raw = await exchange(o.family === "oxy" ? 20 : 241);
        if (o.family === "oxy") {
          const next = decodeViatomInfo("oxy", bodyOf(raw));
          if (next.family !== "oxy") throw new ViatomError("format");
          pinViatomInfo(next, o.expectedSerial, o.expectedInfo);
          info = next;
          infoResponse = raw;
          if (typeof next.FileList !== "string")
            throw new ViatomError("unsupported");
          return {
            source: o.source,
            family: o.family,
            files: decodeViatomFileList("oxy", next.FileList),
            raw,
          };
        }
        return {
          source: o.source,
          family: o.family,
          files: decodeViatomFileList("oxy2", bodyOf(raw)),
          raw,
        };
      });
    },
    readFile,
    getInfo: () =>
      operation(async () => {
        const raw = await exchange(o.family === "oxy" ? 20 : 225),
          r = decodeViatomInfo(o.family, bodyOf(raw));
        pinViatomInfo(r, o.expectedSerial, o.expectedInfo);
        pinViatomBinaryInfo(r, o.expectedInfoPayload);
        info = r;
        infoResponse = raw;
        return structuredClone(r);
      }),
    ...(o.family === "oxy2"
      ? {
          getConfig: () =>
            operation(async () => configuration(bodyOf(await exchange(0)))),
        }
      : {}),
    ...(o.family === "oxy2" && parameters
      ? {
          getParameters: () =>
            operation(async () => {
              const frame = await exchange(2);
              return {
                data: parameters(bodyOf(frame)),
                frame,
                source: o.source,
              };
            }),
        }
      : {}),
    getRawPpg: () =>
      operation(async () => {
        const frame = await exchange(
            o.family === "oxy" ? 28 : 5,
            o.family === "oxy" ? Uint8Array.of(0) : Uint8Array.of(7, 1),
          ),
          data =
            o.family === "oxy"
              ? decodeViatomRawPpg(bodyOf(frame))
              : decodeViatomOxy2Ppg(bodyOf(frame)),
          receivedTimeMs = frame.receivedTimeMs!,
          startIndex = rawPpgSamples;
        if (data.kind === "samples") rawPpgSamples += data.count;
        return {
          kind: "raw-ppg" as const,
          source: o.source,
          data,
          frame,
          receivedTimeMs,
          index: polls++,
          startIndex,
          clock: { kind: "utc-ms" as const, timeMs: receivedTimeMs },
          clockBasis: "host-receipt" as const,
        };
      }),
    getBattery: () =>
      operation(async () =>
        o.family === "oxy2"
          ? decodeViatomBattery(bodyOf(await exchange(228)))
          : decodeViatomLive("oxy", 23, (await exchange(23)).payload),
      ),
    read: () =>
      operation(async (): Promise<ViatomLiveReading> => {
        const frames: ViatomFrame[] = [],
          readings = [];
        for (const command of o.family === "oxy"
          ? [23, ...(o.waveform ? [27] : [])]
          : [4]) {
          const f = await exchange(
            command,
            command === 27 ? Uint8Array.of(0) : undefined,
          );
          frames.push(f);
          readings.push(decodeLiveBinding(o.family, command, bodyOf(f)));
        }
        const receivedTimeMs = frames[frames.length - 1].receivedTimeMs!;
        return {
          kind: "live",
          source: o.source,
          receivedTimeMs,
          index: polls++,
          readings,
          frames,
          clock: { kind: "utc-ms", timeMs: receivedTimeMs },
          clockBasis: "host-receipt",
        };
      }),
  }) as unknown as DemandConnection<F, C, P>;
}

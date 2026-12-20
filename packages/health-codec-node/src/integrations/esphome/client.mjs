import { isIP } from "node:net";
import { createSource } from "health-codec";
import {
  EsphomeNativeError as E,
  esphomeNativeSchemas,
  esphomeNativeMessageId,
  encodeEsphomeProtobuf,
  decodeEsphomeNativePacket,
  encodeEsphomePlaintextPacket,
  encodeEsphomeNoiseFrame,
  encodeEsphomeNoiseData,
  decodeEsphomeNoiseData,
} from "health-codec/local/esphome/native";
const own = (v, k) => Object.hasOwn(v, k),
  empty = new Uint8Array(),
  utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
function fields(input, keys) {
  if (
    !input ||
    typeof input !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new E("input");
  const d = Object.getOwnPropertyDescriptors(input),
    out = {};
  for (const k of Reflect.ownKeys(d)) {
    if (typeof k !== "string" || !keys.includes(k) || !own(d[k], "value"))
      throw new E("input");
    out[k] = d[k].value;
  }
  return out;
}
function integer(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new E("input");
  return n;
}
function text(s, max = 128) {
  if (
    typeof s !== "string" ||
    !s.trim() ||
    new TextEncoder().encode(s).length > max ||
    /[\x00-\x1f\x7f]/.test(s)
  )
    throw new E("input");
  return s;
}
function local(host) {
  if (isIP(host) === 4) {
    const a = host.split(".").map(Number);
    return (
      a[0] === 127 ||
      a[0] === 10 ||
      (a[0] === 192 && a[1] === 168) ||
      (a[0] === 172 && a[1] >= 16 && a[1] <= 31) ||
      (a[0] === 169 && a[1] === 254)
    );
  }
  return (
    host === "::1" || /^(?:fc|fd)[0-9a-f]{2}:|^fe[89ab][0-9a-f]:/i.test(host)
  );
}
function key(input) {
  let b;
  if (typeof input === "string") {
    if (!/^[A-Za-z0-9+/]{43}=$/.test(input)) throw new E("input");
    b = Buffer.from(input, "base64");
    if (b.length !== 32 || b.toString("base64") !== input) throw new E("input");
  } else {
    if (
      !(input instanceof Uint8Array) ||
      input.length !== 32 ||
      (typeof SharedArrayBuffer !== "undefined" &&
        input.buffer instanceof SharedArrayBuffer)
    )
      throw new E("input");
    b = Buffer.from(input);
  }
  if (b.every((v) => v === 0)) {
    b.fill(0);
    throw new E("input");
  }
  return b;
}
function mac(value) {
  if (
    typeof value !== "string" ||
    !/^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i.test(value)
  )
    throw new E("identity");
  return value.toLowerCase();
}
function hello(payload, expectedName, expectedMac) {
  if (payload.length > 128 || payload[0] !== 1) throw new E("protocol");
  const nameEnd = payload.indexOf(0, 1),
    macEnd = payload.indexOf(0, nameEnd + 1);
  if (nameEnd < 2 || macEnd !== payload.length - 1) throw new E("protocol");
  let name, address;
  try {
    name = utf8.decode(payload.subarray(1, nameEnd));
    address = utf8.decode(payload.subarray(nameEnd + 1, macEnd));
    text(name, 31);
    mac(address);
  } catch {
    throw new E("identity");
  }
  if (
    (expectedName !== undefined && name !== expectedName) ||
    (expectedMac !== undefined && mac(address) !== expectedMac)
  )
    throw new E("identity");
  return Object.freeze({
    name,
    macAddress: address,
    bytes: new Uint8Array(payload),
  });
}
/** Explicit native data session. Owns one demand-driven cursor and bounded serial writes. No discovery,poller,automatic subscriptions,key provisioning/replacement,reconnect or plaintext fallback. */
export async function connectEsphomeNative(input) {
  const o = fields(input, [
    "host",
    "port",
    "encryption",
    "targetUserId",
    "connectionId",
    "expectedName",
    "expectedMac",
    "clientInfo",
    "signal",
    "startupTimeoutMs",
    "readTimeoutMs",
    "frameTimeoutMs",
    "writeTimeoutMs",
    "closeTimeoutMs",
    "maxPayloadBytes",
    "maxChunkBytes",
    "maxBufferedBytes",
    "maxPendingWrites",
    "maxPendingWriteBytes",
  ]);
  if (
    typeof o.host !== "string" ||
    !isIP(o.host) ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new E("input");
  const mode = fields(o.encryption, ["mode", "psk", "allowInsecureLocal"]);
  if (!["noise", "plaintext"].includes(mode.mode)) throw new E("input");
  if (
    (mode.mode === "noise" &&
      (mode.allowInsecureLocal !== undefined || mode.psk === undefined)) ||
    (mode.mode === "plaintext" &&
      (mode.psk !== undefined ||
        mode.allowInsecureLocal !== true ||
        !local(o.host)))
  )
    throw new E("input");
  const expectedName =
      o.expectedName === undefined ? undefined : text(o.expectedName, 31),
    expectedMac = o.expectedMac === undefined ? undefined : mac(o.expectedMac),
    clientInfo = text(o.clientInfo ?? "health-codec", 120),
    source = createSource({
      targetUserId: text(o.targetUserId),
      connectionId: text(o.connectionId),
      deviceId: "esphome-native",
      transport: "tcp",
    }),
    portNumber = integer(o.port ?? 6053, 1, 65535),
    startup = integer(o.startupTimeoutMs ?? 10000, 1, 300000),
    readTimeout =
      o.readTimeoutMs === null
        ? null
        : integer(o.readTimeoutMs ?? 30000, 1, 300000),
    frameTimeout = integer(o.frameTimeoutMs ?? 10000, 1, 300000),
    writeTimeout = integer(o.writeTimeoutMs ?? 10000, 1, 300000),
    closeTimeout = integer(o.closeTimeoutMs ?? 2000, 1, 30000),
    maxPayload = integer(
      o.maxPayloadBytes ?? 65515,
      1,
      mode.mode === "noise" ? 65515 : 65535,
    ),
    chunkLimit = integer(o.maxChunkBytes ?? 65536, 7, 1048576),
    bufferLimit = integer(o.maxBufferedBytes ?? 1048576, 65536, 16777216),
    writeLimit = integer(o.maxPendingWrites ?? 4, 1, 64),
    writeBytesLimit = integer(o.maxPendingWriteBytes ?? 262144, 32, 8388608),
    lifetime = o.signal;
  if (lifetime?.aborted) throw new E("closed");
  let psk = mode.mode === "noise" ? key(mode.psk) : undefined,
    port,
    noise,
    handshake,
    closed = false,
    reason,
    closing,
    closeResult,
    reading = false,
    writing = 0,
    queuedBytes = 0,
    tail = Promise.resolve(),
    chunk = empty,
    offset = 0,
    readTime = 0,
    partial = false,
    partialWait = 0,
    serverHello,
    peer,
    ready = false,
    earlyBytes = 0;
  const early = [];
  delete mode.psk;
  delete o.encryption;
  const controller = new AbortController(),
    writes = new Set(),
    counts = {
      bytesRead: 0,
      bytesWritten: 0,
      messagesRead: 0,
      messagesWritten: 0,
    };
  let startupTimer;
  const safe = (e) =>
    e instanceof E
      ? e
      : new E(
          closed
            ? (reason?.code ?? "closed")
            : ["deadline", "capacity", "input"].includes(e?.code)
              ? e.code
              : e?.code === "aborted" || e?.code === "closed"
                ? "closed"
                : "transport",
        );
  function close(error = new E("closed")) {
    if (closing) return closing;
    closed = true;
    reason = error;
    let resolve;
    closing = new Promise((r) => (resolve = r));
    clearTimeout(startupTimer);
    lifetime?.removeEventListener("abort", abort);
    chunk = empty;
    offset = 0;
    early.length = 0;
    earlyBytes = 0;
    psk?.fill(0);
    psk = undefined;
    handshake?.close();
    noise?.close();
    for (const cancel of writes) cancel(reason);
    writes.clear();
    controller.abort();
    let settled = false,
      timer;
    const cleanup = Promise.resolve()
      .then(async () => {
        const receipt = await port?.close();
        await tail;
        return receipt;
      })
      .then(
        (r) => {
          settled = true;
          return r ?? { forced: false };
        },
        () => ({ forced: true }),
      );
    void Promise.race([
      cleanup,
      new Promise((r) => {
        timer = setTimeout(() => r({ forced: true }), closeTimeout);
      }),
    ]).then((r) => {
      clearTimeout(timer);
      closeResult = Object.freeze({
        forced: !settled || r.forced === true,
        pendingRequests: !settled || r.forced === true ? 1 : 0,
      });
      resolve(closeResult);
    });
    return closing;
  }
  function abort() {
    void close(new E("closed"));
  }
  lifetime?.addEventListener("abort", abort, { once: true });
  if (lifetime?.aborted) abort();
  startupTimer = closed
    ? undefined
    : setTimeout(() => void close(new E("deadline")), startup);
  const check = () => {
    if (closed) throw reason;
  };
  async function nextChunk() {
    check();
    const remaining = partial ? frameTimeout - partialWait : Infinity,
      wait = Math.min(readTimeout ?? Infinity, remaining);
    if (wait <= 0) {
      await close(new E("deadline"));
      throw reason;
    }
    const abortRead = new AbortController();
    let timer;
    const started = performance.now();
    if (Number.isFinite(wait))
      timer = setTimeout(() => {
        void close(new E("deadline"));
        abortRead.abort();
      }, wait);
    try {
      const packet = await port.read({
        signal: AbortSignal.any([controller.signal, abortRead.signal]),
      });
      check();
      if (
        !(packet.bytes instanceof Uint8Array) ||
        !packet.bytes.length ||
        packet.bytes.length > chunkLimit
      )
        throw new E("capacity");
      chunk = packet.bytes;
      offset = 0;
      readTime = packet.receivedTimeMs;
      if (typeof readTime !== "number" || !Number.isFinite(readTime))
        throw new E("protocol");
      counts.bytesRead += chunk.length;
    } catch (e) {
      if (!closed && partial && e?.code === "closed") throw new E("protocol");
      throw safe(e);
    } finally {
      clearTimeout(timer);
      if (partial) partialWait += performance.now() - started;
    }
  }
  async function byte() {
    if (offset === chunk.length) await nextChunk();
    check();
    return chunk[offset++];
  }
  async function readFrame(handshaking = false) {
    partial = false;
    partialWait = 0;
    const header = [await byte()];
    partial = true;
    let size = 0,
      type = 0;
    if (mode.mode === "noise") {
      if (header[0] !== 1) throw new E("protocol");
      header.push(await byte(), await byte());
      size = header[1] * 256 + header[2];
      if (size > (handshaking ? 128 : maxPayload + 20)) throw new E("capacity");
    } else {
      if (header[0] !== 0) throw new E("protocol");
      for (let which = 0; which < 2; which++) {
        let n = 0,
          shift = 0;
        for (let i = 0; ; i++) {
          const b = await byte();
          header.push(b);
          if (i >= 3) throw new E("protocol");
          n += (b & 127) * 2 ** shift;
          if (!(b & 128)) break;
          if (i === 2) throw new E("protocol");
          shift += 7;
        }
        if (which === 0) {
          size = n;
          if (size > maxPayload) throw new E("capacity");
        } else {
          type = n;
          if (type > 65535) throw new E("protocol");
        }
      }
    }
    const bytes = new Uint8Array(header.length + size);
    bytes.set(header);
    let p = header.length;
    while (p < bytes.length) {
      if (offset === chunk.length) await nextChunk();
      check();
      const take = Math.min(bytes.length - p, chunk.length - offset);
      bytes.set(chunk.subarray(offset, offset + take), p);
      offset += take;
      p += take;
    }
    partial = false;
    partialWait = 0;
    return {
      bytes,
      payload: bytes.subarray(header.length),
      type,
      receivedTimeMs: readTime,
    };
  }
  function enqueue(bytes, application = true) {
    check();
    const size = bytes.length + 23;
    if (writing >= writeLimit || queuedBytes + size > writeBytesLimit)
      return Promise.reject(new E("capacity"));
    writing++;
    queuedBytes += size;
    let resolve,
      reject,
      done = false;
    const result = new Promise((r, j) => {
        resolve = r;
        reject = j;
      }),
      cancel = (e) => {
        if (!done) {
          done = true;
          reject(e);
        }
      };
    writes.add(cancel);
    const task = tail
      .then(async () => {
        check();
        const wire =
          application && mode.mode === "noise"
            ? encodeEsphomeNoiseFrame(noise.encrypt(bytes))
            : bytes;
        const timeout = new AbortController();
        let timer = setTimeout(() => {
          void close(new E("deadline"));
          timeout.abort();
        }, writeTimeout);
        try {
          for (let p = 0; p < wire.length; p += chunkLimit) {
            check();
            await port.write(wire.subarray(p, p + chunkLimit), {
              signal: AbortSignal.any([controller.signal, timeout.signal]),
            });
          }
          check();
          counts.bytesWritten += wire.length;
          if (application) counts.messagesWritten++;
          if (!done) {
            done = true;
            resolve();
          }
        } finally {
          clearTimeout(timer);
        }
      })
      .catch((e) => {
        const error = safe(e);
        cancel(error);
        void close(error);
      })
      .finally(() => {
        writing--;
        queuedBytes -= size;
        writes.delete(cancel);
      });
    tail = task;
    return result;
  }
  function encoded(name, data) {
    if (typeof name !== "string" || !own(esphomeNativeSchemas, name))
      throw new E("input");
    const spec = esphomeNativeSchemas[name],
      id = esphomeNativeMessageId(name);
    if (id === undefined || !["client", "both"].includes(spec.direction))
      throw new E("input");
    if (name === "AuthenticationRequest") throw new E("unsupported");
    const payload = encodeEsphomeProtobuf(name, data, { maxBytes: maxPayload });
    return mode.mode === "noise"
      ? encodeEsphomeNoiseData(id, payload)
      : encodeEsphomePlaintextPacket(id, payload);
  }
  async function send(name, data) {
    check();
    const bytes = encoded(name, data);
    return enqueue(bytes);
  }
  async function receive(handshaking = false) {
    if (counts.messagesRead > 0 && counts.messagesRead % 64 === 0) {
      await new Promise((r) => setImmediate(r));
      check();
    }
    const frame = await readFrame(handshaking);
    check();
    let packet;
    if (mode.mode === "noise") {
      let clear;
      try {
        clear = noise.decrypt(frame.payload);
        packet = decodeEsphomeNoiseData(clear);
      } finally {
        clear?.fill(0);
      }
      if (packet.payload.length > maxPayload) throw new E("capacity");
    } else
      packet = Object.freeze({
        format: "plaintext",
        bytes: frame.bytes,
        payload: frame.payload,
        type: frame.type,
        trailing: empty,
      });
    const event = decodeEsphomeNativePacket(packet, { maxBytes: maxPayload });
    if (
      event.kind === "message" &&
      esphomeNativeSchemas[event.name].direction === "client"
    )
      throw new E("protocol");
    counts.messagesRead++;
    const record = Object.freeze({
      event,
      source,
      receivedTimeMs: frame.receivedTimeMs,
      wireBytes: frame.bytes,
      security: mode.mode,
    });
    if (event.kind === "message" && event.name === "PingRequest")
      await send("PingResponse", {});
    if (event.kind === "message" && event.name === "DisconnectRequest") {
      await send("DisconnectResponse", {});
      await close();
    }
    return record;
  }
  async function expected(name) {
    for (let i = 0; i < 16; i++) {
      const record = await receive();
      check();
      if (record.event.kind === "message" && record.event.name === name)
        return record;
      const retained =
        record.wireBytes.length +
        (record.event.kind === "message"
          ? record.event.message.retainedBytes
          : record.event.packet.bytes.length) +
        512;
      if (early.length >= 16 || earlyBytes + retained > 65536)
        throw new E("capacity");
      early.push({ record, retained });
      earlyBytes += retained;
    }
    throw new E("capacity");
  }
  try {
    const { openTcpPort } = await import("../../transports/network/tcp-port.mjs");
    check();
    port = openTcpPort({
      host: o.host,
      port: portNumber,
      signal: controller.signal,
      timeoutMs: Math.max(startup, writeTimeout),
      readTimeoutMs: null,
      closeTimeoutMs: closeTimeout,
      maxPacketBytes: chunkLimit,
      maxBufferedBytes: bufferLimit,
    });
    await port.ready;
    check();
    if (mode.mode === "noise") {
      const { createNoiseInitiator } = await import("./noise.mjs");
      check();
      handshake = createNoiseInitiator(psk);
      psk.fill(0);
      psk = undefined;
      await enqueue(encodeEsphomeNoiseFrame(empty), false);
      const initial = await readFrame(true);
      serverHello = hello(initial.payload, expectedName, expectedMac);
      const first = handshake.start(),
        body = new Uint8Array(first.length + 1);
      body.set(first, 1);
      await enqueue(encodeEsphomeNoiseFrame(body), false);
      const answer = await readFrame(true);
      if (answer.payload[0] !== 0) throw new E("authentication");
      noise = handshake.finish(answer.payload.subarray(1));
    }
    await send("HelloRequest", {
      client_info: clientInfo,
      api_version_major: 1,
      api_version_minor: 19,
    });
    const helloReply = await expected("HelloResponse"),
      helloData = helloReply.event.message.data;
    if (helloData.api_version_major !== 1) throw new E("unsupported");
    if (typeof helloData.name !== "string") throw new E("identity");
    text(helloData.name, 31);
    if (
      (expectedName !== undefined && helloData.name !== expectedName) ||
      (serverHello && helloData.name !== serverHello.name)
    )
      throw new E("identity");
    await send("DeviceInfoRequest", {});
    const infoReply = await expected("DeviceInfoResponse"),
      info = infoReply.event.message.data;
    if (info.name !== helloData.name || typeof info.mac_address !== "string")
      throw new E("identity");
    const address = mac(info.mac_address);
    if (
      (expectedMac !== undefined && address !== expectedMac) ||
      (serverHello && address !== mac(serverHello.macAddress))
    )
      throw new E("identity");
    peer = Object.freeze({
      security: mode.mode,
      authenticated: mode.mode === "noise",
      name: info.name,
      macAddress: info.mac_address,
      serverHello,
      hello: helloReply,
      deviceInfo: infoReply,
    });
    check();
    ready = true;
    clearTimeout(startupTimer);
  } catch (e) {
    const error = safe(e),
      receipt = await close(error);
    Object.defineProperty(error, "closeResult", { value: receipt });
    throw error;
  }
  const messages = Object.freeze({
    [Symbol.asyncIterator]() {
      return this;
    },
    async next() {
      if (reading) throw new E("input");
      if (closed) return { done: true, value: undefined };
      reading = true;
      try {
        if (early.length) {
          const first = early.shift();
          earlyBytes -= first.retained;
          return { done: false, value: first.record };
        }
        return { done: false, value: await receive() };
      } catch (e) {
        const error = safe(e);
        await close(error);
        throw error;
      } finally {
        reading = false;
      }
    },
    async return() {
      await close();
      return { done: true, value: undefined };
    },
  });
  return Object.freeze({
    api: Object.freeze({ port }),
    source,
    peer,
    messages,
    get closed() {
      return closed || port.closed;
    },
    get closeResult() {
      return closeResult;
    },
    send,
    close: () => close(),
    stats() {
      return Object.freeze({
        ...counts,
        closed: closed || port.closed,
        ready,
        reading,
        pendingWrites: writing,
        pendingWriteBytes: queuedBytes,
        retainedChunkBytes: chunk.length - offset,
        partialFrame: partial,
        startupBufferedMessages: early.length,
        startupBufferedBytes: earlyBytes,
      });
    },
  });
}

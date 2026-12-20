import { neonInteger } from "./codec.js";
import {
  NeonError,
  type NeonConnectedSensor,
  type NeonStreamPort,
  type NeonSensorName,
} from "./models.js";
import { parseNeonSdp } from "./sdp.js";
import {
  createNeonRtspInterleavedDecoder,
  type NeonRtspInterleavedOptions,
  type NeonRtspInterleavedRecord,
} from "./rtsp-interleaved.js";

/** Standard browser/Node WebSocket surface. Factory must return a fresh connecting socket,never a shared/open one. */
export interface NeonStreamSocket {
  readonly readyState: number;
  readonly url: string;
  readonly protocol: string;
  readonly bufferedAmount: number;
  binaryType: string;
  send(bytes: Uint8Array<ArrayBuffer>): void;
  close(code?: number, reason?: string): void;
  addEventListener(type: string, listener: EventListener): void;
  removeEventListener(type: string, listener: EventListener): void;
}
export interface NeonWebSocketStreamOptions extends NeonRtspInterleavedOptions {
  /** Exact selected sensor hostname/IP pin. Browser code never resolves a DNS alias to an advertised IP. */ readonly host: string;
  /** Defaultfalse,matching the public monitor. Explicit TLS has no plaintext fallback. A wss sensor requires true. */ readonly secure?: boolean;
  readonly socketFactory?: (
    url: string,
    protocol: "binary",
  ) => NeonStreamSocket;
  readonly payloadType?: number;
  /** Whole startup and each internal RTSP operation,default10s,max120s. */ readonly timeoutMs?: number;
  /** Total TEARDOWN plus native socket-close budget,default2s,max30s. */ readonly closeTimeoutMs?: number;
  /** Whole incomplete-record age,default10s,max120s;fragments never renew it. */ readonly partialTimeoutMs?: number;
  /** Default128,max4096 retained media packets. */ readonly maxQueuedPackets?: number;
  /** Default1MiB,max64MiB packet retention,including128bytes allowance plus4framing bytes per packet. */ readonly maxQueuedBytes?: number;
  /** Default64KiB,max1MiB socket bufferedAmount plus a new outgoing request. */ readonly maxSendBytes?: number;
  /** Defaulttrue. OPTIONS at half the negotiated session timeout,capped30s;no overlapping requests/retry. */ readonly keepAlive?: boolean;
}
export interface NeonWebSocketStreamPort extends NeonStreamPort {
  stats(): {
    readonly queuedPackets: number;
    readonly queuedBytes: number;
    readonly bufferedInputBytes: number;
    readonly completedRecords: number;
    readonly requests: number;
    readonly stopping: boolean;
  };
}
const ownedSockets = new WeakSet<object>();
function hostName(input: string) {
  if (
    typeof input !== "string" ||
    !input ||
    input.length > 255 ||
    /[\s/\\?#@%]/.test(input)
  )
    throw new NeonError("input");
  let url: URL;
  try {
    url = new URL(
      "http://" +
        (input.includes(":") && !input.startsWith("[")
          ? "[" + input + "]"
          : input) +
        "/",
    );
  } catch {
    throw new NeonError("input");
  }
  if (url.port || url.username || url.password || url.pathname !== "/")
    throw new NeonError("input");
  return url.hostname;
}
type Response = Extract<NeonRtspInterleavedRecord, { kind: "response" }>;
type Packet = Awaited<ReturnType<NeonStreamPort["read"]>>;
/** Browser-native/Node-host WebSocket→RTSP1/interleaved RTP source for the existing Neon common handle.
 * Explicit selected host and WEBSOCKET sensor;no discovery,Axis token fallback,auto reconnect,SDK or decoder install.
 * Construct in an acquisition/module worker. Incoming WebSocket arrival cannot be paused:bounded overflow fails visibly.
 */
export function createNeonWebSocketStreamFactory(
  input: NeonWebSocketStreamOptions,
) {
  const options = { ...input },
    host = hostName(options.host),
    secure = options.secure ?? false,
    timeout = neonInteger(options.timeoutMs ?? 10000, 1, 120000),
    closeTimeout = neonInteger(options.closeTimeoutMs ?? 2000, 1, 30000),
    partialTimeout = neonInteger(options.partialTimeoutMs ?? 10000, 1, 120000),
    maxPackets = neonInteger(options.maxQueuedPackets ?? 128, 1, 4096),
    maxBytes = neonInteger(
      options.maxQueuedBytes ?? 1024 ** 2,
      1024,
      64 * 1024 ** 2,
    ),
    maxSend = neonInteger(options.maxSendBytes ?? 65536, 128, 1024 ** 2);
  if (
    typeof secure !== "boolean" ||
    (options.keepAlive !== undefined &&
      typeof options.keepAlive !== "boolean") ||
    (options.socketFactory !== undefined &&
      typeof options.socketFactory !== "function")
  )
    throw new NeonError("input");
  if (options.payloadType !== undefined)
    neonInteger(options.payloadType, 0, 127);
  // Validate parser options at construction without creating a socket or retaining scratch buffers.
  createNeonRtspInterleavedDecoder(options).close();
  return async function open(
    selected: NeonConnectedSensor,
    signal: AbortSignal,
  ): Promise<NeonWebSocketStreamPort> {
    if (signal?.aborted) throw new NeonError("aborted");
    const sensor = { ...selected };
    if (
      !sensor.connected ||
      sensor.conn_type !== "WEBSOCKET" ||
      !["rtsp", "ws", "wss"].includes(sensor.protocol) ||
      !["gaze", "world", "eyes", "imu", "eye_events", "audio"].includes(
        sensor.sensor,
      ) ||
      typeof sensor.params !== "string" ||
      sensor.params.length > 4096 ||
      /[\x00-\x20\x7f#\\]/.test(sensor.params)
    )
      throw new NeonError("input");
    if (hostName(sensor.ip) !== host || (sensor.protocol === "wss" && !secure))
      throw new NeonError("ownership");
    neonInteger(sensor.port, 1, 65535);
    const authority = host + ":" + sensor.port,
      wsUrl = new URL((secure ? "wss://" : "ws://") + authority + "/").href,
      uri = new URL(
        "rtsp://" +
          authority +
          "/" +
          (sensor.params ? "?" + sensor.params : ""),
      ).href,
      parser = createNeonRtspInterleavedDecoder(options),
      queue: (Packet | undefined)[] = [];
    let socket: NeonStreamSocket;
    try {
      if (!options.socketFactory && typeof globalThis.WebSocket !== "function")
        throw new NeonError("unsupported");
      socket = options.socketFactory
        ? options.socketFactory(wsUrl, "binary")
        : new WebSocket(wsUrl, "binary");
    } catch (error) {
      parser.close();
      throw error instanceof NeonError ? error : new NeonError("transport");
    }
    if (
      !socket ||
      typeof socket.send !== "function" ||
      typeof socket.close !== "function" ||
      typeof socket.addEventListener !== "function" ||
      typeof socket.removeEventListener !== "function" ||
      ownedSockets.has(socket) ||
      socket.readyState !== 0
    )
      throw new NeonError("ownership");
    ownedSockets.add(socket);
    let closed = false,
      stopping = false,
      reason = new NeonError("closed"),
      reading = false,
      queueHead = 0,
      queuedBytes = 0,
      cseq = 0,
      session: string | undefined,
      channels: readonly [number, number] | undefined,
      stage: "startup" | "play" = "startup",
      closing: Promise<{ forced: boolean }> | undefined,
      keepalive: ReturnType<typeof setInterval> | undefined,
      partialTimer: ReturnType<typeof setTimeout> | undefined,
      nativeTimer: ReturnType<typeof setTimeout> | undefined,
      wait: ((value: Packet) => void) | undefined,
      waitError: ((error: NeonError) => void) | undefined,
      pending:
        | {
            sequence: number;
            resolve: (value: Response) => void;
            reject: (error: NeonError) => void;
            timer: ReturnType<typeof setTimeout>;
            settled: Promise<void>;
          }
        | undefined;
    let readyResolve: () => void = () => {},
      readyReject: (error: NeonError) => void = () => {},
      closedResolve: (value: boolean) => void = () => {};
    const ready = new Promise<void>((resolve, reject) => {
        readyResolve = resolve;
        readyReject = reject;
      }),
      nativeClosed = new Promise<boolean>((resolve) => {
        closedResolve = resolve;
      });
    void ready.catch(() => {});
    const setupTimer = setTimeout(
        () => fail(new NeonError("deadline")),
        timeout,
      ),
      abort = () => fail(new NeonError("aborted"));
    function detach() {
      socket.removeEventListener("open", onOpen);
      socket.removeEventListener("message", onMessage);
      socket.removeEventListener("error", onError);
    }
    function confirmNative(value: boolean) {
      clearTimeout(nativeTimer);
      socket.removeEventListener("close", onClose);
      if (value) ownedSockets.delete(socket);
      closedResolve(value);
    }
    function stopReads() {
      waitError?.(reason);
      wait = waitError = undefined;
      queue.length = 0;
      queueHead = queuedBytes = 0;
    }
    function cleanup(error = reason) {
      if (closed) return;
      closed = true;
      reason = error;
      stopping = true;
      clearTimeout(setupTimer);
      clearTimeout(partialTimer);
      clearInterval(keepalive);
      signal?.removeEventListener("abort", abort);
      readyReject(error);
      if (pending) {
        clearTimeout(pending.timer);
        pending.reject(error);
        pending = undefined;
      }
      stopReads();
      parser.close();
      detach();
      try {
        socket.close(1000, "health-codec");
      } catch {}
      if (socket.readyState === 3) confirmNative(true);
      else
        nativeTimer = setTimeout(
          () => confirmNative(socket.readyState === 3),
          closeTimeout,
        );
    }
    function fail(error: unknown) {
      cleanup(error instanceof NeonError ? error : new NeonError("transport"));
    }
    function onOpen() {
      if (closed) return;
      if (
        socket.url !== wsUrl ||
        socket.protocol !== "binary" ||
        socket.readyState !== 1
      ) {
        fail(new NeonError("ownership"));
        return;
      }
      readyResolve();
    }
    function onError() {
      fail(new NeonError("transport"));
    }
    function onClose() {
      confirmNative(true);
      if (!closed)
        fail(new NeonError(parser.stats().partial ? "format" : "closed"));
    }
    function checkedSession(header: string) {
      const [id, ...parts] = header.split(";").map((s) => s.trim());
      if (!id || id.length > 256 || !/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(id))
        throw new NeonError("format");
      let seconds = 60;
      const seen = new Set<string>();
      for (const field of parts) {
        const m = /^([A-Za-z][A-Za-z0-9_-]*)=([\x21-\x7e]+)$/.exec(field);
        if (!m || seen.has(m[1].toLowerCase())) throw new NeonError("format");
        seen.add(m[1].toLowerCase());
        if (m[1].toLowerCase() === "timeout") {
          if (
            !/^[0-9]+$/.test(m[2]) ||
            Number(m[2]) < 1 ||
            Number(m[2]) > 86400
          )
            throw new NeonError("format");
          seconds = Number(m[2]);
        }
      }
      return { id, seconds };
    }
    function accept(record: NeonRtspInterleavedRecord) {
      if (record.kind === "response") {
        if (
          !pending ||
          !/^[0-9]+$/.test(record.headers.cseq ?? "") ||
          Number(record.headers.cseq) !== pending.sequence
        )
          throw new NeonError("format");
        if (
          session &&
          record.headers.session &&
          checkedSession(record.headers.session).id !== session
        )
          throw new NeonError("ownership");
        const request = pending;
        pending = undefined;
        clearTimeout(request.timer);
        if (record.status !== 200) {
          const error = new NeonError("upstream", record.status);
          request.reject(error);
          throw error;
        }
        request.resolve(record);
        return;
      }
      if (stage !== "play" || !channels) throw new NeonError("format");
      const kind =
        record.channel === channels[0]
          ? "rtp"
          : record.channel === channels[1]
            ? "rtcp"
            : undefined;
      if (!kind) throw new NeonError("ownership");
      if (stopping) return;
      const packet: Packet = {
        kind,
        bytes: record.bytes,
        receivedTimeMs: Date.now(),
      };
      if (wait) {
        const resolve = wait;
        wait = waitError = undefined;
        resolve(packet);
        return;
      }
      const charge = record.bytes.length + 132;
      if (
        queue.length - queueHead >= maxPackets ||
        queuedBytes + charge > maxBytes
      )
        throw new NeonError("capacity");
      queue.push(packet);
      queuedBytes += charge;
    }
    const onMessage: EventListener = (event) => {
      if (closed) return;
      try {
        if (socket.url !== wsUrl) throw new NeonError("ownership");
        const bytes = (event as MessageEvent).data;
        if (!(bytes instanceof ArrayBuffer)) throw new NeonError("format");
        const before = parser.stats().completedRecords;
        for (const record of parser.push(new Uint8Array(bytes))) {
          if (closed) break;
          accept(record);
        }
        const stats = parser.stats();
        if (!stats.partial) {
          clearTimeout(partialTimer);
          partialTimer = undefined;
        } else if (!partialTimer || stats.completedRecords !== before) {
          clearTimeout(partialTimer);
          partialTimer = setTimeout(
            () => fail(new NeonError("deadline")),
            partialTimeout,
          );
        }
      } catch (error) {
        fail(error);
      }
    };
    function request(
      method: "OPTIONS" | "DESCRIBE" | "SETUP" | "PLAY" | "TEARDOWN",
      target = uri,
      fields: Record<string, string> = {},
      budget = timeout,
    ): Promise<Response> {
      if (closed) return Promise.reject(reason);
      if (pending) return Promise.reject(new NeonError("busy"));
      const sequence = ++cseq;
      if (!Number.isSafeInteger(sequence))
        return Promise.reject(new NeonError("capacity"));
      let resolve!: (value: Response) => void,
        reject!: (error: NeonError) => void;
      const response = new Promise<Response>((r, j) => {
        resolve = r;
        reject = j;
      });
      const timer = setTimeout(() => fail(new NeonError("deadline")), budget);
      pending = {
        sequence,
        resolve,
        reject,
        timer,
        settled: response.then(
          () => {},
          () => {},
        ),
      };
      try {
        const values = {
            CSeq: String(sequence),
            ...(session ? { Session: session } : {}),
            ...fields,
          },
          bytes = new TextEncoder().encode(
            `${method} ${target} RTSP/1.0\r\n` +
              Object.entries(values)
                .map(([k, v]) => `${k}: ${v}\r\n`)
                .join("") +
              "\r\n",
          );
        if (
          !Number.isSafeInteger(socket.bufferedAmount) ||
          socket.bufferedAmount < 0 ||
          socket.bufferedAmount + bytes.length > maxSend
        )
          throw new NeonError("capacity");
        socket.send(bytes);
      } catch (error) {
        fail(error);
      }
      return response;
    }
    function targetUri(value: string, base: string) {
      let url: URL;
      try {
        url = new URL(value, base);
      } catch {
        throw new NeonError("format");
      }
      if (
        url.protocol !== "rtsp:" ||
        url.hostname !== host ||
        Number(url.port || 554) !== sensor.port ||
        url.username ||
        url.password ||
        url.hash ||
        /[\x00-\x20\x7f\\]/.test(value)
      )
        throw new NeonError("ownership");
      return url.href;
    }
    async function bound<T>(promise: Promise<T>, ms: number): Promise<T> {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        return await Promise.race([
          promise,
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new NeonError("deadline")), ms);
          }),
        ]);
      } finally {
        clearTimeout(timer);
      }
    }
    try {
      socket.binaryType = "arraybuffer";
      socket.addEventListener("open", onOpen);
      socket.addEventListener("error", onError);
      socket.addEventListener("close", onClose);
      socket.addEventListener("message", onMessage);
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) abort();
      await ready;
      if (closed) throw reason;
      await request("OPTIONS");
      if (closed) throw reason;
      const description = await request("DESCRIBE", uri, {
        Accept: "application/sdp",
      });
      if (closed) throw reason;
      if (
        !/^application\/sdp(?:\s*;.*)?$/i.test(
          description.headers["content-type"] ?? "",
        )
      )
        throw new NeonError("format");
      const sdp = new TextDecoder("utf-8", { fatal: true }).decode(
          description.body,
        ),
        selection = parseNeonSdp(
          sdp,
          sensor.sensor as NeonSensorName,
          options.payloadType,
        ),
        base = description.headers["content-base"]
          ? targetUri(description.headers["content-base"], uri)
          : uri,
        control =
          selection.control && selection.control !== "*"
            ? targetUri(selection.control, base)
            : uri,
        aggregate =
          selection.sessionControl && selection.sessionControl !== "*"
            ? targetUri(selection.sessionControl, base)
            : uri,
        setup = await request("SETUP", control, {
          Transport: "RTP/AVP/TCP;unicast;interleaved=0-1",
        }),
        fields = (setup.headers.transport ?? "")
          .split(";")
          .map((v) => v.trim()),
        transport = fields.shift();
      if (closed) throw reason;
      if (transport?.toUpperCase() !== "RTP/AVP/TCP")
        throw new NeonError("unsupported");
      const attributes = new Map<string, string>();
      for (const field of fields) {
        const m = /^([A-Za-z][A-Za-z0-9_-]*)(?:=([\x21-\x7e]+))?$/.exec(field);
        if (!m || attributes.has(m[1].toLowerCase()))
          throw new NeonError("format");
        attributes.set(m[1].toLowerCase(), m[2] ?? "");
      }
      if (
        !attributes.has("unicast") ||
        attributes.has("multicast") ||
        attributes.has("client_port") ||
        attributes.has("server_port")
      )
        throw new NeonError("unsupported");
      const selectedChannels = attributes.get("interleaved");
      if (
        attributes.has("mode") &&
        !["PLAY", '"PLAY"'].includes(attributes.get("mode")!.toUpperCase())
      )
        throw new NeonError("unsupported");
      if (selectedChannels !== undefined) {
        const match = /^([0-9]+)-([0-9]+)$/.exec(selectedChannels);
        if (!match) throw new NeonError("format");
        const pair = [Number(match[1]), Number(match[2])] as const;
        if (pair.some((n) => n > 255) || pair[0] === pair[1])
          throw new NeonError("format");
        channels = pair;
      } else channels = [0, 1]; // Some current servers omit the echoed pair;the explicit requested channels still bind the stream.
      if (!setup.headers.session) throw new NeonError("format");
      const negotiated = checkedSession(setup.headers.session);
      session = negotiated.id;
      stage = "play";
      await request("PLAY", aggregate, { Range: "npt=0.000-" });
      if (closed) throw reason;
      clearTimeout(setupTimer);
      if (options.keepAlive !== false)
        keepalive = setInterval(
          () => {
            if (!closed && !stopping && !pending)
              void request("OPTIONS", aggregate).catch(fail);
          },
          Math.min(30000, negotiated.seconds * 500),
        );
      return Object.freeze({
        descriptor: Object.freeze({ ...selection.descriptor }),
        get closed() {
          return closed;
        },
        async read() {
          if (reading) throw new NeonError("busy");
          if (closed || stopping) throw reason;
          reading = true;
          try {
            if (queueHead < queue.length) {
              const packet = queue[queueHead]!;
              queue[queueHead++] = undefined;
              queuedBytes -= packet.bytes.length + 132;
              if (queueHead === queue.length) {
                queue.length = queueHead = 0;
              } else if (queueHead >= 1024 && queueHead > queue.length / 2) {
                queue.splice(0, queueHead);
                queueHead = 0;
              }
              return packet;
            }
            return await new Promise<Packet>((resolve, reject) => {
              wait = resolve;
              waitError = reject;
            });
          } finally {
            reading = false;
          }
        },
        close() {
          if (closing) return closing;
          stopping = true;
          clearInterval(keepalive);
          stopReads();
          closing = (async () => {
            const started = performance.now();
            let confirmed = false;
            try {
              if (!closed) {
                if (pending) await bound(pending.settled, closeTimeout);
                if (!closed) {
                  const remaining = Math.max(
                    1,
                    closeTimeout - (performance.now() - started),
                  );
                  await bound(
                    request("TEARDOWN", aggregate, {}, remaining),
                    remaining,
                  );
                  confirmed = true;
                }
              }
            } catch {
            } finally {
              cleanup();
            }
            let native = false;
            try {
              native = await bound(
                nativeClosed,
                Math.max(1, closeTimeout - (performance.now() - started)),
              );
            } catch {
              confirmNative(socket.readyState === 3);
            }
            return { forced: !confirmed || !native };
          })();
          return closing;
        },
        stats: () => ({
          queuedPackets: queue.length - queueHead,
          queuedBytes,
          bufferedInputBytes: parser.stats().bufferedBytes,
          completedRecords: parser.stats().completedRecords,
          requests: cseq,
          stopping,
        }),
      });
    } catch (error) {
      fail(error);
      throw error instanceof NeonError ? error : new NeonError("transport");
    }
  };
}

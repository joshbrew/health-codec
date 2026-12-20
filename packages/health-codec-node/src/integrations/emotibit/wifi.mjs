import { createSocket } from "node:dgram";
import { createServer } from "node:net";
import { performance } from "node:perf_hooks";
import {
  EmotiBitError,
  decodeEmotiBitDatagram,
  decodeEmotiBitControl,
  encodeEmotiBitHostPacket,
  emotiBitHello,
  emotiBitPong,
  emotiBitPowerTags,
  emotiBitDevice,
} from "health-codec/local/emotibit";
const leases = new Set(),
  integer = (v, min, max) => {
    if (!Number.isSafeInteger(v) || v < min || v > max)
      throw new EmotiBitError("input");
    return v;
  };
const ip = (v) => {
  if (typeof v !== "string" || !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(v))
    throw new EmotiBitError("input");
  const a = v.split(".");
  if (
    a.some((s) => String(Number(s)) !== s || Number(s) > 255) ||
    v === "0.0.0.0" ||
    v === "255.255.255.255" ||
    Number(a[0]) >= 224
  )
    throw new EmotiBitError("input");
  return v;
};
function deferred() {
  let resolve, reject;
  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });
  void promise.catch(() => {});
  return { promise, resolve, reject };
}
/** Three-channel owned native Wi-Fi session. Socket callbacks service keepalive/time requests;data reads remain bounded and demand-driven. Run in the existing module worker for UI isolation. */
export function openEmotiBitWifi(input) {
  const o = { ...input, device: { ...input.device } },
    local = ip(o.localAddress),
    remote = ip(o.device.address),
    advertisingPort = integer(o.device.advertisingPort ?? 3131, 1, 65535),
    key = remote + ":" + advertisingPort;
  if (
    typeof o.device.deviceId !== "string" ||
    !o.device.deviceId.trim() ||
    o.device.deviceId.length > 128 ||
    /[\x00-\x1f,]/.test(o.device.deviceId) ||
    (typeof o.timeSource !== "undefined" &&
      typeof o.timeSource !== "function") ||
    !["normal", "unchanged"].includes(o.startupMode ?? "normal")
  )
    throw new EmotiBitError("input");
  const timeout = integer(o.timeoutMs ?? 5000, 1, 300000),
    closeTimeout = integer(o.closeTimeoutMs ?? 2000, 1, 30000),
    pingInterval = integer(o.pingIntervalMs ?? 500, 20, 2000),
    heartbeat = integer(
      o.heartbeatTimeoutMs ?? 3000,
      pingInterval * 2 + 1,
      9000,
    ),
    retryInterval = integer(o.retryIntervalMs ?? 250, 20, 2000),
    timeBudget = integer(o.timeReplyTimeoutMs ?? 75, 1, 95),
    maxDatagrams = integer(o.maxBufferedDatagrams ?? 256, 1, 4096),
    maxBytes = integer(o.maxBufferedBytes ?? 1048576, 32, 16777216),
    maxDatagram = integer(o.maxDatagramBytes ?? 65507, 32, 65507),
    maxPackets = integer(o.maxPacketsPerDatagram ?? 256, 1, 4096),
    maxControl = integer(o.maxControlMessages ?? 64, 1, 4096),
    maxControlBytes = integer(o.maxControlBytes ?? 262144, 32, 16777216),
    requestedDataPort = integer(o.dataPort ?? 0, 0, 65535),
    requestedControlPort = integer(o.controlPort ?? 0, 0, 65535);
  if (o.signal?.aborted) throw new EmotiBitError("aborted");
  if (leases.has(key)) throw new EmotiBitError("ownership");
  leases.add(key);
  const life = new AbortController(),
    advertising = createSocket("udp4"),
    data = createSocket("udp4"),
    server = createServer(),
    readyState = deferred(),
    helloState = deferred(),
    pairedState = deferred(),
    inFlight = new Set(),
    cancels = new Set(),
    nativeClosed = [],
    startupResources = [];
  let closed = false,
    closing,
    terminal = new EmotiBitError("closed"),
    phase = "opening",
    control,
    hello,
    pong,
    dataPort,
    controlPort,
    owned = false,
    controlWriting = false,
    reading = false,
    pendingRead,
    received = 0,
    delivered = 0,
    rejectedPeers = 0,
    bufferedBytes = 0,
    pings = 0,
    connectAttempts = 0,
    timeRequests = 0,
    coalesced = 0,
    advSequence = 0,
    controlSequence = 0,
    dataSequence = 0,
    recording = false,
    controlBytes = 0,
    lastPong = 0,
    lastAdvertisingSent,
    startupTimer,
    retryTimer,
    pingTimer,
    retryGeneration = 0;
  const queue = [],
    controlQueue = [],
    timeJobs = new Map();
  let assembly = new Uint8Array(65507),
    assemblySize = 0;
  const normalize = (e) =>
    e instanceof EmotiBitError ? e : new EmotiBitError("transport");
  const track = (p) => {
    inFlight.add(p);
    void p.finally(() => inFlight.delete(p)).catch(() => {});
    return p;
  };
  function watch(resource) {
    const state = deferred();
    nativeClosed.push(state.promise);
    resource.once("close", () => state.resolve());
    return state;
  }
  watch(advertising);
  watch(data);
  watch(server);
  const check = () => {
    if (closed || o.signal?.aborted) throw terminal;
  };
  function guard(p, ms = timeout) {
    return new Promise((resolve, reject) => {
      let done = false;
      const deadline = performance.now() + ms,
        finish = (e, v) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          cancels.delete(cancel);
          e ? reject(e) : resolve(v);
        },
        cancel = (e) => finish(e),
        expired = () => {
          const e = new EmotiBitError("deadline");
          finish(e);
          void close(e);
        },
        timer = setTimeout(expired, ms);
      cancels.add(cancel);
      Promise.resolve(p).then(
        (v) => {
          if (closed) finish(terminal);
          else if (performance.now() >= deadline) expired();
          else finish(undefined, v);
        },
        (e) => finish(normalize(e)),
      );
    });
  }
  const stamp = () => Math.floor(performance.now()) % 4294967296;
  const encode = (tag, payload, channel = "control") =>
    encodeEmotiBitHostPacket(
      tag,
      channel === "advertising"
        ? advSequence++ % 65536
        : channel === "data"
          ? dataSequence++ % 65536
          : controlSequence++ % 65536,
      stamp(),
      payload,
    );
  function udpWrite(socket, bytes, port) {
    check();
    return track(
      new Promise((resolve, reject) => {
        socket.send(bytes, port, remote, (e) =>
          e ? reject(new EmotiBitError("transport")) : resolve(),
        );
      }),
    );
  }
  async function advertisingWrite(tag, payload = []) {
    const bytes = encode(tag, payload, "advertising");
    lastAdvertisingSent = bytes;
    await guard(udpWrite(advertising, bytes, advertisingPort));
  }
  async function tcpWrite(tag, payload = []) {
    check();
    if (!owned || !control || control.destroyed)
      throw new EmotiBitError("ownership");
    if (controlWriting) throw new EmotiBitError("busy");
    const bytes = encode(tag, payload);
    controlWriting = true;
    try {
      await guard(
        track(
          new Promise((resolve, reject) =>
            control.write(bytes, (e) =>
              e ? reject(new EmotiBitError("transport")) : resolve(),
            ),
          ),
        ),
      );
      return { data: { tag, written: true, acknowledged: false }, raw: bytes };
    } catch (e) {
      void close(normalize(e));
      throw normalize(e);
    } finally {
      controlWriting = false;
    }
  }
  function close(error) {
    if (closing) return closing;
    const normal = !error || error.code === "aborted";
    closed = true;
    phase = "closed";
    terminal = error ?? terminal;
    retryGeneration++;
    clearTimeout(startupTimer);
    clearTimeout(retryTimer);
    clearTimeout(pingTimer);
    o.signal?.removeEventListener("abort", aborted);
    readyState.reject(terminal);
    helloState.reject(terminal);
    pairedState.reject(terminal);
    for (const cancel of [...cancels]) cancel(terminal);
    pendingRead?.reject(terminal);
    pendingRead = undefined;
    const discardedDatagrams = queue.length,
      discardedBytes = bufferedBytes + controlBytes + assemblySize;
    queue.length = 0;
    controlQueue.length = 0;
    bufferedBytes = 0;
    controlBytes = 0;
    assembly.fill(0);
    assemblySize = 0;
    timeJobs.clear();
    let disconnectSent = false;
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          if (!forced) leases.delete(key);
          resolve({
            forced,
            disconnectSent,
            nativeAcquisitionStopped: false,
            recordingMayContinue: true,
            recordingRequested: recording,
            discardedDatagrams,
            discardedBytes,
          });
        },
        timer = setTimeout(() => finish(true), closeTimeout);
      Promise.resolve()
        .then(async () => {
          // Never interleave an uncertain control write or send ED to an unconfirmed session.
          if (
            normal &&
            owned &&
            control &&
            !control.destroyed &&
            !controlWriting
          ) {
            const bytes = encode("ED", []);
            await new Promise((resolveWrite) => {
              let settled = false;
              const end = () => {
                  if (settled) return;
                  settled = true;
                  clearTimeout(t);
                  resolveWrite();
                },
                t = setTimeout(end, Math.max(1, Math.floor(closeTimeout / 3)));
              track(
                new Promise((r) =>
                  control.write(bytes, (e) => {
                    if (!e) disconnectSent = true;
                    r();
                    end();
                  }),
                ),
              );
            });
          }
          control?.destroy();
          try {
            server.close();
          } catch {}
          for (const socket of [advertising, data])
            try {
              socket.close();
            } catch {}
          await Promise.allSettled([
            ...startupResources,
            ...nativeClosed,
            ...inFlight,
          ]);
          finish(false);
        })
        .catch(() => finish(true));
    });
    life.abort();
    return closing;
  }
  const aborted = () => {
    void close(new EmotiBitError("aborted"));
  };
  o.signal?.addEventListener("abort", aborted, { once: true });
  for (const resource of [advertising, data, server])
    resource.on("error", () => {
      void close(new EmotiBitError("transport"));
    });
  const fail = (e) => {
    void close(normalize(e));
  };
  const tick = async () => {
    try {
      check();
      if (performance.now() - lastPong >= heartbeat)
        throw new EmotiBitError("deadline");
      await advertisingWrite("PN", ["DP", String(dataPort)]);
      pings++;
      if (!closed) pingTimer = setTimeout(tick, pingInterval);
    } catch (e) {
      fail(e);
    }
  };
  const maybePaired = () => {
    if (pong && control && !closed) {
      owned = true;
      lastPong = performance.now();
      pairedState.resolve();
    }
  };
  advertising.on("message", (bytes, peer) => {
    if (closed) return;
    if (peer.address !== remote || peer.port !== advertisingPort) {
      rejectedPeers++;
      return;
    }
    try {
      if (bytes.length > 4096) throw new EmotiBitError("capacity");
      const packets = decodeEmotiBitDatagram(new Uint8Array(bytes), {
        maxDatagramBytes: 4096,
        maxPacketsPerDatagram: 8,
      });
      for (const packet of packets) {
        if (packet.header.typeTag === "HH" && phase === "hello") {
          const h = emotiBitHello(packet);
          if (h.deviceId !== o.device.deviceId)
            throw new EmotiBitError("ownership");
          if (!h.available) throw new EmotiBitError("busy");
          hello = h;
          helloState.resolve();
        } else if (
          packet.header.typeTag === "PO" &&
          (phase === "connecting" || phase === "ready")
        ) {
          const p = emotiBitPong(packet);
          if (p.dataPort !== dataPort) throw new EmotiBitError("ownership");
          pong = p;
          lastPong = performance.now();
          maybePaired();
        }
      }
    } catch (e) {
      fail(e);
    }
  });
  server.on("connection", (socket) => {
    socket.on("error", () => {
      if (socket === control && !closed) fail(new EmotiBitError("transport"));
    });
    if (
      closed ||
      phase !== "connecting" ||
      !connectAttempts ||
      socket.remoteAddress !== remote ||
      control
    ) {
      rejectedPeers++;
      socket.destroy();
      return;
    }
    control = socket;
    watch(socket);
    socket.setNoDelay(true);
    maybePaired();
    socket.on("end", () => {
      if (!closed) fail(new EmotiBitError("closed"));
    });
    socket.on("close", () => {
      if (!closed) fail(new EmotiBitError("closed"));
    });
    socket.on("data", (bytes) => {
      if (closed) return;
      try {
        for (const byte of bytes) {
          if (assemblySize === assembly.length)
            throw new EmotiBitError("capacity");
          assembly[assemblySize++] = byte;
          if (byte === 10) {
            const packet = decodeEmotiBitControl(
              assembly.subarray(0, assemblySize),
            );
            assemblySize = 0;
            if (
              controlQueue.length >= maxControl ||
              controlBytes + packet.raw.length > maxControlBytes
            )
              throw new EmotiBitError("capacity");
            controlQueue.push(packet);
            controlBytes += packet.raw.length;
          }
        }
      } catch (e) {
        fail(e);
      }
    });
    // Stop accepting other clients without awaiting the server's active connection close.
    server.close();
  });
  async function replyTime(packet) {
    const tokens =
      packet.tokens.at(-1) === "" ? packet.tokens.slice(0, -1) : packet.tokens;
    if (
      packet.header.protocolVersion !== 1 ||
      packet.truncated ||
      tokens.length !== packet.header.dataLength ||
      tokens.length > 16
    )
      throw new EmotiBitError("format");
    const requestNumber = packet.header.packetNumber,
      key =
        packet.header.timestamp + ":" + requestNumber + ":" + packet.payload;
    for (const [k, j] of timeJobs)
      if (j.done && performance.now() - j.started > 1000) timeJobs.delete(k);
    const previous = timeJobs.get(key);
    if (previous) {
      coalesced++;
      return;
    }
    if (timeJobs.size >= 8) throw new EmotiBitError("capacity");
    const job = { done: false, started: performance.now() };
    timeJobs.set(key, job);
    timeRequests++;
    const replyDeadline = performance.now() + timeBudget,
      timeCheck = () => {
        check();
        if (performance.now() >= replyDeadline)
          throw new EmotiBitError("deadline");
      };
    const task = (async () => {
      const supplied = o.timeSource
        ? await track(
            Promise.resolve().then(() => {
              timeCheck();
              return o.timeSource({
                requested: [...tokens],
                packet: decodeEmotiBitControl(packet.raw),
                signal: life.signal,
              });
            }),
          )
        : {};
      timeCheck();
      if (
        !supplied ||
        typeof supplied !== "object" ||
        Object.keys(supplied).some(
          (k) => !["TL", "TU"].includes(k) || !tokens.includes(k),
        )
      )
        throw new EmotiBitError("input");
      for (const tag of ["TL", "TU"])
        if (supplied[tag] !== undefined) {
          timeCheck();
          await udpWrite(data, encode(tag, [supplied[tag]], "data"), dataPort);
        }
      timeCheck();
      await udpWrite(
        data,
        encode("AK", [String(requestNumber), "RD"], "data"),
        dataPort,
      );
      job.done = true;
    })();
    await guard(task, timeBudget);
  }
  data.on("message", (bytes, peer) => {
    if (closed) return;
    if (!owned || peer.address !== remote || peer.port !== dataPort) {
      rejectedPeers++;
      return;
    }
    try {
      if (!bytes.length || bytes.length > maxDatagram)
        throw new EmotiBitError("capacity");
      const ownedBytes = new Uint8Array(bytes),
        packets = decodeEmotiBitDatagram(ownedBytes, {
          maxDatagramBytes: maxDatagram,
          maxPacketsPerDatagram: maxPackets,
        });
      received++;
      for (const packet of packets)
        if (packet.header.typeTag === "RD") {
          const work = replyTime(packet);
          void work.catch(fail);
        }
      const datagram = {
        bytes: ownedBytes,
        receivedTimeMs: Date.now(),
        peer: { address: peer.address, port: peer.port },
      };
      if (pendingRead) {
        delivered++;
        const current = pendingRead;
        pendingRead = undefined;
        current.resolve(datagram);
      } else {
        if (
          queue.length >= maxDatagrams ||
          bufferedBytes + bytes.length > maxBytes
        )
          throw new EmotiBitError("capacity");
        queue.push(datagram);
        bufferedBytes += bytes.length;
      }
    } catch (e) {
      fail(e);
    }
  });
  function bindUdp(socket, port) {
    const state = deferred();
    const listening = () => {
        if (closed) {
          try {
            socket.close();
          } catch {}
          state.reject(terminal);
        } else state.resolve();
      },
      error = () => state.reject(new EmotiBitError("transport"));
    socket.once("listening", listening);
    socket.once("error", error);
    socket.once("close", () => state.reject(terminal));
    socket.bind(port, local);
    startupResources.push(state.promise);
    return state.promise;
  }
  const listenState = deferred();
  server.once("listening", () => {
    if (closed) {
      server.close();
      listenState.reject(terminal);
    } else listenState.resolve();
  });
  server.once("error", () =>
    listenState.reject(new EmotiBitError("transport")),
  );
  server.once("close", () => listenState.reject(terminal));
  startupResources.push(listenState.promise);
  startupTimer = setTimeout(() => fail(new EmotiBitError("deadline")), timeout);
  const retry = async (generation) => {
    if (closed || generation !== retryGeneration) return;
    try {
      if (phase === "hello") await advertisingWrite("HE");
      else if (phase === "connecting") {
        connectAttempts++;
        await advertisingWrite("EC", [
          "CP",
          String(controlPort),
          "DP",
          String(dataPort),
        ]);
      }
      if (!closed && generation === retryGeneration && phase !== "ready")
        retryTimer = setTimeout(() => retry(generation), retryInterval);
    } catch (e) {
      fail(e);
    }
  };
  const beginRetry = () => {
    clearTimeout(retryTimer);
    const generation = ++retryGeneration;
    void retry(generation);
  };
  Promise.resolve()
    .then(async () => {
      check();
      server.listen({ host: local, port: requestedControlPort });
      await guard(
        Promise.all([
          listenState.promise,
          bindUdp(advertising, 0),
          bindUdp(data, requestedDataPort),
        ]),
      );
      check();
      dataPort = data.address().port;
      controlPort = server.address().port;
      phase = "hello";
      beginRetry();
      await guard(helloState.promise);
      check();
      phase = "connecting";
      beginRetry();
      await guard(pairedState.promise);
      check();
      retryGeneration++;
      clearTimeout(retryTimer);
      if ((o.startupMode ?? "normal") === "normal") await tcpWrite("MN");
      check();
      phase = "ready";
      lastPong = performance.now();
      pingTimer = setTimeout(tick, pingInterval);
      clearTimeout(startupTimer);
      readyState.resolve();
    })
    .catch(fail);
  const requireReady = async () => {
    await readyState.promise;
    check();
  };
  return Object.freeze({
    ready: readyState.promise,
    get closed() {
      return closed;
    },
    close: () => close(),
    info: () => ({
      phase,
      hello,
      pong,
      dataPort,
      controlPort,
      lastAdvertisingSent: lastAdvertisingSent?.slice(),
    }),
    stats: () => ({
      received,
      delivered,
      rejectedPeers,
      bufferedDatagrams: queue.length,
      bufferedBytes,
      pings,
      connectAttempts,
      timeRequests,
      coalescedTimeRequests: coalesced,
      controlMessages: controlQueue.length,
    }),
    read: async () => {
      check();
      if (reading) throw new EmotiBitError("busy");
      reading = true;
      try {
        await requireReady();
        const next = queue.shift();
        if (next) {
          bufferedBytes -= next.bytes.length;
          delivered++;
          return next;
        }
        return await new Promise((resolve, reject) => {
          pendingRead = { resolve, reject };
        });
      } catch (e) {
        fail(e);
        throw normalize(e);
      } finally {
        reading = false;
      }
    },
    readControl: () => {
      check();
      const next = controlQueue.shift();
      if (next) controlBytes -= next.raw.length;
      return next;
    },
    setPower: async (mode) => {
      if (!Object.hasOwn(emotiBitPowerTags, mode))
        throw new EmotiBitError("input");
      await requireReady();
      const receipt = await tcpWrite(emotiBitPowerTags[mode]);
      if (mode === "wireless-off" || mode === "hibernate")
        await close(new EmotiBitError("closed"));
      return receipt;
    },
    startRecording: async (name) => {
      encodeEmotiBitHostPacket("RB", 0, 0, [name]);
      await requireReady();
      if (controlWriting) throw new EmotiBitError("busy");
      recording = true;
      return tcpWrite("RB", [name]);
    },
    stopRecording: async () => {
      await requireReady();
      return tcpWrite("RE");
    },
  });
}
/** Host-pinned direct workflow;native controls are explicit RPC commands and the full session is under .api.wifi(). */
export function emotiBitWifiDevice(metrics, input) {
  const o = {
    ...input,
    source: { ...input.source },
    wifi: { ...input.wifi, device: { ...input.wifi?.device } },
  };
  let native;
  const definition = emotiBitDevice(metrics, {
    ...o,
    openDatagrams: (signal) => {
      native = openEmotiBitWifi({ ...o.wifi, signal });
      return native;
    },
  });
  const active = () => {
    if (!native) throw new EmotiBitError("closed");
    return native;
  };
  return Object.freeze({
    ...definition,
    api: Object.freeze({
      ...definition.api,
      get lastCloseResult() {
        return definition.api.lastCloseResult;
      },
      wifi: active,
    }),
    commands: Object.freeze({
      setPower: (input) => active().setPower(input.mode),
      startRecording: (input) => active().startRecording(input.name),
      stopRecording: () => active().stopRecording(),
    }),
  });
}

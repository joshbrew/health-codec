import { parentPort, workerData as o } from "node:worker_threads";
import { createServer } from "node:net";
import { createSocket } from "node:dgram";
import {
  createBiopacTcpDecoder,
  decodeBiopacDatagram,
} from "health-codec/local/biopac";
let closing = false,
  failed = false,
  received = 0,
  rejected = 0,
  discarded = 0,
  queuedBytes = 0,
  queue = [],
  head = 0;
const resources = [],
  sockets = new Set(),
  ended = new Set(),
  states = [];
const stats = () => ({
  receivedPackets: received,
  queuedPackets: queue.length - head,
  queuedBytes,
  rejectedPeers: rejected,
  discardedPackets: discarded,
  endedStreams: [...ended],
  closed: closing,
});
const buffers = (value) => {
  const found = new Set();
  const walk = (v) => {
    if (ArrayBuffer.isView(v)) {
      found.add(v.buffer);
      return;
    }
    if (v && typeof v === "object") for (const x of Object.values(v)) walk(x);
  };
  walk(value);
  return [...found];
};
const shutdown = () => {
  if (closing) return;
  closing = true;
  discarded += queue.length - head;
  queue = [];
  head = 0;
  queuedBytes = 0;
  for (const s of sockets) s.destroy();
  for (const s of states) s.decoder?.close();
  for (const { resource } of resources) {
    try {
      resource.close();
    } catch {}
  }
  Promise.all(resources.map((r) => r.done)).then(() => parentPort.close());
};
const fail = (e) => {
  if (failed || closing) return;
  failed = true;
  shutdown();
  parentPort.postMessage({
    type: "failed",
    code: ["input", "format", "capacity", "closed"].includes(e?.code)
      ? e.code
      : "transport",
    stats: stats(),
  });
};
const enqueue = (streamId, packet) => {
  if (closing) return;
  received++;
  const reading = { source: o.source, streamId, packet },
    transfer = buffers(reading),
    size = transfer.reduce((n, b) => n + b.byteLength, 0);
  if (
    queue.length - head >= o.maxBufferedPackets ||
    queuedBytes + size > o.maxBufferedBytes
  ) {
    discarded++;
    fail({ code: "capacity" });
    return;
  }
  queue.push({ reading, transfer, size });
  queuedBytes += size;
};
parentPort.on("message", (m) => {
  if (!m || !Number.isSafeInteger(m.id)) return;
  if (m.method === "close") {
    shutdown();
    return;
  }
  if (closing) {
    parentPort.postMessage({
      type: "reply",
      id: m.id,
      code: "closed",
      stats: stats(),
    });
    return;
  }
  if (m.method === "stats") {
    parentPort.postMessage({
      type: "reply",
      id: m.id,
      value: stats(),
      stats: stats(),
    });
    return;
  }
  if (m.method !== "read") return;
  if (head === queue.length) {
    parentPort.postMessage({
      type: "reply",
      id: m.id,
      ...(o.transport === "tcp" && ended.size === o.streams.length
        ? { code: "closed" }
        : { value: null }),
      stats: stats(),
    });
    return;
  }
  const item = queue[head++];
  queuedBytes -= item.size;
  if (head === queue.length) {
    queue = [];
    head = 0;
  } else if (head >= 128 && head * 2 >= queue.length) {
    queue = queue.slice(head);
    head = 0;
  }
  parentPort.postMessage(
    { type: "reply", id: m.id, value: item.reading, stats: stats() },
    item.transfer,
  );
});
async function start() {
  const addresses = [];
  for (const stream of o.streams) {
    const state = {
      ...stream,
      accepted: false,
      expected: stream.expectedStartIndex,
    };
    states.push(state);
    if (o.transport === "tcp") {
      state.decoder = createBiopacTcpDecoder(stream.layout, {
        startIndex: stream.startIndex,
        maxFramesPerSegment: o.maxFramesPerSegment,
      });
      const server = createServer((socket) => {
        socket.on("error", (e) => {
          if (sockets.has(socket)) fail(e);
        });
        if (
          closing ||
          socket.remoteAddress !== o.remoteAddress ||
          state.accepted
        ) {
          rejected++;
          socket.destroy();
          return;
        }
        state.accepted = true;
        sockets.add(socket);
        socket.setNoDelay(true);
        socket.on("data", (bytes) => {
          if (closing) return;
          try {
            state.decoder.feed(bytes, (segment) => {
              enqueue(stream.id, {
                transport: "tcp",
                continuity: {
                  kind: "tcp-counted",
                  sourceLoss: "not-observable",
                },
                segments: [segment],
                raw: segment.raw,
              });
              return !closing;
            });
          } catch (e) {
            fail(e);
          }
        });
        socket.on("end", () => {
          if (closing) return;
          try {
            state.decoder.finish();
            ended.add(stream.id);
            server.close();
          } catch (e) {
            fail(e);
          }
        });
        socket.on("close", () => {
          sockets.delete(socket);
          if (!closing && !ended.has(stream.id)) fail({ code: "transport" });
        });
      });
      let doneResolve;
      const done = new Promise((r) => (doneResolve = r));
      server.once("close", doneResolve);
      resources.push({ resource: server, kind: "tcp", done });
      server.on("error", (e) => {
        doneResolve();
        fail(e);
      });
      await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(
          { host: o.localAddress, port: stream.port, exclusive: true },
          resolve,
        );
      });
      addresses.push({
        id: stream.id,
        address: o.localAddress,
        port: server.address().port,
        transport: "tcp",
      });
    } else {
      const socket = createSocket({
        type: "udp4",
        reuseAddr: false,
        recvBufferSize: o.receiveBufferBytes,
      });
      let doneResolve;
      const done = new Promise((r) => (doneResolve = r));
      socket.once("close", doneResolve);
      resources.push({ resource: socket, kind: "udp", done });
      socket.on("error", (e) => {
        doneResolve();
        fail(e);
      });
      socket.on("message", (bytes, peer) => {
        if (closing) return;
        if (
          peer.address !== o.remoteAddress ||
          (stream.remotePort !== undefined && peer.port !== stream.remotePort)
        ) {
          rejected++;
          return;
        }
        try {
          const packet = decodeBiopacDatagram(bytes, stream.layout, {
            packetBytes: stream.packetBytes,
            expectedIndex: state.expected,
            maxFramesPerSegment: o.maxFramesPerSegment,
          });
          if (packet.udp.dataBytes)
            state.expected = Math.max(
              state.expected ?? 0,
              packet.udp.nextIndex,
            );
          enqueue(stream.id, packet);
        } catch (e) {
          fail(e);
        }
      });
      await new Promise((resolve, reject) => {
        socket.once("error", reject);
        socket.bind(
          { address: o.localAddress, port: stream.port, exclusive: true },
          resolve,
        );
      });
      addresses.push({
        id: stream.id,
        address: o.localAddress,
        port: socket.address().port,
        transport: "udp",
        receiveBufferBytes: socket.getRecvBufferSize(),
      });
    }
    if (closing) return;
  }
  parentPort.postMessage({ type: "ready", addresses, stats: stats() });
}
void start().catch(fail);

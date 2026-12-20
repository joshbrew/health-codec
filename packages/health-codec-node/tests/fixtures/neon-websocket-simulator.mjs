/** Original local synthetic RTSP/WebSocket peer. Node builtins only;not a production WebSocket server/backend.
 * Implements bounded masked binary requests,close/ping and server frame fragmentation for transport proofs.
 */
import { createServer } from "node:http";
import { createHash } from "node:crypto";

export function tunnelRtp(sequence = 0) {
  const b = Buffer.alloc(21);
  b[0] = 128;
  b[1] = 98;
  b.writeUInt16BE(sequence & 65535, 2);
  b.writeUInt32BE((1000 + sequence * 450) >>> 0, 4);
  b.writeUInt32BE(42, 8);
  b.writeFloatBE(320.25, 12);
  b.writeFloatBE(240.5, 16);
  b[20] = 255;
  return b;
}
export function tunnelRtcp() {
  const b = Buffer.alloc(28);
  b[0] = 128;
  b[1] = 200;
  b.writeUInt16BE(6, 2);
  b.writeUInt32BE(42, 4);
  b.writeUInt32BE(4000000000, 8);
  b.writeUInt32BE(0x80000000, 12);
  b.writeUInt32BE(1000, 16);
  return b;
}
function frame(bytes, opcode = 2, fin = true) {
  const header = Buffer.alloc(bytes.length < 126 ? 2 : 4);
  header[0] = (fin ? 128 : 0) | opcode;
  if (bytes.length < 126) header[1] = bytes.length;
  else {
    header[1] = 126;
    header.writeUInt16BE(bytes.length, 2);
  }
  return Buffer.concat([header, bytes]);
}
export function tunnelInterleaved(bytes, channel) {
  const header = Buffer.alloc(4);
  header[0] = 36;
  header[1] = channel;
  header.writeUInt16BE(bytes.length, 2);
  return Buffer.concat([header, bytes]);
}
export async function neonWebSocketSimulator(options = {}) {
  const sockets = new Set(),
    timers = new Set(),
    commands = [],
    upgrades = [],
    channels = options.channels ?? [6, 9];
  let nativeCloses = 0;
  const server = createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/api/status")
      res.end(
        JSON.stringify({
          message: "ok",
          result: [
            {
              model: "Phone",
              data: {
                device_id: "synthetic-phone",
                device_name: "synthetic-tunnel",
              },
            },
            { model: "Sensor", data: sensor },
          ],
        }),
      );
    else res.writeHead(404).end("{}");
  });
  server.on("upgrade", (req, socket, head) => {
    sockets.add(socket);
    socket.on("error", () => {});
    socket.once("close", () => {
      sockets.delete(socket);
      nativeCloses++;
    });
    upgrades.push({
      url: req.url,
      protocol: req.headers["sec-websocket-protocol"],
    });
    if (
      req.url !== "/" ||
      req.headers["sec-websocket-protocol"] !== "binary" ||
      typeof req.headers["sec-websocket-key"] !== "string"
    ) {
      socket.destroy();
      return;
    }
    const accept = createHash("sha1")
      .update(
        req.headers["sec-websocket-key"] +
          "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      )
      .digest("base64");
    socket.write(
      "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " +
        accept +
        "\r\nSec-WebSocket-Protocol: binary\r\n\r\n",
    );
    let input = Buffer.alloc(0),
      requestBytes = Buffer.alloc(0);
    function send(bytes) {
      if (socket.destroyed) return;
      if (options.byteMessages) {
        for (const byte of bytes) socket.write(frame(Buffer.from([byte])));
      } else if (options.fragmentWebSocket && bytes.length > 2) {
        const n = Math.floor(bytes.length / 2);
        socket.write(
          Buffer.concat([
            frame(bytes.subarray(0, n), 2, false),
            frame(Buffer.from("ping"), 9),
            frame(bytes.subarray(n), 0, true),
          ]),
        );
      } else socket.write(frame(bytes));
    }
    function command(bytes) {
      requestBytes = Buffer.concat([requestBytes, bytes]);
      if (requestBytes.length > 65536) {
        socket.destroy();
        return;
      }
      for (;;) {
        const end = requestBytes.indexOf("\r\n\r\n");
        if (end < 0) return;
        const raw = requestBytes.subarray(0, end + 4);
        requestBytes = requestBytes.subarray(end + 4);
        const lines = raw.toString("ascii").split("\r\n"),
          [method, url] = lines.shift().split(" "),
          headers = Object.fromEntries(
            lines.filter(Boolean).map((line) => {
              const n = line.indexOf(":");
              return [line.slice(0, n).toLowerCase(), line.slice(n + 1).trim()];
            }),
          );
        commands.push({ method, url, headers, raw: [...raw] });
        if (options.silent === method) continue;
        let body = "",
          extra = "";
        if (method === "DESCRIBE") {
          body =
            options.sdp ??
            "v=0\r\ns=original-synthetic-tunnel\r\na=control:*\r\nm=application 0 RTP/AVP 98\r\na=rtpmap:98 com.pupillabs.gaze1/90000\r\na=control:trackID=1\r\n";
          extra =
            "Content-Type: application/sdp\r\nContent-Base: " +
            (options.base ?? `rtsp://127.0.0.1:${server.address().port}/`) +
            "\r\n";
        }
        if (method === "SETUP")
          extra =
            "Transport: " +
            (options.transport ??
              "RTP/AVP/TCP;unicast" +
                (options.omitPair
                  ? ""
                  : `;interleaved=${channels[0]}-${channels[1]}`)) +
            "\r\nSession: selected-session;timeout=1\r\n";
        if (method === "PLAY" && options.driftSession)
          extra += "Session: other-session\r\n";
        const response = Buffer.from(
          `RTSP/1.0 200 OK\r\nCSeq: ${options.badCseq ? "999" : headers.cseq}\r\n${extra}Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`,
        );
        if (method === "PLAY" && !options.noPackets) {
          const packets = (
              options.rtpPackets ??
              Array.from({ length: options.packetCount ?? 3 }, (_, i) =>
                tunnelRtp(i),
              )
            ).map((bytes) => tunnelInterleaved(bytes, channels[0])),
            anchor = tunnelInterleaved(tunnelRtcp(), channels[1]),
            media = options.anchorAfterFirstPacket
              ? [packets[0], anchor, ...packets.slice(1)]
              : [anchor, ...packets];
          send(
            Buffer.concat(
              options.mediaBeforeReply
                ? [...media, response]
                : [response, ...media],
            ),
          );
        } else send(response);
      }
    }
    function receive(chunk) {
      input = Buffer.concat([input, chunk]);
      if (input.length > 131072) {
        socket.destroy();
        return;
      }
      for (;;) {
        if (input.length < 2) return;
        const opcode = input[0] & 15,
          fin = !!(input[0] & 128),
          masked = !!(input[1] & 128);
        let length = input[1] & 127,
          at = 2;
        if (!fin || !masked || length === 127) {
          socket.destroy();
          return;
        }
        if (length === 126) {
          if (input.length < 4) return;
          length = input.readUInt16BE(2);
          at = 4;
        }
        if (input.length < at + 4 + length) return;
        const mask = input.subarray(at, at + 4),
          bytes = Buffer.from(input.subarray(at + 4, at + 4 + length));
        input = input.subarray(at + 4 + length);
        bytes.forEach((v, i) => {
          bytes[i] = v ^ mask[i % 4];
        });
        if (opcode === 8) {
          if (!options.ignoreClose) socket.end(frame(bytes, 8));
          return;
        }
        if (opcode === 9) {
          socket.write(frame(bytes, 10));
          continue;
        }
        if (opcode === 10) continue;
        if (opcode !== 2) {
          socket.destroy();
          return;
        }
        command(bytes);
      }
    }
    socket.on("data", receive);
    if (head.length) receive(head);
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      server.off("error", reject);
      resolve();
    });
  });
  const sensor = {
    sensor: options.sensorName ?? "gaze",
    conn_type: "WEBSOCKET",
    protocol: "rtsp",
    ip: "127.0.0.1",
    port: server.address().port,
    params: "camera=" + (options.sensorName ?? "gaze"),
    connected: true,
  };
  return {
    sensor,
    commands,
    upgrades,
    origin: `http://127.0.0.1:${server.address().port}`,
    get nativeCloses() {
      return nativeCloses;
    },
    async close() {
      for (const timer of timers) clearTimeout(timer);
      for (const socket of sockets) socket.destroy();
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

/** Development-only independent loopback simulator;ws is a host test tool,not a runtime dependency. */
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { createPeer } from "../../health-codec/tests/fixtures/tobii-glasses3.mjs";
const require = createRequire(import.meta.url);
export async function startGlasses3WirePeer() {
  const { WebSocketServer } = require("ws"),
    sockets = new Set(),
    requests = [],
    server = createServer((req, res) => {
      res.setHeader("access-control-allow-origin", "*");
      if (req.url === "/logs") {
        res.setHeader("content-type", "application/octet-stream");
        res.end(Buffer.from([0, 1, 255, 2]));
        return;
      }
      res.setHeader("content-type", "application/json");
      const children = req.url?.startsWith("/rest/recordings")
        ? ["01234567-89ab-cdef-0123-456789abcdef"]
        : [];
      res.end(
        '{"properties":{"counter":{"range":[-1,9223372036854776000]}},"actions":{},"signals":{},"children":' +
          JSON.stringify(children) +
          "}",
      );
    }),
    ws = new WebSocketServer({
      server,
      path: "/websocket",
      handleProtocols: (protocols) =>
        protocols.has("g3api") ? "g3api" : false,
    });
  ws.on("connection", (socket) => {
    sockets.add(socket);
    const peer = createPeer((text) => socket.send(text));
    socket.on("message", (bytes) => {
      requests.push(JSON.parse(bytes.toString()));
      peer.receive(bytes.toString());
    });
    socket.on("close", () => sockets.delete(socket));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const host = "127.0.0.1:" + server.address().port;
  return {
    url: "ws://" + host + "/websocket",
    http: "http://" + host,
    requests,
    async close() {
      for (const s of sockets) s.terminate();
      await new Promise((resolve) => ws.close(resolve));
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

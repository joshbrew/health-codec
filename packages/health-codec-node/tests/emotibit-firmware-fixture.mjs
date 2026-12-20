/** Independent synthetic state machine based on the pinned manufacturer's WiFi.cpp/EmotiBit.cpp.
 * Deliberately does not import the host encoder/parser under test. No physical/Arduino timing claim.
 */
import { createSocket } from "node:dgram";
import { createConnection } from "node:net";
export const firmwarePacket = (
  tag,
  payload = [],
  number = 1,
  length = payload.length,
) =>
  `1234,${number},${length},${tag},1,100${payload.length ? "," + payload.join(",") : ""}\n`;
const closeUdp = (socket) =>
  new Promise((resolve) => {
    if (!socket) {
      resolve();
      return;
    }
    try {
      socket.close(resolve);
    } catch {
      resolve();
    }
  });
const sendUdp = (socket, text, port, address) =>
  new Promise((resolve, reject) =>
    socket.send(text, port, address, (e) => (e ? reject(e) : resolve())),
  );
const bindUdp = (socket, port, address) =>
  new Promise((resolve, reject) => {
    socket.once("error", reject);
    socket.bind(port, address, () => {
      socket.removeListener("error", reject);
      resolve();
    });
  });
export async function startEmotiBitFirmware(options = {}) {
  const address = options.address ?? "127.0.0.2",
    deviceId = options.deviceId ?? "DEV-1",
    advertising = createSocket("udp4"),
    advertisements = [],
    commands = [],
    dataReplies = [],
    errors = [];
  let data,
    control,
    host,
    connecting = false,
    connected = false,
    closed = false,
    hostDataPort,
    hostControlPort,
    advertisingPeer,
    he = 0,
    ec = 0;
  const tasks = new Set();
  const tracked = (p) => {
    tasks.add(p);
    void p.finally(() => tasks.delete(p)).catch((e) => errors.push(e));
    return p;
  };
  advertising.on("error", (e) => errors.push(e));
  await bindUdp(advertising, 0, address);
  const sendPong = async (port = hostDataPort) => {
    if (advertisingPeer)
      await sendUdp(
        advertising,
        firmwarePacket("PO", ["DP", String(port)]),
        advertisingPeer.port,
        advertisingPeer.address,
      );
  };
  advertising.on("message", (bytes, peer) => {
    const raw = bytes.toString("utf8"),
      parts = raw.trimEnd().split(","),
      tag = parts[3],
      payload = parts.slice(6);
    advertisements.push({ raw, tag, payload, peer });
    advertisingPeer = peer;
    const handle = async () => {
      if (tag === "HE") {
        if (++he <= (options.dropHello ?? 0)) return;
        const available = options.busy ? 9999 : connected ? hostDataPort : -1;
        // Audited firmware sets HH dataLength=0 while transmitting DP and DI.
        await sendUdp(
          advertising,
          firmwarePacket("HH", ["DP", String(available), "DI", deviceId], 1, 0),
          peer.port,
          peer.address,
        );
      } else if (tag === "EC") {
        if (++ec <= (options.dropConnect ?? 0)) return;
        if (connected) {
          if (!options.noPong) await sendPong();
          return;
        }
        if (connecting) return;
        connecting = true;
        const values = Object.fromEntries(
          Array.from({ length: payload.length / 2 }, (_, i) => [
            payload[i * 2],
            payload[i * 2 + 1],
          ]),
        );
        host = peer.address;
        hostDataPort = Number(values.DP);
        hostControlPort = Number(values.CP);
        if (options.noTcp) {
          if (!options.noPong)
            await sendPong(options.wrongPong ? hostDataPort + 1 : hostDataPort);
          return;
        }
        data = createSocket("udp4");
        data.on("error", (e) => errors.push(e));
        data.on("message", (b, p) =>
          dataReplies.push({ raw: b.toString("utf8"), peer: p }),
        );
        await bindUdp(data, hostDataPort, address);
        if (options.pongBeforeTcp && !options.noPong)
          await sendPong(options.wrongPong ? hostDataPort + 1 : hostDataPort);
        control = createConnection({
          host,
          port: hostControlPort,
          localAddress: address,
        });
        control.on("error", (e) => {
          if (!closed) errors.push(e);
        });
        let pending = "";
        control.on("data", (b) => {
          pending += b.toString("utf8");
          for (;;) {
            const at = pending.indexOf("\n");
            if (at < 0) break;
            const raw = pending.slice(0, at + 1);
            pending = pending.slice(at + 1);
            const fields = raw.trimEnd().split(",");
            commands.push({ raw, tag: fields[3], payload: fields.slice(6) });
            if (fields[3] === "ED") {
              connected = false;
              control.end();
            }
          }
        });
        await new Promise((resolve, reject) => {
          control.once("connect", resolve);
          control.once("error", reject);
          control.once("close", () =>
            reject(Error("Synthetic firmware TCP closed")),
          );
        });
        connected = true;
        connecting = false;
        if (!options.pongBeforeTcp && !options.noPong)
          await sendPong(options.wrongPong ? hostDataPort + 1 : hostDataPort);
      } else if (
        tag === "PN" &&
        connected &&
        payload[0] === "DP" &&
        Number(payload[1]) === hostDataPort &&
        !options.stopPongs
      )
        await sendPong();
    };
    void tracked(handle()).catch(() => {});
  });
  return {
    address,
    deviceId,
    advertisingPort: advertising.address().port,
    advertisements,
    commands,
    dataReplies,
    errors,
    get connected() {
      return connected;
    },
    get control() {
      return control;
    },
    get dataPort() {
      return hostDataPort;
    },
    get host() {
      return host;
    },
    sendData: async (text) => {
      if (!data || !hostDataPort) throw Error("Fixture not paired");
      await sendUdp(data, text, hostDataPort, host);
    },
    sendPong,
    sendControl: async (text) => {
      await new Promise((resolve, reject) =>
        control.write(text, (e) => (e ? reject(e) : resolve())),
      );
    },
    close: async () => {
      closed = true;
      control?.destroy();
      await Promise.all([closeUdp(advertising), closeUdp(data)]);
      await Promise.allSettled([...tasks]);
    },
  };
}

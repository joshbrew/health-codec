import { createSocket } from "node:dgram";
import { reference } from "./fixtures/xsens-reference.mjs";
export { reference };
export const packet = (type) =>
  new Uint8Array(
    Buffer.from(reference.vectors.find((v) => v.type === type).bytes, "base64"),
  );
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "worker-mvn",
  deviceId: "selected-mvn",
  transport: "udp",
};
export const bind = (socket) =>
  new Promise((resolve, reject) => {
    socket.once("error", reject);
    socket.bind(0, "127.0.0.1", () => resolve(socket.address().port));
  });
export const send = (socket, port, bytes) =>
  new Promise((resolve, reject) =>
    socket.send(bytes, port, "127.0.0.1", (e) => (e ? reject(e) : resolve())),
  );
export const close = (socket) =>
  new Promise((resolve) => {
    try {
      socket.close(resolve);
    } catch {
      resolve();
    }
  });

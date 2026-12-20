import { createServer } from "node:net";
export const layout = {
  eeg: Array.from({ length: 8 }, (_, i) => ({ label: `C${i}` })),
  markers: true,
  sampleRateHz: 500,
};
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "nic-fixture",
  deviceId: "board",
  transport: "tcp",
};
export function frame(first = 16777217, marker = -2) {
  const b = Buffer.alloc(36);
  for (let i = 0; i < 8; i++) b.writeInt32BE(first + i, i * 4);
  b.writeInt32BE(marker, 32);
  return b;
}
export async function startNicFixture(onConnect = (s) => s.write(frame())) {
  const sockets = new Set(),
    received = [];
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.on("error", () => {});
    socket.on("close", () => sockets.delete(socket));
    socket.on("data", (data) => received.push(Buffer.from(data)));
    onConnect(socket);
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return {
    host: "127.0.0.1",
    port: server.address().port,
    received,
    sockets,
    close: async () => {
      for (const s of sockets) s.destroy();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

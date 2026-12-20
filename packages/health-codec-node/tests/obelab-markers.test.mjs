import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { once } from "node:events";
import { openTcpPort } from "health-codec-node/ports";
import { encodeNirsitByteMarker } from "health-codec/local/obelab";
test(
  "documented numeric markers compose with the existing owned TCP port without text framing or invented ACK",
  { timeout: 5000 },
  async () => {
    const server = createServer(),
      accepted = once(server, "connection");
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const port = openTcpPort({
      host: "127.0.0.1",
      port: server.address().port,
      timeoutMs: 1000,
      maxPacketBytes: 1,
    });
    let socket;
    try {
      [socket] = await accepted;
      let bytes = Buffer.alloc(0);
      const received = new Promise((resolve) =>
        socket.on("data", (chunk) => {
          bytes = Buffer.concat([bytes, chunk]);
          if (bytes.length >= 3) resolve();
        }),
      );
      await port.ready;
      for (const marker of [1, 128, 255])
        await port.write(encodeNirsitByteMarker(marker));
      await received;
      assert.deepEqual([...bytes], [1, 128, 255]);
      assert.equal(port.closed, false);
      assert.deepEqual(await port.close(), { forced: false });
    } finally {
      await port.close();
      socket?.destroy();
      await new Promise((resolve) => server.close(resolve));
    }
  },
);

import assert from "node:assert/strict";
import { createServer } from "node:net";
import { connectHl7V2 } from "health-codec-node/hl7-v2";
import {
  parseHl7V2,
  buildHl7Ack,
  matchHl7Ack,
  encodeMllp,
  createMllpDecoder,
} from "health-codec/clinical/hl7-v2";
export async function proveLatin1Link() {
  const latin = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0)),
    text =
      "MSH|^~\\&|Séndér|SF|RECEIVER|RF|20261101120000-0700||ORU^R01^ORU_R01|source-é|T|2.6||||||8859/1\rOBX|1|ST|TEST||René\u0080\u0091\r",
    raw = latin(text),
    frame = encodeMllp(raw),
    sockets = new Set();
  let resolveReply,
    rejectReply,
    backBytes = 0;
  const replied = new Promise((a, b) => {
    resolveReply = a;
    rejectReply = b;
  });
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.on("error", () => {});
    socket.on("close", () => sockets.delete(socket));
    const d = createMllpDecoder();
    socket.on("data", (bytes) => {
      backBytes += bytes.length;
      try {
        for (const f of d.push(bytes).frames)
          resolveReply(parseHl7V2(f.payload, { encoding: "iso-8859-1" }));
      } catch (e) {
        rejectReply(e);
      }
    });
    socket.write(frame.subarray(0, frame.length - 5));
    setImmediate(() => socket.write(frame.subarray(frame.length - 5)));
  });
  await new Promise((a, b) => {
    server.once("error", b);
    server.listen(0, "127.0.0.1", a);
  });
  let link;
  try {
    link = await connectHl7V2({
      endpoint: {
        host: "127.0.0.1",
        port: server.address().port,
        security: "plain",
      },
      parse: { encoding: "iso-8859-1" },
    });
    const received = await link.messages.next();
    assert.equal(received.done, false);
    assert.deepEqual(received.value.message.raw, raw);
    assert.equal(received.value.message.text, text);
    assert.equal(backBytes, 0);
    const ack = buildHl7Ack(received.value.message, {
      decision: { code: "AA", responsibility: "application-accepted" },
      controlId: "reply-1",
      timestamp: "20261101120001-0700",
    });
    assert.equal((await link.send(ack.raw)).status, "written");
    const returned = await replied;
    assert.equal(
      matchHl7Ack(received.value.message, returned).controlId,
      "source-é",
    );
    assert.deepEqual(returned.raw, latin(returned.text));
    await assert.rejects(
      link.send(latin(text.replace("8859/1", "UNICODE UTF-8"))),
      { code: "message", delivery: "not-sent" },
    );
    assert.deepEqual(await link.close(), { forced: false });
    return {
      realTcpMllp: true,
      explicitLatin1: true,
      rawNativeBytes: true,
      c1Preserved: true,
      sameEncodingAck: true,
      noAutomaticAck: true,
      conflictingCharsetRejected: true,
      cleanClose: true,
      vendorProfileCompatibility: false,
      physicalHardware: false,
      optionalBackendsInstalled: 0,
    };
  } finally {
    await link?.close();
    for (const s of sockets) s.destroy();
    await new Promise((r) => server.close(r));
  }
}

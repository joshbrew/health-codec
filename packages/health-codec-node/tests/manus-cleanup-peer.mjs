import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
import { connection } from "../../health-codec/tests/fixtures/manus-device.mjs";
let bytes = Buffer.alloc(0);
process.stdin.on("data", (chunk) => {
  bytes = Buffer.concat([bytes, chunk]);
  while (bytes.length >= 4 && bytes.length >= 4 + bytes.readUInt32LE()) {
    const n = bytes.readUInt32LE(),
      request = decodeHealthWire(bytes.subarray(4, n + 4));
    bytes = bytes.subarray(n + 4);
    const value =
      request.method === "open"
        ? { connection, streams: ["landscape", "ergonomics"] }
        : { forced: false };
    const body = encodeHealthWire({ id: request.id, value }),
      header = Buffer.alloc(4);
    header.writeUInt32LE(body.length);
    process.stdout.write(Buffer.concat([header, body]));
    if (request.method === "close") process.stdin.pause();
  }
});
process.stdin.on("end", () => {});

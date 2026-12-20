import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
let bytes = Buffer.alloc(0);
const mode = process.argv[2];
const reply = (v) => {
  const b = Buffer.from(encodeHealthWire(v)),
    h = Buffer.alloc(4);
  h.writeUInt32LE(b.length);
  process.stdout.write(Buffer.concat([h, b]));
};
process.stdin.on("data", (b) => {
  bytes = Buffer.concat([bytes, b]);
  while (bytes.length >= 4 && bytes.length >= 4 + bytes.readUInt32LE(0)) {
    const n = bytes.readUInt32LE(0),
      r = decodeHealthWire(bytes.subarray(4, 4 + n));
    bytes = bytes.subarray(4 + n);
    if (r.method === "init") reply({ id: r.id, value: { ready: true } });
    else if (r.method === "read" && mode === "partial") {
      const h = Buffer.alloc(4);
      h.writeUInt32LE(1048576);
      process.stdout.write(Buffer.concat([h, Buffer.of(123)]));
    } else if (r.method === "read" && mode === "oversize") {
      const h = Buffer.alloc(4);
      h.writeUInt32LE(8388609);
      process.stdout.write(h);
    } else if (r.method === "read" && mode.startsWith("failed-cleanup")) {
      reply({
        type: "failed",
        error: { code: "busy", nativeStatus: 0x03001005 },
        cleanup: {
          forced: false,
          handleClosed: true,
          recordingTransferStopped: true,
          standaloneRecordingStopped: false,
        },
      });
      if (mode === "failed-cleanup") {
        process.stdin.pause();
        process.stdin.destroy();
        process.stdout.end();
      }
    } else if (r.method === "close")
      reply({ id: r.id, value: { forced: false } });
    else reply({ id: r.id, value: { ok: true } });
  }
});
if (mode === "partial" || mode === "failed-cleanup-hang")
  setInterval(() => {}, 1000);

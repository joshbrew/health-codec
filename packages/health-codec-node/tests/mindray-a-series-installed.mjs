import { createServer } from "node:net";
import {
  connectMindrayAseries,
  mindrayAseriesConnection,
} from "health-codec-node/mindray-a-series";
import { encodeMllp } from "health-codec/clinical/hl7-v2";
import { alertFixture, profile } from "./fixtures/a-series.mjs";
const sockets = new Set(),
  server = createServer((s) => {
    sockets.add(s);
    s.on("error", () => {});
    s.once("close", () => sockets.delete(s));
    s.end(encodeMllp(alertFixture()));
  });
await new Promise((r) => server.listen(0, "127.0.0.1", r));
let c;
try {
  c = await connectMindrayAseries({
    endpoint: {
      security: "plain",
      host: "127.0.0.1",
      port: server.address().port,
    },
    codec: { profile },
  });
  const r = await c.read(),
    end = await c.read();
  if (
    r.report.kind !== "alerts" ||
    r.report.message !== r.native.message ||
    !end.done
  )
    throw Error("Installed feed failed");
  const close = await c.close();
  if (close.forced) throw Error("Close not confirmed");
  let closed = false;
  const receipt = { forced: false },
    stalled = mindrayAseriesConnection(
      {
        get closed() {
          return closed;
        },
        messages: {
          async next() {
            return { done: true };
          },
          return: () => new Promise(() => {}),
        },
        async close() {
          closed = true;
          return receipt;
        },
      },
      { profile },
      { closeTimeoutMs: 5 },
    );
  const forced = await stalled.close();
  if (!forced.forced || forced.cursorSettled || forced.native !== receipt)
    throw Error("Installed cleanup bound failed");
  console.log(
    JSON.stringify({
      nativeTcp: true,
      rawIdentity: true,
      explicitEof: true,
      confirmedClose: true,
      nativeReceiptRetained: close.native?.forced === false,
      cursorAndReadSettled: close.cursorSettled && close.readSettled,
      pendingCursorBounded: true,
      optionalBackends: 0,
      physicalHardware: false,
    }),
  );
} finally {
  await c?.close();
  for (const s of sockets) s.destroy();
  await new Promise((r) => server.close(r));
}

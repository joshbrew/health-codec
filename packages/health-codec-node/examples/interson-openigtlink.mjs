import { createHealthApi } from "health-codec/api";
import { intersonOpenIgtLinkDevice } from "health-codec-node/interson";
// Explicit host-provisioned gateway;this client never starts a scanner/server or sends controls.
const [host, port, deviceName, format] = process.argv.slice(2);
const scan = createHealthApi({
  scan: intersonOpenIgtLinkDevice({
    host,
    port: Number(port),
    deviceName,
    format,
  }),
}).device("scan");
try {
  await scan.start({});
  for await (const r of scan.stream("events")) {
    if (r.status !== "ok") throw Error(r.status);
    console.log({
      kind: r.raw.kind,
      shape: r.raw.frame?.shape,
      wireType: r.raw.native?.message.header.type,
    });
  }
} finally {
  await scan.disconnect();
}

import { startHealthDemoWorker } from "health-codec-node/server";
const origin = process.env.HEALTH_CODEC_INTERSON_ORIGIN;
const server = await startHealthDemoWorker({
  moduleUrl: new URL("./interson-devices.mjs", import.meta.url),
  ownerId: process.env.HEALTH_CODEC_INTERSON_OWNER ?? "demo-owner",
  deviceIds: ["scan"],
  resourceKeys: { scan: "configured-interson-peer" },
  allowedOrigins: origin ? [origin] : [],
  sockets: false,
});
console.log(
  `Interson receive demo: ${server.url}\nEphemeral local token: ${server.token}\nThe source opens only when an authorized client starts scan;no scanner controls are sent.`,
);
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  const receipt = await server.close();
  process.exitCode = receipt.forced ? 1 : 0;
}
process.once("SIGINT", stop);
process.once("SIGTERM", stop);

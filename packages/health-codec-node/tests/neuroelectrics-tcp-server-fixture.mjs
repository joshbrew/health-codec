import { neuroelectricsTcpDevice } from "health-codec-node/neuroelectrics/tcp";
import { layout } from "./neuroelectrics-tcp-fixture.mjs";
const port = Number(new URL(import.meta.url).searchParams.get("port"));
export function createDevices(context) {
  const definition = neuroelectricsTcpDevice(layout, {
    host: "127.0.0.1",
    port,
    source: context.source("board", "tcp"),
    markerWrites: true,
  });
  return {
    board: {
      device: {
        ...definition,
        commands: { writeMarker: (code, ctx) => ctx.session.writeMarker(code) },
      },
      setup: {},
      commands: ["writeMarker"],
    },
  };
}

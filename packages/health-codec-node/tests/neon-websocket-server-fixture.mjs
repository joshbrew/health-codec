import {
  neonDevice,
  createNeonWebSocketStreamFactory,
} from "health-codec/local/neon";
/** Actual native Node WebSocket in the acquisition worker;no optional source backend. */
export function createDevices() {
  const origin = new URL(import.meta.url).searchParams.get("origin");
  return {
    eyes: {
      device: neonDevice(
        { gaze: "gaze" },
        {
          origin,
          expectedDeviceId: "synthetic-phone",
          source: {
            targetUserId: "fixture-owner",
            deviceId: "synthetic-phone",
            connectionId: "ws-gateway",
            transport: "websocket-rtsp",
          },
          connectionType: "WEBSOCKET",
          openStream: createNeonWebSocketStreamFactory({ host: "127.0.0.1" }),
          batchPackets: 1,
        },
      ),
      setup: {},
    },
  };
}

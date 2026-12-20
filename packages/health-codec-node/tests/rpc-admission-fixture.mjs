import { healthReady, healthReading } from "health-codec/api";
export function createDevices() {
  return {
    sensor: {
      commands: ["stop"],
      device: {
        id: "admission-fixture",
        transport: "test",
        setup: () => healthReady({}),
        disconnect: async () => {},
        reservedCommands: ["stop"],
        commands: {
          stop: async (request) => {
            if (request?.stall) await new Promise(() => {});
            return { stopped: true };
          },
        },
        getProfile: () => healthReading({ available: true }),
      },
    },
  };
}

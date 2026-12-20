import { mendiDevice } from "health-codec/local/mendi";
import { mendiGattFixture } from "./mendi-gatt.mjs";
export function createDevices(context) {
  const f = mendiGattFixture({
    onStart: (kind, { emit }) => {
      if (kind === "frame") emit(kind, [64, 255, 255, 255, 255, 7]);
    },
  });
  return {
    head: {
      setup: {},
      commands: ["readMessage"],
      device: mendiDevice({
        ...f.options,
        source: {
          targetUserId: context.targetUserId,
          connectionId: "synthetic-mendi-session",
        },
      }),
    },
  };
}

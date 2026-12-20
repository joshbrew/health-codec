import {
  createMoxyConverterDecoder,
  decodeMoxyConverterFrame,
  type MoxyConverterFrame,
  type MoxyConverterProfile,
  connectMoxy,
  moxyDevice,
  type MoxyDeviceOptions,
  type MoxyNirsData,
} from "health-codec/local/moxy";
import { createHealthApi } from "health-codec/api";
const profile: MoxyConverterProfile = 1;
const d = createMoxyConverterDecoder({ channels: [{ channel: 1, profile }] });
const consumed: number = d.feed(
  new Uint8Array(),
  (frame: MoxyConverterFrame) => {
    const native: Uint8Array = frame.page;
    const unit: null | undefined = frame.muscleOxygen?.thb.unit;
    const percent: "%" | undefined = frame.muscleOxygen?.smo2.unit;
    void [native, unit, percent];
    return false;
  },
);
void consumed;
void decodeMoxyConverterFrame;
// @ts-expect-error only manufacturer-defined profile numbers
const bad: MoxyConverterProfile = 9;
// @ts-expect-error no hidden device opener or guessed BLE setup on a codec
d.start();
void bad;
async function example(options: MoxyDeviceOptions) {
  const definition = moxyDevice(1, options);
  // @ts-expect-error this converter route does not supply raw detector PPG
  definition.getPpg;
  // @ts-expect-error host setup is pinned and empty
  definition.setup({ channel: 2 }, {});
  const d = createHealthApi({ muscle: definition }).device("muscle");
  await d.start({});
  const r = await d.getNirs();
  if (r.status === "ok") {
    const optical: MoxyNirsData = r.data.nirs;
    const raw: Uint8Array = r.raw.packet.page;
    const clock: "host-receipt-no-device-clock" = r.raw.clock;
    void [optical, raw, clock];
  }
  const native = await d.api.connection().read();
  const nativeCounter: number = native.receivedPacketIndex;
  void nativeCounter;
  await d.disconnect();
  const connection = await connectMoxy({
    ...options,
    channels: [{ channel: 1, profile: 1 }],
  });
  const forced: boolean = (await connection.close()).forced;
  void forced;
}
void example;

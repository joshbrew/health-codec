import {
  decodeOpenLifuPacket,
  decodeOpenLifuObservation,
  createOpenLifuDecoder,
  type OpenLifuObservation,
  connectOpenLifu,
  openLifuDevice,
  encodeOpenLifuQuery,
  type OpenLifuPort,
  type OpenLifuQueryObservation,
  type OpenLifuQueryName,
  type OpenLifuComponent,
} from "../src/local/openlifu.js";
import { createHealthApi } from "../src/api/index.js";
const packet = decodeOpenLifuPacket(new Uint8Array());
const consoleValue = decodeOpenLifuObservation(packet, {
  component: "console",
});
if (consoleValue.kind === "voltage-monitor") {
  const raw: number = consoleValue.channels[0].rawAdc;
  void raw;
}
if (consoleValue.kind === "console-preset") consoleValue.entry?.selectedIndex;
const txValue = decodeOpenLifuObservation(packet, { component: "transmitter" });
if (txValue.kind === "trigger") {
  const freq: number | undefined = txValue.native.TriggerFrequencyHz;
  void freq;
}
if (txValue.kind === "transmitter-preset") txValue.thermal?.startRaw;
type ConsoleKinds = OpenLifuObservation<"console">["kind"];
// @ts-expect-error Transmitter preset fields are excluded from a console observation.
const wrong: ConsoleKinds = "transmitter-preset";
// @ts-expect-error Component context is required;it is not detected from an address byte.
decodeOpenLifuObservation(packet, {});
// @ts-expect-error Common ports/setters are not implemented by this read-only codec increment.
packet.setVoltage(20);
createOpenLifuDecoder().feed(packet.raw, (p) => {
  const address: number = p.address;
  void address;
  return false;
});
void wrong;
declare const port: OpenLifuPort & { nativeTool(): number };
const source = {
  targetUserId: "u",
  connectionId: "c",
  deviceId: "d",
  transport: "serial",
};
async function consume() {
  const consoleDevice = await connectOpenLifu({
    component: "console",
    source,
    openPort: () => port,
  });
  const voltage = await consoleDevice.query("voltage");
  const value: number = voltage.observation.value;
  const native: number = consoleDevice.api.port().nativeTool();
  const preset = await consoleDevice.query("preset", { index: 3 });
  const selected: number | null | undefined =
    preset.observation.entry?.selectedIndex;
  // @ts-expect-error A transmitter trigger read is not a console method.
  consoleDevice.query("trigger");
  // @ts-expect-error Preset reads require an explicit native index.
  consoleDevice.query("preset");
  // @ts-expect-error Voltage does not accept arbitrary native controls/selectors.
  consoleDevice.query("voltage", { setHv: true });
  // @ts-expect-error Fan selection permits only0/1.
  consoleDevice.query("fanSpeed", { fan: 2 });
  const tx = await connectOpenLifu({
    component: "transmitter",
    source,
    openPort: () => port,
  });
  const trigger = await tx.query("trigger");
  const count = await tx.query("moduleCount");
  const modules: number = count.observation.value;
  const ambient = await tx.query("ambientTemperature");
  const sensor: "ambient" = ambient.observation.sensor;
  const frequency: number | undefined =
    trigger.observation.native.TriggerFrequencyHz;
  // @ts-expect-error Voltage is a console observation.
  tx.query("voltage");
  const definition = openLifuDevice(
    { component: "console", source, openPort: () => port },
    { temperature: "primary", profile: "version" },
  );
  const common = createHealthApi({ probe: definition }).device("probe");
  await common.start({});
  const r = await common.getTemperature();
  if (r.status === "ok") {
    const sensor: "primary" | "secondary" = r.data.temperature.sensor;
    const bits: number = r.data.temperature.bits;
    const command: number = r.raw.request.command;
    void [sensor, bits, command];
  }
  const tool: number = common.api.connection().api.port().nativeTool();
  // @ts-expect-error Body/PPG getters are not offered by this selected common definition.
  definition.getPpg();
  openLifuDevice(
    { component: "console", source, openPort: () => port },
    // @ts-expect-error A transmitter temperature cannot be mapped on a console.
    { temperature: "core" },
  );
  // @ts-expect-error Device selectors must be pinned by the host,not remote setup.
  common.start({ component: "transmitter" });
  encodeOpenLifuQuery("console", "preset", 1, { index: 3 });
  // @ts-expect-error No arbitrary native opcode in the read-query encoder.
  encodeOpenLifuQuery("console", 0x33, 1);
  void [value, native, selected, frequency, tool, modules, sensor];
}
void consume;
type Missing<C extends OpenLifuComponent> = {
  [K in OpenLifuQueryName<C>]: [OpenLifuQueryObservation<C, K>] extends [never]
    ? K
    : never;
}[OpenLifuQueryName<C>];
type Assert<T extends true> = T;
type AllConsoleOutputs = Assert<
  [Missing<"console">] extends [never] ? true : false
>;
type AllTransmitterOutputs = Assert<
  [Missing<"transmitter">] extends [never] ? true : false
>;

import { openLifuCrc16 } from "./codec.js";
import {
  OpenLifuError as E,
  type OpenLifuComponent,
  type OpenLifuObservation,
} from "./types.js";
/** Internal own-data configuration snapshot. Accessors and unknown/symbol keys are rejected before I/O. */
export function fields(
  value: unknown,
  allowed: readonly string[],
): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new E("input");
  const result: Record<string, unknown> = {};
  for (const k of Reflect.ownKeys(value)) {
    const d = Object.getOwnPropertyDescriptor(value, k)!;
    if (typeof k !== "string" || !allowed.includes(k) || !("value" in d))
      throw new E("input");
    result[k] = d.value;
  }
  return result;
}
export function integer(n: unknown, min: number, max: number): number {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new E("input");
  return n;
}
/** Only reviewed empty-payload read requests. No arbitrary opcode,payload,write,discovery,arm or power operation. */
export const openLifuReadQueries = /* @__PURE__ */ (() => {
  const query = <
    K extends string,
    A extends "none" | "module" | "index" | "fan",
  >(
    packetType: number,
    command: number,
    kind: K,
    args: A,
  ) => Object.freeze({ packetType, command, kind, args });
  const shared = {
    version: query(0xe2, 2, "version", "module"),
    hardwareId: query(0xe2, 5, "hardware-id", "module"),
  };
  return Object.freeze({
    transmitter: Object.freeze({
      ...shared,
      coreTemperature: query(0xea, 6, "temperature", "module"),
      ambientTemperature: query(0xea, 7, "temperature", "module"),
      trigger: query(0xea, 0x14, "trigger", "none"),
      moduleCount: query(0xea, 0x1a, "module-count", "none"),
      legacyModuleCount: query(0xe6, 0x2c, "module-count", "none"),
      moduleMode: query(0xea, 0x1b, "module-mode", "module"),
      delayProfile: query(0xea, 0x1e, "delay-profile", "module"),
      patternProfile: query(0xea, 0x29, "pattern-profile", "module"),
      preset: query(0xea, 0x50, "transmitter-preset", "index"),
      presetCapacity: query(0xea, 0x55, "preset-capacity", "none"),
    }),
    console: Object.freeze({
      ...shared,
      primaryTemperature: query(0xeb, 0x37, "temperature", "none"),
      secondaryTemperature: query(0xeb, 0x38, "temperature", "none"),
      voltage: query(0xeb, 0x32, "voltage", "none"),
      fanSpeed: query(0xeb, 0x3a, "fan", "fan"),
      hvStatus: query(0xeb, 0x3d, "rail-state", "none"),
      rail12VStatus: query(0xeb, 0x3e, "rail-state", "none"),
      rgb: query(0xeb, 0x3c, "led-state", "none"),
      voltageMonitor: query(0xeb, 0x40, "voltage-monitor", "none"),
      preset: query(0xeb, 0x44, "console-preset", "index"),
    }),
  });
})();
type Table = typeof openLifuReadQueries;
export type OpenLifuQueryName<C extends OpenLifuComponent> = keyof Table[C] &
  string;
type Descriptor<
  C extends OpenLifuComponent,
  K extends OpenLifuQueryName<C>,
> = Table[C][K];
type ArgsKind<C extends OpenLifuComponent, K extends OpenLifuQueryName<C>> =
  Descriptor<C, K> extends { args: infer A } ? A : never;
/** Module indices are native address bytes 0..255,not detected I2C IDs. Preset index is required (0..255).
 * Console fan defaults to0 and permits only0/1. Absent module defaults to0;there is no automatic all-module sweep. */
export type OpenLifuQueryArgs<
  C extends OpenLifuComponent,
  K extends OpenLifuQueryName<C>,
> =
  ArgsKind<C, K> extends "index"
    ? [options: { readonly index: number }]
    : ArgsKind<C, K> extends "module"
      ? [options?: { readonly module?: number }]
      : ArgsKind<C, K> extends "fan"
        ? [options?: { readonly fan?: 0 | 1 }]
        : [];
type NarrowKind<O, K> = O extends { kind: infer Native }
  ? K extends Native
    ? O & { readonly kind: K }
    : never
  : never;
export type OpenLifuQueryObservation<
  C extends OpenLifuComponent,
  K extends OpenLifuQueryName<C>,
> = NarrowKind<
  OpenLifuObservation<C>,
  Descriptor<C, K> extends { kind: infer T } ? T : never
> &
  (K extends `${infer S}Temperature`
    ? { readonly sensor: S }
    : K extends "hvStatus"
      ? { readonly rail: "hv" }
      : K extends "rail12VStatus"
        ? { readonly rail: "12v" }
        : unknown);
export function queryDescriptor(component: unknown, name: unknown) {
  if (component !== "transmitter" && component !== "console")
    throw new E("input");
  const table = openLifuReadQueries[component];
  if (typeof name !== "string" || !Object.hasOwn(table, name))
    throw new E("input");
  return table[name as keyof typeof table] as {
    readonly packetType: number;
    readonly command: number;
    readonly kind: string;
    readonly args: string;
  };
}
/** Encode one reviewed native read query. Exact12 bytes,empty payload,CCITT-FALSE.
 * Packet ID1..65534 follows the selected SDK's counter range. No raw command escape hatch. */
export function encodeOpenLifuQuery<
  C extends OpenLifuComponent,
  K extends OpenLifuQueryName<C>,
>(
  component: C,
  name: K,
  packetId: number,
  ...args: OpenLifuQueryArgs<C, K>
): Uint8Array {
  const d = queryDescriptor(component, name);
  integer(packetId, 1, 65534);
  if (args.length > 1 || (d.args === "none" && args.length))
    throw new E("input");
  let address = 0,
    reserved = 0;
  if (d.args !== "none") {
    const o = fields(args[0] === undefined ? {} : args[0], [d.args]);
    if (d.args === "index") reserved = integer(o.index, 0, 255);
    else if (d.args === "module")
      address = integer(o.module === undefined ? 0 : o.module, 0, 255);
    else address = integer(o.fan === undefined ? 0 : o.fan, 0, 1);
  }
  const raw = new Uint8Array([
    0xaa,
    packetId >>> 8,
    packetId & 255,
    d.packetType,
    d.command,
    address,
    reserved,
    0,
    0,
    0,
    0,
    0xdd,
  ]);
  const crc = openLifuCrc16(raw.subarray(1, 9));
  raw[9] = crc >>> 8;
  raw[10] = crc & 255;
  return raw;
}
/** Suggested authorized USB-serial selection/configuration;not firmware or identity detection. */
export const openLifuSerialConfig = /* @__PURE__ */ Object.freeze({
  baudRate: 921600,
  dataBits: 8 as const,
  stopBits: 1 as const,
  parity: "none" as const,
  flowControl: "none" as const,
  usbVendorId: 0x0483,
  transmitterProductId: 0x57af,
  consoleProductId: 0x57a0,
});

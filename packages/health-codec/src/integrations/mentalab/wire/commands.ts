import { mwBytes, mwInteger, mwObject } from "./codec.js";
import { MentalabWireError } from "./types.js";
import type {
  MentalabCommand,
  MentalabEncodedCommand,
} from "./native-types.js";

export function encodeMentalabCommand(
  input: MentalabCommand,
  commandStamp: Uint8Array,
): MentalabEncodedCommand {
  const c = mwObject(input),
    stamp = mwBytes(commandStamp);
  if (stamp.length !== 4) throw new MentalabWireError("input");
  const keys =
    c.kind === "samplingRate"
      ? ["kind", "sampleRateHz"]
      : c.kind === "impedance"
        ? ["kind", "enabled"]
        : c.kind === "testSignal"
          ? ["kind", "channelMask"]
          : ["kind"];
  if (
    Object.keys(c).length !== keys.length ||
    Object.keys(c).some((k) => !keys.includes(k))
  )
    throw new MentalabWireError("input");
  let opcode: number, param: number;
  switch (c.kind) {
    case "samplingRate": {
      const rates = [250, 500, 1000, 2000, 4000, 8000, 16000],
        index = rates.indexOf(c.sampleRateHz as number);
      if (index < 0) throw new MentalabWireError("input");
      opcode = 0xa1;
      param = index + 1;
      break;
    }
    case "impedance":
      if (typeof c.enabled !== "boolean") throw new MentalabWireError("input");
      opcode = c.enabled ? 0xa7 : 0xa6;
      param = 0;
      break;
    case "testSignal":
      opcode = 0xaa;
      param = mwInteger(c.channelMask, 0, 255);
      break;
    case "formatMemory":
      opcode = 0xa3;
      param = 0;
      break;
    case "resetSettings":
      opcode = 0xa8;
      param = 0;
      break;
    default:
      throw new MentalabWireError("input");
  }
  const bytes = Uint8Array.of(
    0xa0,
    0,
    10,
    0,
    0,
    0,
    0,
    0,
    opcode,
    param,
    0xaf,
    0xbe,
    0xad,
    0xde,
  );
  bytes.set(stamp, 4);
  return { command: c as unknown as MentalabCommand, opcode, bytes };
}
/** Exact source byte truncation,not a clock conversion or synchronization statement. */
export function mentalabCommandStamp(unixNanoseconds: bigint): Uint8Array {
  if (
    typeof unixNanoseconds !== "bigint" ||
    unixNanoseconds < 0n ||
    unixNanoseconds > 0xffffffffffffffffn
  )
    throw new MentalabWireError("input");
  const hex = unixNanoseconds.toString(16).slice(0, 8).padStart(8, "0");
  return Uint8Array.from({ length: 4 }, (_, i) =>
    parseInt(hex.slice(i * 2, i * 2 + 2), 16),
  );
}
export function mentalabUsbStreamCommand(start: boolean): Uint8Array {
  if (typeof start !== "boolean") throw new MentalabWireError("input");
  const b = new Uint8Array(14);
  b.fill(start ? 0xe4 : 0xe5, 0, 10);
  b.set([0xaf, 0xbe, 0xad, 0xde], 10);
  return b;
}

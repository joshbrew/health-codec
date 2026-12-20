import { viatomBytes, decodeViatomLive } from "../../codec.js";
import { ViatomError } from "../../types.js";
import { decodeViatomS3Data } from "../../oxy-s3/codec.js";
import type { ViatomS3Parameters } from "../../oxy-s3/types.js";
import type { ViatomOxyA5Config } from "./types.js";
/** doae.dofg reads through byte11,despite the dispatcher's weaker nine-byte guard. Require complete data.
 * Neither the UTC byte,averaging field nor storage interval gains an invented physical unit. */
export function decodeViatomOxyA5Config(input: Uint8Array): ViatomOxyA5Config {
  const raw = viatomBytes(input, 12, 8192);
  return {
    profile: "oxy-a5-config12-sdk139",
    switches: raw[0],
    spo2Switch: { bit0: !!(raw[0] & 1), bit1: !!(raw[0] & 2) },
    heartRateSwitch: { bit4: !!(raw[0] & 16), bit5: !!(raw[0] & 32) },
    unknownSwitchBits: raw[0] & 0xcc,
    spo2Threshold: raw[1],
    pulseLow: raw[2],
    pulseHigh: raw[3],
    motor: raw[4],
    buzzer: raw[5],
    displayMode: raw[6],
    brightness: raw[7],
    storageIntervalRaw: raw[8],
    utcRaw: raw[9],
    autoSwitchRaw: raw[10],
    algorithmAveragingTimeRaw: raw[11],
    extensions: raw.subarray(12),
    raw,
  };
}
/** Same native doad.final parameter layout as automatic17;one canonical field/sleep decoder. */
export function decodeViatomOxyA5Parameters(
  input: Uint8Array,
): ViatomS3Parameters {
  return decodeViatomS3Data(17, input) as ViatomS3Parameters;
}
/** Common dispatcher requires20 parameter bytes plus six-byte offset/count wave header,even for zero samples. */
export function decodeViatomOxyA5Live(input: Uint8Array) {
  if (!(input instanceof Uint8Array) || input.length < 26)
    throw new ViatomError("format");
  return decodeViatomLive("oxy2", 4, input);
}

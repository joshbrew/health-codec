import { MendiError } from "./types.js";
import type { MendiSensor, MendiImu, MendiCalibration } from "./types.js";
export interface MendiCommandMessages {
  readonly sensor: MendiSensor;
  readonly imu: MendiImu;
  readonly calibration: MendiCalibration;
}
/** Typed V4 control encoding only;no radio access. All fields are explicitly encoded,including zero/false.
 * Register address/data/length and calibration bounds follow the selected schema's command conventions.
 * This does not acknowledge register state or make arbitrary firmware register values safe.
 */
export function encodeMendiCommand<K extends keyof MendiCommandMessages>(
  kind: K,
  input: MendiCommandMessages[K],
): Uint8Array {
  const names =
    kind === "sensor"
      ? ["read", "address", "data"]
      : kind === "imu"
        ? ["read", "address", "data"]
        : kind === "calibration"
          ? ["offset_l", "offset_r", "offset_p", "enable", "low_power_mode"]
          : undefined;
  if (
    !names ||
    !input ||
    typeof input !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(input))
  )
    throw new MendiError("input");
  const descriptors = Object.getOwnPropertyDescriptors(input);
  if (
    Reflect.ownKeys(input).length !== names.length ||
    names.some((n) => !descriptors[n] || !("value" in descriptors[n]))
  )
    throw new MendiError("input");
  const v: Record<string, unknown> = Object.fromEntries(
      names.map((name) => [name, descriptors[name].value]),
    ),
    out: number[] = [];
  const uint = (n: unknown, max: number) => {
    if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 0 || n > max)
      throw new MendiError("input");
    return n;
  };
  const boolean = (n: unknown) => {
    if (typeof n !== "boolean") throw new MendiError("input");
    return n ? 1 : 0;
  };
  const variable = (tag: number, n: number) => {
    out.push(tag);
    do {
      const b = n % 128;
      n = Math.floor(n / 128);
      out.push(b | (n ? 128 : 0));
    } while (n);
  };
  const fixed = (tag: number, n: number, float: boolean) => {
    const b = new Uint8Array(4),
      d = new DataView(b.buffer);
    if (float) d.setFloat32(0, n, true);
    else d.setUint32(0, n, true);
    out.push(tag, ...b);
  };
  if (kind === "sensor") {
    variable(8, boolean(v.read));
    variable(16, uint(v.address, 255));
    fixed(29, uint(v.data, 0xffffff), false);
  } else if (kind === "imu") {
    const data = v.data;
    if (!(data instanceof Uint8Array) || data.length > 10)
      throw new MendiError("input");
    const read = uint(v.read, 10);
    if (read > 0 && data.length) throw new MendiError("input");
    variable(8, read);
    variable(16, uint(v.address, 255));
    variable(26, data.length);
    out.push(...data);
  } else {
    for (const [i, k] of ["offset_l", "offset_r", "offset_p"].entries()) {
      const n = v[k];
      if (typeof n !== "number" || !Number.isFinite(n) || n < -127 || n > 127)
        throw new MendiError("input");
      fixed((i + 1) * 8 + 5, n, true);
    }
    variable(32, boolean(v.enable));
    variable(40, boolean(v.low_power_mode));
  }
  return Uint8Array.from(out);
}

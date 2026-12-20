import { mrdTypes } from "./schema.js";
import {
  MrdError,
  type MrdOptions,
  type MrdNumericType,
  type MrdTypedArrays,
} from "./types.js";
export const fail = (
  code: ConstructorParameters<typeof MrdError>[0],
): never => {
  throw new MrdError(code);
};
export const bound = (n: number | undefined, def: number, max: number) => {
  n ??= def;
  return Number.isSafeInteger(n) && n > 0 && n <= max ? n : fail("input");
};
export function limits(options: MrdOptions) {
  if (
    !options ||
    !["binary", "ndjson"].includes(options.format) ||
    (options.protocol !== undefined &&
      !["Mrd", "MrdNoiseCovariance"].includes(options.protocol))
  )
    fail("input");
  return {
    maxRecordBytes: bound(options.maxRecordBytes, 16777216, 268435456),
    maxDecodedBytes: bound(options.maxDecodedBytes, 67108864, 268435456),
    maxSchemaBytes: bound(options.maxSchemaBytes, 1048576, 16777216),
    maxStringBytes: bound(options.maxStringBytes, 1048576, 16777216),
    maxValues: bound(options.maxValues, 1048576, 8388608),
    maxChunkBytes: bound(options.maxChunkBytes, 65536, 16777216),
    maxDimensions: bound(options.maxDimensions, 16, 32),
    maxDepth: bound(options.maxDepth, 64, 128),
  };
}
export type Limits = ReturnType<typeof limits>;
export type Ref =
  | string
  | null
  | readonly (Ref | { readonly tag: string; readonly type: Ref })[]
  | {
      readonly name?: string;
      readonly typeArguments?: readonly Ref[];
      readonly vector?: { readonly items: Ref; readonly length?: number };
      readonly map?: { readonly keys: Ref; readonly values: Ref };
      readonly array?: {
        readonly items: Ref;
        readonly dimensions?:
          | number
          | readonly { readonly name?: string; readonly length?: number }[];
      };
    };
export interface Definition {
  readonly name: string;
  readonly type?: Ref;
  readonly fields?: readonly { readonly name: string; readonly type: Ref }[];
  readonly values?: readonly {
    readonly symbol: string;
    readonly value: number;
  }[];
  readonly base?: string;
  readonly typeParameters?: readonly string[];
}
export const definitions = mrdTypes as unknown as Readonly<
  Record<string, Definition>
>;
export type Env = Readonly<Record<string, Ref>>;
export const range: Readonly<Record<string, readonly [bigint, bigint]>> = {
  int8: [-128n, 127n],
  uint8: [0n, 255n],
  int16: [-32768n, 32767n],
  uint16: [0n, 65535n],
  int32: [-2147483648n, 2147483647n],
  uint32: [0n, 4294967295n],
  int64: [-(1n << 63n), (1n << 63n) - 1n],
  uint64: [0n, (1n << 64n) - 1n],
  size: [0n, (1n << 64n) - 1n],
};
export const numeric: Readonly<
  Record<
    MrdNumericType,
    {
      readonly bytes: number;
      readonly components: 1 | 2;
      readonly ctor:
        | typeof Float32Array
        | typeof Float64Array
        | typeof Int8Array
        | typeof Uint8Array
        | typeof Int16Array
        | typeof Uint16Array
        | typeof Int32Array
        | typeof Uint32Array
        | typeof BigInt64Array
        | typeof BigUint64Array;
    }
  >
> = {
  int8: { bytes: 1, components: 1, ctor: Int8Array },
  uint8: { bytes: 1, components: 1, ctor: Uint8Array },
  int16: { bytes: 2, components: 1, ctor: Int16Array },
  uint16: { bytes: 2, components: 1, ctor: Uint16Array },
  int32: { bytes: 4, components: 1, ctor: Int32Array },
  uint32: { bytes: 4, components: 1, ctor: Uint32Array },
  int64: { bytes: 8, components: 1, ctor: BigInt64Array },
  uint64: { bytes: 8, components: 1, ctor: BigUint64Array },
  float32: { bytes: 4, components: 1, ctor: Float32Array },
  float64: { bytes: 8, components: 1, ctor: Float64Array },
  complexfloat32: { bytes: 4, components: 2, ctor: Float32Array },
  complexfloat64: { bytes: 8, components: 2, ctor: Float64Array },
};
export function substitute(t: Ref, env: Env): Ref {
  return typeof t === "string" && Object.hasOwn(env, t) ? env[t] : t;
}
export function argumentsFor(
  d: Definition,
  args: readonly Ref[],
  env: Env,
): Env {
  if (args.length !== (d.typeParameters?.length ?? 0)) return fail("schema");
  return Object.fromEntries(
    args.map((t, i) => [d.typeParameters![i], substitute(t, env)]),
  );
}
export class Budget {
  values = 0;
  bytes = 0;
  constructor(readonly limits: Limits) {}
  add(count: number, bytes = count * 16) {
    if (
      !Number.isSafeInteger(count) ||
      count < 0 ||
      !Number.isSafeInteger(bytes) ||
      bytes < 0 ||
      this.values + count > this.limits.maxValues ||
      this.bytes + bytes > this.limits.maxDecodedBytes
    )
      fail("bounds");
    this.values += count;
    this.bytes += bytes;
  }
  depth(n: number) {
    if (n > this.limits.maxDepth) fail("bounds");
  }
  shape(shape: readonly bigint[]) {
    if (
      shape.length > this.limits.maxDimensions ||
      shape.some((v) => v < 0n || v > range.uint64[1])
    )
      fail("bounds");
    const n = shape.reduce((a, b) => a * b, 1n);
    if (n > BigInt(this.limits.maxValues)) fail("bounds");
    return Number(n);
  }
}
/** Flat allocation occurs only after shape/products and the aggregate decoded budget pass. */
export function arrayStorage(
  type: MrdNumericType,
  count: number,
  budget: Budget,
): MrdTypedArrays[MrdNumericType] {
  const d = numeric[type];
  budget.add(count, count * d.bytes * d.components);
  return new d.ctor(count * d.components);
}
export const utf8 = (bytes: Uint8Array) => {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      bytes,
    );
  } catch {
    return fail("format");
  }
};

import { IntersonRfError as E } from "./types.js";
/** Bound and own provider DTO values without serializing RF or guessing clocks. No getters/toJSON/iterators run. */
export function intersonNativeSnapshot<T>(
  input: T,
  limits: { bytes: number; nodes: number; depth: number },
): { value: T; bytes: number } {
  let bytes = 0,
    nodes = 0;
  const active = new Set<object>(),
    buffers = new Map<ArrayBuffer, ArrayBuffer>();
  const abBytes = Object.getOwnPropertyDescriptor(
      ArrayBuffer.prototype,
      "byteLength",
    )!.get!,
    typed = Object.getPrototypeOf(Uint8Array.prototype);
  const tg = (key: string, v: object) =>
    Object.getOwnPropertyDescriptor(typed, key)!.get!.call(v);
  const dg = (key: string, v: object) =>
    Object.getOwnPropertyDescriptor(DataView.prototype, key)!.get!.call(v);
  const cloneBuffer = (buffer: ArrayBuffer) => {
    let owned = buffers.get(buffer);
    if (!owned) {
      const size = abBytes.call(buffer);
      charge(size);
      owned = new ArrayBuffer(size);
      new Uint8Array(owned).set(new Uint8Array(buffer));
      buffers.set(buffer, owned);
    }
    return owned;
  };
  const charge = (n: number) => {
    bytes += n;
    if (bytes > limits.bytes) throw new E("capacity");
  };
  const walk = (v: unknown, depth: number): unknown => {
    if (++nodes > limits.nodes || depth > limits.depth) throw new E("capacity");
    if (v === undefined) return v;
    if (v === null || typeof v === "boolean" || typeof v === "number") {
      charge(8);
      return v;
    }
    if (typeof v === "bigint") {
      if (v >= -0x8000000000000000n && v <= 0xffffffffffffffffn) {
        charge(16);
        return v;
      }
      const remaining = limits.bytes - bytes - 8;
      if (remaining < 0) throw new E("capacity");
      const boundary = 1n << BigInt(remaining * 8);
      if (v >= boundary || v <= -boundary) throw new E("capacity");
      charge(8 + Math.ceil(v.toString(16).length / 2));
      return v;
    }
    if (typeof v === "string") {
      charge(v.length * 2 + 16);
      return v;
    }
    if (typeof v !== "object") throw new E("invalid-output");
    if (v instanceof ArrayBuffer) {
      if (Object.getPrototypeOf(v) !== ArrayBuffer.prototype)
        throw new E("invalid-output");
      charge(32);
      return cloneBuffer(v);
    }
    if (ArrayBuffer.isView(v)) {
      const dv = Object.getPrototypeOf(v) === DataView.prototype,
        buffer = (dv ? dg("buffer", v) : tg("buffer", v)) as ArrayBuffer,
        offset = (dv ? dg("byteOffset", v) : tg("byteOffset", v)) as number,
        size = (dv ? dg("byteLength", v) : tg("byteLength", v)) as number;
      if (!(buffer instanceof ArrayBuffer)) throw new E("invalid-output");
      charge(32);
      if (dv) return new DataView(cloneBuffer(buffer), offset, size);
      const constructors = [
        Int8Array,
        Uint8Array,
        Uint8ClampedArray,
        Int16Array,
        Uint16Array,
        Int32Array,
        Uint32Array,
        Float32Array,
        Float64Array,
        BigInt64Array,
        BigUint64Array,
      ];
      const ctor = constructors.find(
        (c) => Object.getPrototypeOf(v) === c.prototype,
      );
      if (!ctor) throw new E("invalid-output");
      return new ctor(
        cloneBuffer(buffer),
        offset,
        size / ctor.BYTES_PER_ELEMENT,
      );
    }
    if (active.has(v)) throw new E("invalid-output");
    active.add(v);
    try {
      const array = Array.isArray(v),
        proto = Object.getPrototypeOf(v);
      if (
        array
          ? proto !== Array.prototype
          : proto !== Object.prototype && proto !== null
      )
        throw new E("invalid-output");
      const length = array ? (v as unknown[]).length : 0;
      if (array && length > limits.nodes - nodes) throw new E("capacity");
      const keys = Reflect.ownKeys(v);
      if (keys.length > limits.nodes - nodes + 1) throw new E("capacity");
      charge(32);
      const out: unknown[] | Record<string, unknown> = array
        ? []
        : Object.create(proto);
      if (array) {
        if (length > limits.nodes - nodes) throw new E("capacity");
        if (keys.length !== length + 1) throw new E("invalid-output");
      }
      for (const key of keys) {
        if (array && key === "length") continue;
        const d = Object.getOwnPropertyDescriptor(v, key)!;
        if (
          typeof key !== "string" ||
          !d.enumerable ||
          !("value" in d) ||
          (array &&
            (!Number.isSafeInteger(Number(key)) ||
              Number(key) < 0 ||
              Number(key) >= length ||
              String(Number(key)) !== key))
        )
          throw new E("invalid-output");
        charge(key.length * 2 + 16);
        Object.defineProperty(out, key, {
          value: walk(d.value, depth + 1),
          enumerable: true,
          writable: false,
          configurable: false,
        });
      }
      return Object.freeze(out);
    } finally {
      active.delete(v);
    }
  };
  return { value: walk(input, 0) as T, bytes };
}

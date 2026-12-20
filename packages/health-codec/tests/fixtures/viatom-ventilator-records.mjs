import { ventilatorPeer, ventilatorFrame } from "./viatom-ventilator.mjs";
export function ventilatorRecordList() {
  const b = new Uint8Array(33),
    d = new DataView(b.buffer);
  d.setUint32(0, 4294967295, true);
  b[4] = 1;
  b.fill(165, 5, 10);
  d.setUint16(10, 2, true);
  d.setUint32(12, 0, true);
  d.setUint32(16, 4294967295, true);
  b.set([165, 166], 20);
  d.setUint32(22, 2147483648, true);
  d.setUint32(26, 1690000000, true);
  b.set([167, 168, 169], 30);
  return b;
}
export function ventilatorStatistics() {
  const b = new Uint8Array(317),
    d = new DataView(b.buffer);
  b[0] = 255;
  b[1] = 254;
  b.fill(165, 2, 10);
  b.fill(166, 70, 74);
  for (let i = 0; i < 15; i++)
    d.setUint32(
      10 + i * 4,
      [0, 4294967295, 2147483648, 16777219, 123456789][i % 5],
      true,
    );
  for (let i = 0; i < 60; i++)
    d.setUint32(
      74 + i * 4,
      [4294967295, 2147483648, 16777219, 16777221, 123456789][i % 5],
      true,
    );
  b.set([167, 168, 169], 314);
  return b;
}
/** Owns a synthetic logical write link; no SDK/backend or real firmware. */
export function ventilatorRecordPeer({
  bytes = ventilatorStatistics(),
  chunkSize = 71,
  declaredSize = bytes.length,
  empty = false,
  overshoot = false,
  errorCommand,
  errorType = 224,
  shortList = false,
  shortStart = false,
  holdCommand,
} = {}) {
  const p = ventilatorPeer(),
    original = p.link.write;
  let pending = new Uint8Array();
  p.state.physicalWrites = [];
  p.link.write = async (part) => {
    p.state.physicalWrites.push(part.slice());
    const joined = new Uint8Array(pending.length + part.length);
    joined.set(pending);
    joined.set(part, pending.length);
    pending = joined;
    if (
      pending.length < 7 ||
      pending.length < 8 + (pending[5] | (pending[6] << 8))
    )
      return;
    const b = pending;
    pending = new Uint8Array();
    if (![49, 50, 51, 52].includes(b[1])) return original(b);
    p.state.calls.push(b.slice());
    let payload = new Uint8Array(),
      type = 1;
    if (b[1] === errorCommand) type = errorType;
    else if (b[1] === 49)
      payload = shortList
        ? ventilatorRecordList().slice(0, 23)
        : ventilatorRecordList();
    else if (b[1] === 50) {
      payload = new Uint8Array(shortStart ? 3 : 6);
      if (!shortStart)
        new DataView(payload.buffer).setUint32(0, declaredSize, true);
      if (payload.length > 4) payload.set([165, 166], 4);
    } else if (b[1] === 51) {
      const offset = new DataView(b.buffer, b.byteOffset + 7, 4).getUint32(
        0,
        true,
      );
      payload = empty
        ? new Uint8Array()
        : overshoot
          ? new Uint8Array(bytes.length + 1)
          : bytes.slice(offset, offset + chunkSize);
    } else payload = Uint8Array.of(165, 166);
    const raw = ventilatorFrame(b[1], payload, type),
      emit = () => {
        p.emitRaw(raw.slice(0, 5));
        p.emitRaw(raw.slice(5));
      };
    if (b[1] === holdCommand) p.state.held = emit;
    else emit();
  };
  return p;
}

export const options = { profile: "philips-data-export-2015-08", contextId: 2 };
export const join = (...parts) => Uint8Array.from(parts.flatMap((p) => [...p]));
export const u16 = (n) => Uint8Array.of(n >>> 8, n & 255);
export const u32 = (n) =>
  Uint8Array.of(n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
export const list = (...parts) =>
  join(
    u16(parts.length),
    u16(parts.reduce((n, p) => n + p.length, 0)),
    ...parts,
  );
export const attr = (id, value) => join(u16(id), u16(value.length), value);
export const numeric = (word = 0xfd007d00, state = 0) =>
  join(u16(0x4182), u16(state), u16(0x0aa0), u32(word));
export const wave = (samples = Uint8Array.of(0, 255, 128), state = 0) =>
  join(u16(0x0102), u16(state), u16(samples.length), samples);
export const object = () => join(u16(33), u16(7), u16(9));
export const observation = (...attrs) => join(u16(11), list(...attrs));
export const context = (...observations) => join(u16(7), list(...observations));
export function pollPayload({
  extended = true,
  contexts = [context(observation(attr(2384, numeric())))],
} = {}) {
  return join(
    u16(25),
    ...(extended ? [u16(65535)] : []),
    u32(0xfffffffe),
    new Uint8Array(8).fill(255),
    u16(1),
    u16(6),
    u16(0x0803),
    list(...contexts),
  );
}
export function packet({
  ro = 2,
  commandType = 7,
  payload,
  linkedState = 3,
  linkedCount = 1,
} = {}) {
  const p =
    payload ??
    (() => {
      const v = pollPayload();
      return join(object(), u16(61755), u16(v.length), v);
    })();
  const b = join(
    ...(ro === 5 ? [Uint8Array.of(linkedState, linkedCount)] : []),
    u16(41),
    u16(commandType),
    u16(p.length),
    p,
  );
  return join(u16(0xe100), u16(2), u16(ro), u16(b.length), b);
}

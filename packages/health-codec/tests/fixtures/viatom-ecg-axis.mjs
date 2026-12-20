import { ecgModelPeer } from "./viatom-ecg-models.mjs";
export const axisCounts = [-32768, -1, 0, 1, 32767];
export function axisPayload(values = axisCounts, rate = 255) {
  const b = Uint8Array.from(
      { length: 18 + values.length * 2 },
      (_, i) => (i * 13 + 7) & 255,
    ),
    d = new DataView(b.buffer);
  b[0] = rate;
  b[17] = values.length;
  values.forEach((n, i) => d.setInt16(18 + i * 2, n, true));
  return b;
}
export function axisPeer(model = "LEPU ER1", extra = {}, gatt) {
  const { payload = axisPayload(), respond, ...rest } = extra;
  return ecgModelPeer(
    model,
    {
      ...rest,
      respond: (q) => respond?.(q) ?? (q.command === 9 ? payload : undefined),
    },
    gatt,
  );
}

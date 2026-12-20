import { ecgModelPeer, modelCases } from "./viatom-ecg-models.mjs";
export function configPayload(family) {
  return family === "er1"
    ? Uint8Array.of(255, 150, 170)
    : family === "er2"
      ? Uint8Array.of(255, 128, 254, 0xff, 0xff)
      : Uint8Array.from({ length: 20 }, (_, i) =>
          i === 0 ? 255 : i === 1 ? 254 : i,
        );
}
export function configPeer(model = "ER1", extra = {}, gatt) {
  const family = modelCases.find((r) => r[0] === model)?.[2];
  return ecgModelPeer(
    model,
    {
      ...extra,
      respond: (q) => {
        const custom = extra.respond?.(q);
        if (custom !== undefined) return custom;
        if (q.command === (family === "er1" || family === "er2" ? 0 : 9))
          return configPayload(family);
        if (q.command === 0) return Uint8Array.of(2);
      },
    },
    gatt,
  );
}

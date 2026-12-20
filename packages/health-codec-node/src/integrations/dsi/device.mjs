import {
  dsiLslDevice,
  validateDsiConfig,
  DsiError,
} from "health-codec/local/dsi";
import { createLslSession } from "../../index.mjs";
import { createSource } from "health-codec";
/** Pinned native registration; imports do not load Koffi/liblsl or discover/connect a headset. */
export function dsiDevice(config, options) {
  const selected = validateDsiConfig(config),
    pinned = { ...options, source: createSource(options.source) };
  if (options.processing !== undefined) throw new DsiError("input");
  return dsiLslDevice(selected, {
    ...options,
    connect: (_input, _signal) =>
      createLslSession({
        ...pinned,
        selector: { property: "uid", value: selected.uid },
        includeXml: true,
      }),
  });
}

import {
  mentalabLslDevice,
  validateMentalabConfig,
  MentalabError,
} from "health-codec/local/mentalab";
import { createLslSession } from "../../index.mjs";
import { createSource } from "health-codec";
/** Inert registration. All native work stays in the explicit isolated liblsl backend. */
export function mentalabDevice(config, options) {
  const selected = validateMentalabConfig(config),
    pinned = { ...options, source: createSource(options.source) };
  if (options.processing !== undefined) throw new MentalabError("input");
  return mentalabLslDevice(selected, {
    ...options,
    connect: (_input, _signal) =>
      createLslSession({
        ...pinned,
        selector: { property: "uid", value: selected.uid },
        includeXml: true,
      }),
  });
}

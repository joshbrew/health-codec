import {
  tmsiLslDevice,
  validateTmsiConfig,
  TmsiError,
} from "health-codec/local/tmsi";
import { createSource } from "health-codec";
import { createLslSession } from "../../index.mjs";
/** Inert registration; existing isolated liblsl backend loads only on setup. No device SDK/publisher is started. */
export function tmsiDevice(config, options) {
  const selected = validateTmsiConfig(config),
    pinned = { ...options, source: createSource(options.source) };
  if (options.processing !== undefined) throw new TmsiError("input");
  return tmsiLslDevice(selected, {
    ...options,
    connect: (_input, _signal) =>
      createLslSession({
        ...pinned,
        selector: { property: "uid", value: selected.uid },
        includeXml: true,
      }),
  });
}

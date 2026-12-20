import {
  brainAccessLslDevice,
  validateBrainAccessConfig,
  BrainAccessError,
} from "health-codec/local/brainaccess";
import { createLslSession } from "../../index.mjs";
import { createSource } from "health-codec";
/** Inert pinned registration; liblsl/Koffi remain in the existing opt-in isolated backend. */
export function brainAccessDevice(config, options) {
  const selected = validateBrainAccessConfig(config),
    pinned = { ...options, source: createSource(options.source) };
  if (options.processing !== undefined) throw new BrainAccessError("input");
  return brainAccessLslDevice(selected, {
    ...options,
    connect: (_input, _signal) =>
      createLslSession({
        ...pinned,
        selector: { property: "uid", value: selected.uid },
        includeXml: true,
      }),
  });
}

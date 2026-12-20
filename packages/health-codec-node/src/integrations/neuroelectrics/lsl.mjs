import { createSource } from "health-codec";
import {
  neuroelectricsLslSourceDevice,
  validateNeuroelectricsLslConfig,
  NeuroelectricsLslError as E,
} from "health-codec/local/neuroelectrics/lsl";
import { createLslSession } from "../../index.mjs";
/** Inert registration of one exact native outlet; no name/source-ID guessing or mandatory backend until start. */
export function neuroelectricsLslDevice(config, options) {
  const selected = validateNeuroelectricsLslConfig(config),
    pinned = { ...options, source: createSource(options.source) };
  if (
    options.selector !== undefined ||
    options.includeXml !== undefined ||
    options.processing !== undefined
  )
    throw new E("input");
  return neuroelectricsLslSourceDevice(selected, {
    ...pinned,
    connect: (input) => {
      if (
        !input ||
        typeof input !== "object" ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(input)) ||
        Reflect.ownKeys(input).length
      )
        throw new E("input");
      const {
        maxSamples,
        maxValues,
        maxRetainedBytes,
        emptyPollMs,
        maxEmptyPollMs,
        ...native
      } = pinned;
      return createLslSession({
        ...native,
        selector: { property: "uid", value: selected.uid },
        includeXml: true,
      });
    },
  });
}

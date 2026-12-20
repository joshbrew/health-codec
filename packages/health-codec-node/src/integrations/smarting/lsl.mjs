import { createSource } from "health-codec";
import {
  smartingLslSourceDevice,
  validateSmartingLslConfig,
  SmartingLslError as E,
  smartingLslMarkerSourceDevice,
  validateSmartingLslMarkerConfig,
} from "health-codec/local/smarting";
import { createLslSession } from "../../index.mjs";
/** Inert host-pinned observed outlet;native liblsl/FFI stay optional until explicitly started. No device/SDK controls or receiver DSP. */
export function smartingLslDevice(config, options) {
  return definition(
    smartingLslSourceDevice,
    validateSmartingLslConfig(config),
    options,
  );
}
/** Explicit observed single-row marker inlet. Int32 is opt-in interoperability,not assumed vendor acceptance. */
export function smartingLslMarkerDevice(config, options) {
  return definition(
    smartingLslMarkerSourceDevice,
    validateSmartingLslMarkerConfig(config),
    options,
  );
}
function definition(factory, selected, options) {
  const pinned = { ...options, source: createSource(options.source) };
  if (
    options.selector !== undefined ||
    options.includeXml !== undefined ||
    options.processing !== undefined
  )
    throw new E("input");
  return factory(selected, {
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
        maxEvents,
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

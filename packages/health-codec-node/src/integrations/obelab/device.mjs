import { nirsitDevice as defineNirsit } from "health-codec/local/obelab";
import { createLslSession } from "../../index.mjs";
/** One existing isolated native LSL owner;no vendor SDK/direct BLE decoder or default channel order. */
export function nirsitDevice(config, options = {}) {
  const uid = config.uid;
  return defineNirsit(config, {
    ...options,
    connect: (input) =>
      createLslSession({
        ...input,
        selector: { property: "uid", value: uid },
        includeXml: true,
      }),
  });
}

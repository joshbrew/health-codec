import { nirsDevice as createNirsDefinition } from "health-codec/local/nirs";
import { createLslSession } from "../../index.mjs";
/** One owned native inlet/worker selected by the declared exact UID. Vendor acquisition remains in NIRStar/Aurora/OxySoft/etc;no vendor SDK or per-sample worker is loaded. */
export function nirsDevice(config, options = {}) {
  const uid = config.uid;
  return createNirsDefinition(config, {
    ...options,
    connect: (input) =>
      createLslSession({
        ...input,
        selector: { property: "uid", value: uid },
        includeXml: true,
      }),
  });
}

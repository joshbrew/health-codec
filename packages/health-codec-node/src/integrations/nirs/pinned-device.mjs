import { createLslSession } from "../lsl/session.mjs";
import { defaults } from "../../limits.mjs";
import {
  nativeObject,
  nativeInteger,
  nativePath,
} from "../../transports/process/native-validation.mjs";
class NirsSetupError extends Error {
  constructor(code) {
    super("NIRS setup: " + code);
    this.code = code;
  }
}
/** Host-approved one-inlet native setup. No library/process load until empty start. */
export function pinnedNirsLslDevice(config, input, define) {
  // Read a data property once. A getter must not select a different UID for the
  // native opener than the family profile subsequently validates.
  const uidProperty =
    config && typeof config === "object"
      ? Object.getOwnPropertyDescriptor(config, "uid")
      : undefined;
  if (
    !uidProperty ||
    !("value" in uidProperty) ||
    typeof uidProperty.value !== "string" ||
    !uidProperty.value.length ||
    uidProperty.value.length > 1024 ||
    /[\x00-\x1f\x7f]/.test(uidProperty.value)
  )
    throw new NirsSetupError("input");
  const uid = uidProperty.value;
  const o = nativeObject(
      input,
      [
        "native",
        "emptyPollMs",
        "maxEmptyPollMs",
        "maxSamples",
        "maxPoints",
        "maxRetainedBytes",
        "validateDescriptor",
      ],
      NirsSetupError,
    ),
    native = nativeObject(
      o.native,
      [
        "libraryPath",
        "source",
        "batchSamples",
        "capacitySamples",
        "timeoutMs",
        "leaseMs",
        "resolveTimeoutMs",
      ],
      NirsSetupError,
    );
  const path = nativePath(native.libraryPath, NirsSetupError),
    s = nativeObject(
      native.source,
      ["targetUserId", "connectionId", "deviceId", "transport"],
      NirsSetupError,
    );
  for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (
      typeof s[k] !== "string" ||
      !s[k].trim() ||
      s[k].length > 256 ||
      s[k].includes("\0")
    )
      throw new NirsSetupError("input");
  const fixed = {
    ...native,
    ...defaults(native),
    libraryPath: path,
    source: Object.freeze({ ...s }),
  };
  if (native.resolveTimeoutMs !== undefined)
    fixed.resolveTimeoutMs = nativeInteger(
      native.resolveTimeoutMs,
      1,
      30000,
      NirsSetupError,
    );
  const { native: _unused, ...limits } = o;
  return define(config, {
    ...limits,
    connect: (setup) => {
      nativeObject(setup, [], NirsSetupError);
      return createLslSession({
        ...fixed,
        selector: { property: "uid", value: uid },
        includeXml: true,
      });
    },
  });
}

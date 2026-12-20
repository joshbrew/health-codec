import {
  eyeLinkSchemas,
  eyeLinkEyeSchema,
  eyeLinkClock,
} from "../../dist/local/eyelink.js";
export const source = {
  targetUserId: "owner",
  connectionId: "selected-eye",
  deviceId: "explicit-tracker",
  transport: "native",
};
export const profile = {
  address: "100.1.1.1",
  sdkVersion: "2.2.596.0",
  trackerVersion: "synthetic",
  pupilUnit: "unknown",
};
// Synthetic values, not a tracker recording; independent SDK fact assertions are in the tests.
export function payload(schema) {
  return Object.fromEntries(
    Object.entries(schema).map(([k, t]) => [
      k,
      t === "eye"
        ? payload(eyeLinkEyeSchema)
        : t === "xy"
          ? [-0, -32768]
          : t === "xyz"
            ? [1, 2, 3]
            : t === "numbers"
              ? [1, 2, 3, 4]
              : t === "integers"
                ? [-1]
                : t === "boolean"
                  ? false
                  : t === "text"
                    ? "native\u0000message"
                    : 0,
    ]),
  );
}
export function record(kind = "sample", sequence = 0) {
  const data = payload(eyeLinkSchemas[kind]);
  if (kind !== "raw")
    data.getType = {
      sample: 200,
      eyeEvent: 6,
      message: 24,
      button: 25,
      input: 28,
      lost: 63,
    }[kind];
  return { kind, sequence, data };
}
export const batch = (...records) => ({
  source: { ...source },
  clock: { ...eyeLinkClock },
  records: records.length ? records : [record()],
});

// Original synthetic layout vector from the pinned PsPM importer contract;not a vendor/customer recording.
export const source = {
  targetUserId: "test-user",
  connectionId: "biograph-test",
  deviceId: "export-test",
  transport: "file",
};
export function fixture({
  mode = "channel",
  rows = ["0.000, +1.2500e+0 ", "0.004,-2.5", "0.008,0"],
  header,
  ending = "\r\n",
  bom = true,
} = {}) {
  const lines = header ?? [
    mode === "channel" ? "Export Channel Data" : "Interval Data Export",
    "Synthetic source, not clinical data",
    "Participant: Zoë 東京",
    "Session 2026-10-31",
    "Channel 12",
    "Rate 250 samples/sec",
    "Native unit must be pinned by host",
    "Opaque metadata | retained",
    "Time,Value",
  ];
  const text =
    (bom ? "\uFEFF" : "") + lines.join(ending) + ending + rows.join(ending);
  return { bytes: new TextEncoder().encode(text), lines, text };
}

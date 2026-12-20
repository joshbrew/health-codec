export const latin = (s) =>
  Uint8Array.from(s, (c) => {
    const n = c.charCodeAt(0);
    if (n > 255) throw Error("fixture range");
    return n;
  });
export function text({
  charset = "8859/1",
  version = "2.6",
  value = "René\u0080\u0091\u00ff",
  sender = "Séndér",
  field = "|",
  chars = "^~\\&",
} = {}) {
  return (
    [
      "MSH",
      chars,
      sender,
      "SF",
      "RECEIVER",
      "RF",
      "20261101120000-0700",
      "",
      `ORU${chars[0]}R01${chars[0]}ORU_R01`,
      "source-é",
      "T",
      version,
      "",
      "",
      "",
      "",
      "",
      charset,
    ].join(field) +
    "\r" +
    ["OBX", "1", "ST", "TEST", "", value].join(field) +
    "\r"
  );
}
export const ackOptions = {
  decision: { code: "AA", responsibility: "application-accepted" },
  controlId: "reply-1",
  timestamp: "20261101120001-0700",
};

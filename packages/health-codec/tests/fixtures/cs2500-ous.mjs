import { astmTextBytes, encodeAstmFrame } from "../../dist/clinical/astm.js";
export const ousProfile = "sysmex-cs2500-ous-3.02-e1394-97";
export const ousEvaluations = [
  ["~Abs PPP", "    81", "mOD"],
  ["~Abs PRP_s", "   503", "mOD"],
  ["~Max", "  47.1", "%"],
  ["~Fin", "  42.0", "%"],
  ["~Lag Phase", "  35.0", "sec"],
  ["~AUC", "  1240", "%*sec"],
  ["~VMax", "    42", "%/sec"],
  ["~VMax Time", "    21", "sec"],
  ["~VMax Angle", " 30.25", "deg"],
  ["~APAL", "  10.1", ""],
  ["~CPAL", "  12.1", ""],
];
const rec = (type, fields = {}) => {
  const a = Array(Math.max(1, ...Object.keys(fields).map(Number))).fill("");
  a[0] = type;
  for (const [i, v] of Object.entries(fields)) a[+i - 1] = v;
  return a.join("|");
};
export const ousRecords = [
  "H|\\^&|||CS-2500^synthetic^00001^^^OUS-DEMO^BV981798||||||||E1394-97",
  "P|1",
  rec("O", { 2: "1", 4: "      ^  ^     SYNTHETIC^M^", 6: "R", 12: "N" }),
  rec("R", {
    2: "1",
    3: "^^^671^ADP%^100.00^A^^^",
    4: "  47.1",
    5: "%",
    7: "N",
    13: "20261101010101",
  }),
  ...ousEvaluations.map(([name, value, units], i) =>
    rec("R", {
      2: String(i + 2),
      3:
        "^^^" +
        (["~APAL", "~CPAL"].includes(name) ? "" : "671") +
        "^" +
        name +
        "^^A^^^",
      4: value,
      5: units,
      13: ["~APAL", "~CPAL"].includes(name)
        ? "20261101020202"
        : "20261101010101",
    }),
  ),
  rec("R", {
    2: "1",
    3: "^^^671^Platelet",
    4: "PNG&R&20261101&R&synthetic_671_Platelet.Png",
    13: "20261101010101",
  }),
  rec("R", {
    2: "2",
    3: "^^^^Superimpose",
    4: "PNG&R&20261101&R&synthetic__Superimpose.Png",
    13: "20261101030303",
  }),
  "L|1|N",
];
export const ousApplication = astmTextBytes(ousRecords.join("\r") + "\r");
export const ousFrames = ousRecords.map((r, i) =>
  encodeAstmFrame((i + 1) % 8, astmTextBytes(r + "\r"), "final", 63993),
);
export const ousCapture = Uint8Array.of(
  5,
  ...ousFrames.flatMap((f) => [...f]),
  4,
);
export { rec as ousRecord };

import { astmTextBytes, encodeAstmFrame } from "../../dist/clinical/astm.js";
export const cs2500Records = [
  "H|\\^&|||CS-2500^synthetic^00001^^^DEMO^BV981798||||||||E1394-97",
  "P|1",
  "O|1||000001^01^    SYNTHETIC-1^B||R||||||Q",
  "R|1|^^^041^TEST^100.00^9^^R^^2|----.-|sec||A^[synthetic error]||S||||",
  "C|1|I|CAL^041^^0000003^|I",
  "C|2|I|LOT^040^FIRST^000001\\SECOND^000002|I",
  "L|1|N",
];
export const cs2500Application = astmTextBytes(cs2500Records.join("\r") + "\r");
export const cs2500Frames = cs2500Records.map((r, i) =>
  encodeAstmFrame((i + 1) % 8, astmTextBytes(r + "\r"), "final", 63993),
);
export const cs2500Capture = Uint8Array.of(
  5,
  ...cs2500Frames.flatMap((f) => [...f]),
  4,
);
export const cs2500Source = {
  targetUserId: "synthetic-owner",
  connectionId: "owned-feed",
  deviceId: "configured-cs2500",
  transport: "serial",
};

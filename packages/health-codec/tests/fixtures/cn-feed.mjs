import { encodeAstmFrame } from "../../dist/clinical/astm.js";
import { cnApplication, cnComments, cnResult } from "./sysmex-cn.mjs";
export const cnFeedApplication = cnApplication("CN-6500", [
  cnResult(),
  ...cnComments,
  cnResult({ 2: "2", 3: "^^^A02^TM TU/mL^^9", 4: "99999999.9", 5: "TU/mL" }),
  cnResult({ 2: "3", 3: "^^^^~Abs PRP_e^^9", 4: " 12345", 5: "mOD" }),
  cnResult({ 2: "4", 3: "^^^040^Testr^^A", 4: "*.***", 5: "" }),
  cnResult({
    2: "5",
    3: "^^^^Superimpose",
    4: "PNG&R&date&R&image.Png",
    5: "",
  }),
]);
const text = String.fromCharCode(...cnFeedApplication)
  .split("\r")
  .filter(Boolean);
export const cnFeedFrames = text.map((record, i) =>
  encodeAstmFrame(
    (i + 1) % 8,
    Uint8Array.from(record + "\r", (c) => c.charCodeAt(0)),
    "final",
    64000,
  ),
);
export const cnFeedCapture = Uint8Array.of(
  5,
  ...cnFeedFrames.flatMap((f) => Array.from(f)),
  4,
);
export const cnFeedSource = {
  targetUserId: "synthetic-owner",
  connectionId: "cn-feed",
  deviceId: "configured-cn6500",
  transport: "serial",
};

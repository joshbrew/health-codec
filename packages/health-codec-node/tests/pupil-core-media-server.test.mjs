import test from "node:test";
import { verifyPupilCoreMedia } from "./pupil-core-media-proof.mjs";
test(
  "Core multipart camera metadata and raw pixels survive worker/authenticated HTTP and explicit RGBA conversion",
  { timeout: 10000 },
  verifyPupilCoreMedia,
);

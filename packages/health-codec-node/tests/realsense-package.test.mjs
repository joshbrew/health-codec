import test from "node:test";
test(
  "RealSense installed core/Node tarballs run discovery,control,acquisition,recording and playback offline without optional backends",
  { timeout: 120000 },
  async () => {
    await import("../scripts/check-realsense-package.mjs");
  },
);

import test from "node:test";
test(
  "EyeLink installed tarballs run full simulated configuration/calibration/recording/EDF workflow offline",
  { timeout: 120000 },
  async () => {
    await import("../scripts/check-eyelink-package.mjs");
  },
);

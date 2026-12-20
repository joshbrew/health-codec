import test from "node:test";
test(
  "Orbbec installed core/Node tarballs run both SDK-family workflows offline without optional backends or workspace links",
  { timeout: 120000 },
  async () => {
    await import("../scripts/check-orbbec-package.mjs");
  },
);

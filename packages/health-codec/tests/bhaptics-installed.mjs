import { runProof } from "./flow.mjs";
console.log(
  JSON.stringify(
    await runProof({
      entry: "health-codec/local/bhaptics",
      apiEntry: "health-codec/api",
      fixture: "./fixture.mjs",
    }),
  ),
);

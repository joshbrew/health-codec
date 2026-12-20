import { runProof } from "./flow.mjs";
console.log(
  JSON.stringify(
    await runProof({
      entry: "health-codec/local/weart",
      fixture: "./fixture.mjs",
    }),
  ),
);

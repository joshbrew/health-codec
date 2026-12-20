import { runProof } from "./flow.mjs";
console.log(
  JSON.stringify(
    await runProof({
      entry: "health-codec/local/senseglove",
      apiEntry: "health-codec/api",
      wireEntry: "health-codec/rpc/wire",
      fixture: "./fixture.mjs",
    }),
  ),
);

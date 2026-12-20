import "./process-consumer.js";
import type { ManusServerDefinitions } from "./manus-server-devices.mjs";
import type { RemoteHealthApi } from "health-codec/api/remote";
declare const remote: RemoteHealthApi<ManusServerDefinitions>;
async function hints() {
  const caps = await remote.device("hands").capabilities();
  const names: readonly string[] = caps.reservedCommands;
  const stop = await remote.device("hands").command("stop", { gloveId: 42 });
  if (stop.status === "ok") {
    const outcome: "idle" | "sdk-zero-dispatched" | "unconfirmed" =
      stop.data.outcome;
    void outcome;
  }
  void names;
}
void hints;

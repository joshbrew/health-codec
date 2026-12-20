import { manusServerModule } from "../examples/manus-server-devices.mjs";
import type {
  ManusServerConfiguration,
  ManusServerDefinitions,
} from "../examples/manus-server-devices.mjs";
import type { RemoteHealthApi } from "health-codec/api/remote";
declare const config: ManusServerConfiguration;
declare const remote: RemoteHealthApi<ManusServerDefinitions>;
const selected = manusServerModule(config);
const resource: string = selected.resourceKeys.hands;
async function read() {
  const result = await remote.device("hands").getActivity();
  if (result.status === "ok" && result.data.activity.stream === "ergonomics") {
    const clock: bigint =
      result.data.activity.gloves[0].sample.publishTime.time;
    void clock;
  }
  await remote.device("hands").command("stop", { gloveId: 42 });
}
// @ts-expect-error Native process methods are never exposed remotely.
remote.device("hands").api;
// @ts-expect-error Only configured native commands are supported by this device schema.
remote.device("hands").command("play", { samples: [] });
// @ts-expect-error The host allowlist cannot expose arbitrary SDK functions.
manusServerModule({ ...config, commands: ["CoreSdk_ShutDown"] });
void resource;
void read;

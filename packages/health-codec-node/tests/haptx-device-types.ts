import { haptxRosDevice } from "health-codec/local/haptx";
import type {
  HaptxRosHost,
  HaptxRosConnection,
  HaptxRosBinding,
  HaptxRosSession,
} from "health-codec/local/haptx";
import { createHealthApi } from "health-codec/api";
import type {HealthOperationContext} from 'health-codec/api';
import type { RemoteHealthApi } from "health-codec/api/remote";
interface Native extends HaptxRosConnection {
  nativeMethod(): { driver: string };
}
declare const host: HaptxRosHost<Native, { inspect(): { original: boolean } }>;
const pose = haptxRosDevice({
  host,
  sourceId: "bridge",
  bindings: [
    {
      id: "poses",
      type: "HaptxState",
      topic: "/poses",
      publisherId: "gid",
      frames: "preserve",
    },
  ],
});
const bios = haptxRosDevice({
  host,
  sourceId: "bridge",
  bindings: [
    { id: "bio", type: "BiotacNormalized", topic: "/bio", publisherId: "gid" },
  ],
});
const api = createHealthApi({ pose, bios });
async function hints() {
  const d = await api.start("pose");
  const r = await d.getActivity();
  if (r.status === "ok") {
    const time: number = r.data.activity.message.th.header.stamp.nanosec;
    const clock: bigint = r.raw.receivedMonotonicNs;
    void time;
    void clock;
  }
  const native: Native = d.api.connection(),
    driver: string = native.nativeMethod().driver;
  const original: boolean = d.api.native.inspect().original;
  const e = await api.device("bios").getEvents();
  if (e.status === "ok") {
    const side: string = e.data.events.message.side;
    void side;
  }
  void driver;
  void original;
}
// @ts-expect-error No pose getter is generated for a literal BioTac-only definition.
bios.getActivity;
// @ts-expect-error This passive definition has no actuator commands.
pose.commands;
haptxRosDevice({
  host,
  sourceId: "bridge",
  bindings: [
    // @ts-expect-error Profile services are not ROS subscription types.
    { id: "p", type: "SetProfileRequest", topic: "/p", publisherId: "gid" },
  ],
});
haptxRosDevice({
  host,
  sourceId: "bridge",
  // @ts-expect-error Pose frame policy is a deliberate setup choice.
  bindings: [{ id: "p", type: "HaptxState", topic: "/p", publisherId: "gid" }],
});
declare const dynamic: readonly HaptxRosBinding[];
const optional = haptxRosDevice({
  host,
  sourceId: "bridge",
  bindings: dynamic,
});
declare const context:HealthOperationContext<HaptxRosSession>;
// @ts-expect-error A dynamic binding list cannot guarantee a pose getter at runtime.
optional.getActivity(undefined, context);
declare const remote: RemoteHealthApi<{ pose: typeof pose }>;
async function remoteHints() {
  const r = await remote.device("pose").getActivity();
  if (r.status === "ok") {
    const q: number = r.data.activity.message.rf.transform.rotation.w;
    void q;
  }
}
// @ts-expect-error Native ROS methods remain local.
remote.device("pose").api;
void hints;
void remoteHints;
void optional;

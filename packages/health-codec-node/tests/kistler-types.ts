import {
  openKistlerDatFile,
  kistlerDatDevice,
  type KistlerFileOptions,
} from "health-codec-node/kistler";
import { createHealthApi } from "health-codec/api";
declare const options: KistlerFileOptions;
const c = await openKistlerDatFile(options);
const count: number = c.stats().readRequests;
const identity: string = c.source.targetUserId;
const closed: boolean = (await c.close()).fileClosed;
void [count, identity, closed];
const d = createHealthApi({
  plate: kistlerDatDevice(
    { profile: true, force: [{ channel: 4, unit: "lbf" }] },
    options,
  ),
}).device("plate");
await d.start({});
const f = await d.getForce();
if (f.status === "ok") {
  const u: "lbf" = f.data.force.channels[0].unit;
  const v: Float32Array = f.data.force.values;
  void [u, v];
}
const thread: number = d.api.connection().stats().workerThreadId;
void thread;
// @ts-expect-error No unselected torque method.
d.getTorque();
// @ts-expect-error Native SDK control is not a recording method.
c.startAcquisition();
// @ts-expect-error Empty host-pinned runtime setup.
d.start({ path: "replacement" });

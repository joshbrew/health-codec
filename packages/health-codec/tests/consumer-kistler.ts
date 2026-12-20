import {
  openKistlerDat,
  validateKistlerDatOptions,
  KistlerError,
  kistlerDatDevice,
  type KistlerDatOptions,
  type KistlerDatBatch,
} from "../dist/files/kistler.js";
import { createHealthApi } from "../dist/api/index.js";
const options: KistlerDatOptions = {
  profile: "observed-dll1-planar-f32-le",
  source: {
    targetUserId: "owner",
    connectionId: "recording",
    deviceId: "plate",
    transport: "file",
  },
};
async function consume(blob: Blob) {
  const file = await openKistlerDat(blob, options);
  try {
    const h = file.metadata();
    const layout: "channel-major" = h.layout;
    const shape: 8 = h.channels;
    const allSlots: readonly number[] = h.device.scaleValues;
    const b: KistlerDatBatch | null = await file.read();
    if (b) {
      const values: Float32Array = b.values;
      const at: number = b.ranges[0].fileOffset;
      void [layout, shape, allSlots, values, at];
    }
  } finally {
    const host: false = (await file.close()).hostSourceClosed;
    void host;
  }
}
validateKistlerDatOptions(options);
const code: string = new KistlerError("unsupported").code;
void [consume, code];
// @ts-expect-error explicit observed layout required
validateKistlerDatOptions({ ...options, profile: "auto" });
// @ts-expect-error browser reader does not accept filesystem paths
openKistlerDat("recording.dat", options);
const plate = createHealthApi({
  plate: kistlerDatDevice(
    { profile: true, force: [{ channel: 4, unit: "lbf" }] },
    {
      connect: async (blob: Blob, signal: AbortSignal) => {
        const c = await openKistlerDat(blob, { ...options, signal });
        return { ...c, nativeLog: () => ({ selected: true as const }) };
      },
    },
  ),
}).device("plate");
const force = await plate.getForce();
if (force.status === "ok") {
  const u: "lbf" = force.data.force.channels[0].unit;
  const v: Float32Array = force.data.force.values;
  const layout: "channel-major" = force.data.force.layout;
  void [u, v, layout];
}
const selected: true = plate.api.connection().nativeLog().selected;
void selected;
// @ts-expect-error Unselected torque is not a getter.
plate.getTorque();
// @ts-expect-error Canonical native tools use .api.
plate.specific;

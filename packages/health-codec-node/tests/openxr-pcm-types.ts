import { createHealthApi } from "health-codec/api";
import {
  connectOpenXrPcm,
  createOpenXrPcmHost,
  openXrPcmDevice,
  createOpenXrPcmPump,
} from "health-codec/local/openxr-pcm";
import type {
  OpenXrPcmRpc,
  OpenXrPcmRequests,
  OpenXrPcmReplies,
  OpenXrPcmBlock,
  OpenXrPcmSubmitted,
} from "health-codec/local/openxr-pcm";
import type { MetaHapticsRenderer } from "health-codec/local/meta-haptics";
declare const rpc: OpenXrPcmRpc & {
  nativeContext(): { readonly action: bigint };
};
declare const renderer: MetaHapticsRenderer;
const host = createOpenXrPcmHost(rpc),
  device = createHealthApi({ headset: openXrPcmDevice({ host }) }).device(
    "headset",
  );
async function hints() {
  await device.start({});
  const raw = await device.getProfile();
  if (raw.status === "ok") {
    const state: number = raw.raw.state;
    void state;
  }
  const c = await connectOpenXrPcm({ host });
  const action: bigint = c.api.host.rpc.nativeContext().action;
  const block: OpenXrPcmBlock = {
    samples: new Float32Array(80),
    sampleRate: 2000,
    append: false,
  };
  const reply: OpenXrPcmSubmitted = await c.submit(block);
  const r = await device.command("play", block);
  if (r.status === "ok") {
    const consumed: number = r.data.samplesConsumed;
    void consumed;
  }
  const pump = await createOpenXrPcmPump(c, renderer, {
    rangePolicy: "reject",
  });
  const tick: OpenXrPcmSubmitted | null = await pump.tick();
  const nativeResult: number | null | undefined =
    c.api.lastNativeClose?.stopResult;
  // @ts-expect-error one canonical native API surface
  c.specific;
  // @ts-expect-error PCM is an explicit typed buffer
  await c.submit({ samples: [1], sampleRate: 2000, append: false });
  // @ts-expect-error commands preserve exact input shape
  await device.command("play", { duration: 1 });
  // @ts-expect-error explicit range policy required
  await createOpenXrPcmPump(c, renderer, {});
  await c.close();
  void [action, reply, tick, nativeResult];
}
type IsAny<T> = 0 extends 1 & T ? true : false;
type Assert<T extends true> = T;
type Typed = Assert<
  IsAny<OpenXrPcmReplies["submit"]> extends true ? false : true
>;
type Request = Assert<
  OpenXrPcmRequests["submit"]["block"] extends OpenXrPcmBlock ? true : false
>;
void hints;

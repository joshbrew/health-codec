import { wfdbDevice } from "health-codec-node/wfdb";
export function createDevices() {
  const input = JSON.parse(new URL(import.meta.url).searchParams.get("input"));
  return { file: { device: wfdbDevice({ batchFrames: 2 }), setup: input } };
}

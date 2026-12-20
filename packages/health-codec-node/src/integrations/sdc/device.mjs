import { sdcDevice as define } from "health-codec/clinical/sdc";
import { connectSdc } from "./client.mjs";
export function sdcDevice(options = {}) {
  return define({
    metrics: options.metrics,
    connect: (input, signal) => connectSdc({ ...input, signal }),
  });
}

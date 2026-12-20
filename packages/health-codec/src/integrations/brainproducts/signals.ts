import type { HealthEvent } from "../../api/types.js";
import {
  RdaError,
  type RdaData,
  type RdaReading,
  type RdaFormat,
} from "./types.js";
/** Explicit channel-major display/processing projection using the vendor's native resolution multiplier.
 * Native samples/raw are unchanged. This is not a calibration or clinical validity assertion. */
export function rdaMicrovolts(
  data: RdaData<RdaFormat>,
): readonly Float64Array[] {
  if (
    !data ||
    data.kind !== "data" ||
    !(
      (data.format === "int16" &&
        data.nativeType === 2 &&
        data.samples instanceof Int16Array) ||
      (data.format === "float32" &&
        data.nativeType === 4 &&
        data.samples instanceof Float32Array)
    ) ||
    !(data.samples.buffer instanceof ArrayBuffer) ||
    !Number.isSafeInteger(data.points) ||
    data.points < 1 ||
    !data.metadata ||
    !Number.isSafeInteger(data.metadata.channelCount) ||
    data.metadata.channelCount < 1 ||
    data.metadata.channelCount > 1024 ||
    data.samples.length > 4194304 ||
    data.samples.length !== data.points * data.metadata.channelCount ||
    !Array.isArray(data.metadata.channels) ||
    data.metadata.channels.length !== data.metadata.channelCount ||
    data.metadata.channels.some(
      (c) => !c || !Number.isFinite(c.resolutionMicrovolts),
    )
  )
    throw new RdaError("input");
  return data.metadata.channels.map((channel, c) => {
    const values = new Float64Array(data.points);
    for (let p = 0; p < data.points; p++)
      values[p] =
        data.samples[p * data.metadata.channelCount + c] *
        channel.resolutionMicrovolts;
    return values;
  });
}
/** One clock namespace per owner/epoch/block. Equal counter values across resets are not silently joined. */
export function rdaMarkerEvents(
  reading: RdaReading<RdaFormat>,
): readonly HealthEvent[] {
  const p = reading.packet;
  if (p.kind !== "data") return [];
  const clockId =
    "rda-block:" +
    JSON.stringify([
      reading.source.targetUserId,
      reading.source.connectionId,
      reading.source.deviceId,
      p.epoch,
      reading.receivedPacketIndex,
      p.blockNumber,
    ]);
  return p.markers.map((m) => {
    let end = 16;
    while (end < m.raw.length && m.raw[end] !== 0) end++;
    const code =
      m.type === undefined
        ? {
            system: "brainvision-rda-marker-type-bytes",
            value: Array.from(m.raw.subarray(16, end), (v) =>
              v.toString(16).padStart(2, "0"),
            ).join(""),
          }
        : { system: "brainvision-rda-marker-type", value: m.type };
    return {
      clock: {
        kind: "sample" as const,
        index: m.position,
        sampleRateHz: p.metadata.nominalSampleRateHz,
        clockId,
      },
      code,
      ...(m.channel >= 0 ? { channel: m.channel } : {}),
    };
  });
}

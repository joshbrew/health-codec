import { pullDevice, type PullDeviceDefinition } from "../../api/pull.js";
import { connectEmotiBit } from "./client.js";
import { emotiBitEvents, emotiBitSignal } from "./codec.js";
import {
  EmotiBitError,
  emotiBitSignalTags,
  type EmotiBitMetric,
  type EmotiBitOptions,
  type EmotiBitConnection,
  type EmotiBitBatch,
  type EmotiBitDataMap,
} from "./types.js";
type Routes<M extends readonly EmotiBitMetric[]> = {
  readonly [K in M[number]]: {
    read: (c: EmotiBitConnection) => Promise<EmotiBitBatch>;
    select: (b: EmotiBitBatch) => EmotiBitDataMap[K] | undefined;
  };
};
/** Selected familiar getters over an already-established native packet feed. Each metric retains separate native packets/axes/header clocks: no implicit cross-channel alignment.
 * .api.connection().read() returns every packet,including logs,IBI,battery,control,unknown version/type and native truncated data.
 */
export function emotiBitDevice<const M extends readonly EmotiBitMetric[]>(
  metrics: M,
  input: Omit<EmotiBitOptions, "signal">,
): PullDeviceDefinition<
  Record<string, never>,
  EmotiBitConnection,
  EmotiBitBatch,
  Routes<M>
> {
  if (
    !Array.isArray(metrics) ||
    !metrics.length ||
    new Set(metrics).size !== metrics.length ||
    metrics.some((m) => m !== "events" && !Object.hasOwn(emotiBitSignalTags, m))
  )
    throw new EmotiBitError("input");
  const o = { ...input, source: { ...input.source } },
    routes: Record<string, unknown> = {};
  for (const metric of metrics)
    routes[metric] = {
      read: (c: EmotiBitConnection) => c.read(),
      select: (b: EmotiBitBatch) => {
        if (metric === "events") {
          const events = emotiBitEvents(b).data.events;
          return events.length ? events : undefined;
        }
        const tags = emotiBitSignalTags[
            metric as keyof typeof emotiBitSignalTags
          ] as readonly string[],
          signals = b.packets
            .filter((p) => tags.includes(p.header.typeTag))
            .map((p) => emotiBitSignal(p, b.info))
            .filter((v) => v !== undefined);
        return signals.length ? signals : undefined;
      },
    };
  return pullDevice({
    id: "emotibit:datagrams",
    transport: "emotibit-datagrams",
    routes: routes as Routes<M>,
    connect(setup: Record<string, never>, signal: AbortSignal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new EmotiBitError("ownership");
      return connectEmotiBit({ ...o, signal });
    },
  });
}

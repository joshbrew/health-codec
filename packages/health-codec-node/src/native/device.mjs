import { healthGetters } from 'health-codec/api';
export function metricsList(metrics) {
  if (
    !Array.isArray(metrics) ||
    !metrics.length ||
    new Set(metrics).size !== metrics.length ||
    metrics.some((m) => !Object.hasOwn(healthGetters, m))
  )
    throw new TypeError('Declare unique native metric labels');
  return [...metrics];
}
export function projection(batch, channels) {
  if (!channels) return batch;
  const selected = channels.map((key) => {
    const channel = batch.channels.find((c) => c.key === key);
    if (!channel) throw new Error('Requested native channel missing');
    return channel;
  });
  return { ...batch, channels: selected };
}
/** Common routes keep their original projection unless paired native views are requested. */
export function nativeReadRoute(preserveRaw, preset, channels) {
  return {
    async read(session) {
      if (preserveRaw) return session.readWithRaw(preset);
      const raw = await session.read(preset);
      return raw === null ? null : { raw };
    },
    select: ({ raw, processed }) => projection(processed ?? raw, channels),
    raw: ({ raw }) => raw,
  };
}
export async function nativeCommand(context, operation) {
  const abort = () => {
    void context.session.close().catch(() => {});
  };
  context.signal.addEventListener('abort', abort, { once: true });
  try {
    if (context.signal.aborted) {
      abort();
      throw new Error('Native command aborted');
    }
    return await operation(context.session);
  } finally {
    context.signal.removeEventListener('abort', abort);
  }
}

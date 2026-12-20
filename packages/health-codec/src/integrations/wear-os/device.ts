import type { HealthMetric } from '../../api/types.js';
import { createWearClient } from './native/index.js';
import type { WearBatch } from './native/index.js';
import { pullDevice } from '../../api/pull.js';
import { metricKeys } from '../../api/local-utils.js';
export type WearClient = ReturnType<typeof createWearClient>;
export type WearSetup = Parameters<WearClient['start']>[0];
/** Foreground watch session. Explicit stream IDs keep Android/Samsung clocks,bigint timestamps,validity masks,extras and dropped counters intact.
 * Common reads pull only on demand. Normal return leaves native sampling alive; disconnect calls the native stop once and retains its report.
 */
export function wearDevice<const Mapping extends Partial<Record<HealthMetric, readonly string[]>>>(
  client: WearClient,
  mapping: Mapping,
  options: { emptyPollMs?: number; maxEmptyPollMs?: number; maxSkippedReadings?: number } = {},
) {
  const keys = metricKeys(mapping),
    selected = Object.fromEntries(keys.map((key) => [key, [...mapping[key]!]]));
  for (const streams of Object.values(selected))
    if (
      !streams.length ||
      new Set(streams).size !== streams.length ||
      streams.some((s) => typeof s !== 'string' || !s.length)
    )
      throw new TypeError('Declare native Wear stream IDs');
  type Native = Awaited<ReturnType<WearClient['start']>>;
  type Connection = Native & { close: Native['stop'] };
  const routes = Object.fromEntries(
    keys.map((metric) => [
      metric,
      {
        read: (connection: Connection) => connection.read(),
        select: (batch: WearBatch) => (selected[metric].includes(batch.stream) ? batch : undefined),
      },
    ]),
  ) as {
    [K in keyof Mapping]: {
      read: (c: Connection) => Promise<WearBatch | null>;
      select: (batch: WearBatch) => WearBatch | undefined;
    };
  };
  return pullDevice<WearSetup, Connection, WearBatch, typeof routes>({
    id: 'wear',
    transport: 'native',
    ...options,
    routes,
    async connect(input: WearSetup, signal: AbortSignal): Promise<Connection> {
      if (Object.values(selected).some((streams) => streams.some((s) => !input.streams.includes(s))))
        throw new TypeError('Metric refers to an unselected Wear stream');
      const controller=new AbortController(),signals=[signal,...(input.signal?[input.signal]:[])];
      const abort=()=>controller.abort(signals.find(s=>s.aborted)?.reason);
      for(const s of signals)s.addEventListener('abort',abort,{once:true});
      if(signals.some(s=>s.aborted))abort();
      const detach=()=>{for(const s of signals)s.removeEventListener('abort',abort);};
      let native:Native;
      try { native=await client.start({...input,signal:controller.signal}); }
      catch(error){detach();throw error;}
      const connection = Object.assign(native, { close: () => {detach();return native.stop();} });
      if (signal.aborted) {
        await connection.close();
        throw new Error('Wear setup aborted');
      }
      return connection;
    },
  });
}

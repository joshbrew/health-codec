import {createBrowserGatewaySession} from '../bridges/browser.js';
import type {BrowserGatewayRead} from '../bridges/browser.js';
import type {BridgeBatch} from '../bridges/types.js';
import type {HealthMetric} from './types.js';
import {healthGetters} from './types.js';
import {pullDevice} from './pull.js';
import type {PullRoute} from './pull.js';
export type BrowserGatewaySetup=Parameters<typeof createBrowserGatewaySession>[0]&{readonly signal?:AbortSignal};
export interface BridgePollOptions {readonly emptyPollMs?:number;readonly maxEmptyPollMs?:number;}
export interface GatewayDeviceOptions extends BridgePollOptions {
  /** With browser DSP, keep the incoming gateway batch in raw and expose filtered channels in data. */
  readonly preserveRaw?: boolean;
}
/** Browser worker owns socket/decoding/DSP. Metric labels are explicit host declarations; gateway source configuration and token authorize actual access.
 * Select one configured source; no SDK path, arbitrary source routing, discovery, implicit timestamp mapping or background keepalive is accepted.
 * Each common read pulls one native batch; setup opens the session. Normal consumer return leaves native acquisition to its configured idle lease/disconnect.
 */
export function gatewayDevice<const Metrics extends readonly HealthMetric[]>(metrics:Metrics,options:GatewayDeviceOptions={}){
  if(!Array.isArray(metrics)||!metrics.length||new Set(metrics).size!==metrics.length||metrics.some(m=>!Object.hasOwn(healthGetters,m)))throw new TypeError('Declare unique gateway metric labels');
  type Connection=ReturnType<typeof createBrowserGatewaySession>;
  const { preserveRaw, ...poll } = options;
  const route = {
    async read(connection: Connection): Promise<BrowserGatewayRead | null> {
      if (preserveRaw) return connection.readWithRaw();
      const raw = await connection.read();
      return raw === null ? null : { raw };
    },
    select: (batch: BrowserGatewayRead): BridgeBatch => batch.processed ?? batch.raw,
    raw: (batch: BrowserGatewayRead): BridgeBatch => batch.raw,
  } satisfies PullRoute<Connection, BrowserGatewayRead>;
  const routes = Object.fromEntries(metrics.map(metric => [metric, route])) as Record<Metrics[number], typeof route>;
  return pullDevice<BrowserGatewaySetup, Connection, BrowserGatewayRead, typeof routes>({
    ...poll, id: 'native-browser-gateway', transport: 'native', connect: createBrowserGatewaySession, routes,
  });
}

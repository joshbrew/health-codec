import { healthReady, healthReading } from './index.js';
/** Inert activation of a host-configured client; owns neither credentials nor a polling job. */
export const configured = <Client extends object>(id: string, client: Client) => ({
  id,
  transport: 'cloud' as const,
  api: client,
  setup: () => healthReady(client),
});
export const reading = async <Raw>(result: Promise<Raw>) => healthReading(await result);

import { connectHealthServer, healthHttpTransport } from 'health-codec/api/remote';
import { defineHealthDevice, healthReady, healthReading } from 'health-codec/api';
const definition = defineHealthDevice({
  id: 'test',
  transport: 'test',
  setup: () => healthReady({ secret: 'host' }),
  getPpg: (_request: { day: string }) => healthReading({ samples: new Float64Array([1]) }),
});
const api = await connectHealthServer<{ sensor: typeof definition }>(
  healthHttpTransport('http://localhost/health-codec', { token: 'ephemeral' }),
);
const device = await api.start('sensor');
const reading = await device.getPpg({ day: '2026-10-22' });
if (reading.status === 'ok') {
  const samples: Float64Array = reading.data.ppg.samples;
  void samples;
}
// @ts-expect-error Exact source request fields remain required.
device.getPpg({ date: 'wrong' });
// @ts-expect-error SDK sessions/native methods never cross the network.
device.api;
const setup = await device.setup();
if (setup.status === 'ready') {
  // @ts-expect-error Native session and its credentials stay on the host.
  setup.session;
}
const broad = await connectHealthServer(
  healthHttpTransport('http://localhost/health-codec', { token: 'ephemeral' }),
);
const result = await broad.device('any').getSleep();
if (result.status === 'ok') {
  const data: unknown = result.data.sleep;
  void data;
}

interface Commands {
  inspect(request: { preset: 0 | 1 }): Promise<{ values: BigInt64Array }>;
}
const commands: Commands = { inspect: async () => ({ values: new BigInt64Array([1n]) }) };
const extended = defineHealthDevice({ ...definition, commands });
const remote = await connectHealthServer<{ sensor: typeof extended }>('http://localhost/health-codec', {
  token: 'ephemeral',
});
const resultCommand = await remote.device('sensor').command('inspect', { preset: 0 });
if (resultCommand.status === 'ok') {
  const values: BigInt64Array = resultCommand.data.values;
  void values;
}
// @ts-expect-error Commands expose their actual keys and input shapes.
remote.device('sensor').command('missing', { preset: 0 });
// @ts-expect-error A URL connection requires explicit credentials.
connectHealthServer('http://localhost/health-codec');

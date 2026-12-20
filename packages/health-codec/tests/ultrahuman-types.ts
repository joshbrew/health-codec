import {
  createUltrahumanPersonalClient,
  createUltrahumanOAuthClient,
  readUltrahumanPpg,
} from 'health-codec/cloud/ultrahuman';
import { createHealthApi } from 'health-codec/api';
import { ultrahumanDevice } from 'health-codec/api/sources';
import type { CloudContext } from 'health-codec/cloud';
declare const request: CloudContext['request'];
const client = createUltrahumanPersonalClient({ token: 'host-secret', request }),
  ring = createHealthApi({ ring: ultrahumanDevice(client) }).device('ring');
void ring.getHeartRate({ date: '2026-10-22' }).then((r) => {
  if (r.status === 'ok') {
    const metric=r.data.heartRate.days['2026-10-22'][0];
    if(metric.type==='hr'){
      const value: number | null | undefined = metric.object.values?.[0]?.value;
      void value;
    }
  }
});
void client.home({ mac_address: 'AA:BB:CC:DD:EE:FF', metrics: ['co2', 'temp'] });
void client.ppgRecordings({ status: 'completed' });
// @ts-expect-error Email targeting belongs to host construction, not user-controlled queries.
client.daily({ date: '2026-10-22', email: 'foreign@example.test' });
// @ts-expect-error A date and epoch range cannot be mixed.
client.daily({ date: '2026-10-22', start_epoch: 0, end_epoch: 1 });
// @ts-expect-error PPG recording query does not invent offset pagination.
ring.getPpg({ offset: 10 });
// @ts-expect-error Native tools retain the original client's actual methods.
ring.api.startLivePpg();
const oauth = createUltrahumanOAuthClient({ request, accessToken: 'host-secret', scopes: ['ring_data'] });
void oauth.metrics({ date: '2026-10-22' }).then((r) => {
  const native: unknown = r.any_native_field;
  void native;
});
declare const input: AsyncIterable<Uint8Array>;
void (async () => {
  for await (const r of readUltrahumanPpg(input)) {
    const timestamp: number = r.raw.ts;
    const samples: readonly number[] = r.raw.samples;
    void timestamp;
    void samples;
  }
})();

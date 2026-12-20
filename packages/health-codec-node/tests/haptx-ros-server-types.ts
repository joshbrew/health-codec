import { haptxRosServerModule } from 'health-codec-node/haptx/server';
import type { HaptxRosServerDefinitions } from 'health-codec-node/haptx/server';
import { connectHealthServer } from 'health-codec/api/remote';
const bindings = [{ id: 'pose', type: 'HaptxState', topic: '/selected/pose', publisherId: 'gid:010000000000000000000000000000000000000000000000', frames: 'preserve' }] as const;
const selected = haptxRosServerModule({ host: { domainId: 4 }, sourceId: 'configured', bindings });
const budget: number = selected.cleanupTimeoutMs;
async function hints(url: string, token: string) {
  const client = await connectHealthServer<HaptxRosServerDefinitions<typeof bindings>>(url, { token, timeoutMs: selected.timeoutMs + 1000 });
  const glove = await client.start('glove');
  const r = await glove.getActivity();
  if (r.status === 'ok') {
    const rosClock: bigint = r.raw.ros.sourceTimestamp;
    const x: number = r.data.activity.message.th.transform.translation.x;
    void [rosClock, x];
    // @ts-expect-error A pose binding does not promise BioTac values.
    r.data.activity.message.values;
  }
  // @ts-expect-error Native ROS tools never cross the remote boundary.
  glove.api;
  const p = await glove.getProfile();
  if (p.status === 'ok') {
    const gid: `gid:${string}` = p.data.profile.publishers[0].publisherId;
    void gid;
  }
  await client.close();
}
// @ts-expect-error A remote host must pin its domain,not inherit it from mutable host environment.
haptxRosServerModule({ host: {}, sourceId: 'configured', bindings });
// @ts-expect-error No remote command allowlist exists for this passive server.
haptxRosServerModule({ host: { domainId: 4 }, sourceId: 'configured', bindings, commands: ['publish'] });
void [budget, hints];

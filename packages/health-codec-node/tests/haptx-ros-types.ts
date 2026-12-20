import { createHaptxRosHost, haptxRosPublisherId } from 'health-codec-node/haptx';
import type { HaptxRosProcessClose, HaptxRosPublisher, HaptxRosMessageInfo } from 'health-codec-node/haptx';
import { haptxRosDevice } from 'health-codec/local/haptx';
import { createHealthApi } from 'health-codec/api';
import './haptx-ros-server-types.js';
const host = createHaptxRosHost({ qos: { reliability: 'reliable', depth: 16 }, domainId: 4 });
const definition = haptxRosDevice({ host, sourceId: 'node', bindings: [{ id: 'pose', type: 'HaptxState', topic: '/driver/pose', publisherId: haptxRosPublisherId(new Uint8Array(24)), frames: 'preserve' }] });
const api = createHealthApi({ glove: definition });
async function hints() {
  const glove = await api.start('glove');
  const r = await glove.getActivity();
  if (r.status === 'ok') {
    const native: HaptxRosMessageInfo = r.raw.ros;
    const ns: bigint = r.data.activity.ros.sourceTimestamp;
    const x: number = r.data.activity.message.th.transform.translation.x;
    // @ts-expect-error ROS source time is not a JS number or host monotonic receipt time.
    const wrong: number = native.sourceTimestamp;
    void [ns, x, wrong];
  }
  const p = await glove.getProfile();
  if (p.status === 'ok') {
    const publisher: HaptxRosPublisher = p.data.profile.publishers[0];
    const backend: 'rclnodejs' = p.raw.backend;
    void [publisher, backend];
  }
  const c: HaptxRosProcessClose = await glove.api.connection().close();
  const inspection = await glove.api.native.inspectTopics(['/driver/pose']);
  const gid: `gid:${string}` = inspection.topics[0].publisherId;
  void [c.processExited, gid];
}
// @ts-expect-error This backend never promises an in-process ROS publisher/client pointer.
host.api.publish;
// @ts-expect-error Canonical ROS host constructor does not install arbitrary transports.
createHaptxRosHost({ bluetooth: true });
// @ts-expect-error QoS history must be bounded.
createHaptxRosHost({ qos: { history: 'keep-all' } });
void hints;

import { createHaptxRosHost } from 'health-codec-node/haptx';
import { binding, runtimeModule } from './haptx-ros-proof.mjs';
const host = createHaptxRosHost({ runtimeModule, nodeName: 'hang_close', closeTimeoutMs: 150 });
await host.open({ sourceId: 'parent-loss', bindings: [binding] }, {
  async push(record) {
    process.send({ nativePid: record.message.fixtureProcessId }, () => process.exit(0));
  }, fail() { process.exit(2); },
}, new AbortController().signal);

import assert from 'node:assert/strict';
import { writeFile, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { runBrowserMediaProof } from '../../health-codec/scripts/browser-media-proof.mjs';
import { startHealthDemoWorker } from 'health-codec-node/server';
import { haptxRosServerModule } from 'health-codec-node/haptx/server';
import { serverConfig } from '../tests/haptx-ros-server-proof.mjs';
const configPath = new URL('../../../.temp/haptx-ros-browser-session.json', import.meta.url);
let server;
try {
  const result = await runBrowserMediaProof({
    title: 'HaptX ROS HTTP module worker', timeoutMs: 15000,
    resources: { '/session.json': fileURLToPath(configPath) },
    async prepare({ origin }) {
      server = await startHealthDemoWorker({ ...haptxRosServerModule(serverConfig('early')), deviceIds: ['glove'], ownerId: 'browser-owner', sockets: false, allowedOrigins: [origin] });
      await writeFile(configPath, JSON.stringify({ url: server.url, token: server.token }), { mode: 0o600 });
    },
    proof: async function () {
      const { connectHealthServer } = await import('/core/api/remote.js');
      const config = await (await fetch('/session.json')).json();
      const client = await connectHealthServer(config.url, { token: config.token, timeoutMs: 10000 });
      try {
        const glove = await client.start('glove', { sourceId: 'wrong', bindings: [] });
        const reading = await glove.getActivity();
        if (reading.status !== 'ok' || reading.raw.sourceId !== 'trusted-host' || reading.raw.ros.sourceTimestamp !== -1n || !Object.is(reading.data.activity.message.th.transform.translation.x, -0)) throw Error('Lost native ROS data');
        if ('api' in glove || client.targetUserId !== 'browser-owner') throw Error('Remote identity/API boundary');
        return { browserHttp: true, moduleWorker: true, nativeApiLocalOnly: true, canonicalWire: true, typedValuesPreserved: true, hostPinnedSetup: true, simulatedRclnodejsOnly: true, rosRuntimeExecuted: false, physicalDevice: false };
      } finally { await client.close(); }
    },
    validate(result) { assert.equal(result.browserHttp, true); assert.equal(result.typedValuesPreserved, true); },
  });
  assert.equal((await server.close()).forced, false);
  delete result.physicalNeon;
  result.confirmedCleanup = true;
  if (process.env.HEALTH_CODEC_HAPTX_ROS_BROWSER_EVIDENCE) await writeFile(process.env.HEALTH_CODEC_HAPTX_ROS_BROWSER_EVIDENCE, JSON.stringify(result, null, 2) + '\n');
} finally { await server?.close(); await unlink(configPath).catch(() => {}); }

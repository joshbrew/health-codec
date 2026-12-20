import { randomUUID } from 'node:crypto';
import { stat } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { nodeBackendStatus } from 'health-codec-node/backends';

const [mode, kind, libraryPath, uid] = process.argv.slice(2);
if (!['--check', '--serve'].includes(mode) || !['lsl', 'brainflow'].includes(kind) ||
    !libraryPath || (mode === '--serve' && kind === 'lsl' && !uid)) {
  throw Error('Usage: node one-device-gateway.mjs --check|--serve lsl|brainflow <absolute library path> [LSL UID]');
}

const libraryFile = isAbsolute(libraryPath) && await stat(libraryPath).then(file => file.isFile(), () => false);
const requirements = [nodeBackendStatus('native-ffi'), nodeBackendStatus('websocket')];
const missing = requirements.filter(status => !status.installed).map(status => status.requirement.install);
console.log(JSON.stringify({ kind, libraryFile, missing }));

if (!libraryFile || missing.length) {
  process.exitCode = 1;
} else if (mode === '--serve') {
  const { HEALTH_CODEC_GATEWAY_TOKEN: token, HEALTH_CODEC_GATEWAY_ORIGIN: origin, HEALTH_CODEC_TARGET_USER: owner } = process.env;
  if (!token || !origin || (kind === 'lsl' && !owner)) {
    throw Error('Set HEALTH_CODEC_GATEWAY_TOKEN and HEALTH_CODEC_GATEWAY_ORIGIN, plus HEALTH_CODEC_TARGET_USER for LSL.');
  }
  const source = {
    targetUserId: kind === 'lsl' ? owner : 'synthetic-owner',
    connectionId: randomUUID(), deviceId: uid ?? 'synthetic-brainflow', transport: kind,
  };
  let create;
  if (kind === 'lsl') {
    const { createLslSession } = await import('health-codec-node/lsl');
    create = () => createLslSession({ libraryPath, source, selector: { property: 'uid', value: uid }, batchSamples: 128 });
  } else {
    const { createBrainFlowSession } = await import('health-codec-node/brainflow');
    create = () => createBrainFlowSession({ libraryPath, source, boardId: -1, batchSamples: 128 });
  }
  const { startNativeGateway } = await import('health-codec-node/gateway');
  const gateway = await startNativeGateway({ token, allowedOrigins: [origin], streams: {
    selected: { name: kind === 'lsl' ? 'Selected LSL publisher' : 'Synthetic BrainFlow board', create, operations: ['read'] },
  } });
  console.log(JSON.stringify({ url: gateway.url, streamId: 'selected' }));
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      void gateway.close().catch(() => { process.exitCode = 1; });
    });
  }
}

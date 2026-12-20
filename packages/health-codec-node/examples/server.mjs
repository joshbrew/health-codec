import { startHealthDemoWorker } from '../src/server.mjs';
const demo = await startHealthDemoWorker({
  moduleUrl: new URL('./server-devices.mjs', import.meta.url),
  ownerId: process.env.HEALTH_CODEC_DEMO_OWNER ?? 'demo-owner',
  sockets: process.env.HEALTH_CODEC_DEMO_SOCKETS === '1',
  allowedOrigins: [process.env.HEALTH_CODEC_DEMO_ORIGIN ?? 'http://127.0.0.1:4174'],
  deviceIds: ['demo', 'board', 'lsl'],
  resourceKeys: { board: 'demo-board', lsl: 'demo-inlet' },
});
console.log(
  `Health-codec demo: ${demo.url}\nEphemeral local token: ${demo.token}\nNo acquisition starts until a client calls setup().`,
);
const stop = async () => {
  await demo.close();
  process.exit(0);
};
process.once('SIGINT', stop);
process.once('SIGTERM', stop);

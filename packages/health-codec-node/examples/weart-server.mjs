import { readFile } from 'node:fs/promises';
import { startHealthDemoWorker } from 'health-codec-node/server';
import { weartServerModule } from './weart-server-devices.mjs';

if (!process.argv[2]) throw Error('Usage: node examples/weart-server.mjs host-config.json [owner-id]');
const config = JSON.parse(await readFile(process.argv[2], 'utf8'));
const demo = await startHealthDemoWorker({ ...weartServerModule(config), ownerId: process.argv[3] ?? 'demo-owner', deviceIds: ['glove'], sockets: false, allowedOrigins: [] });
console.log(`WEART demo: ${demo.url}\nEphemeral local token: ${demo.token}\nNo acquisition starts until a client calls start().`);
const stop = async () => { const receipt = await demo.close();process.exitCode = receipt.forced ? 1 : 0; };
process.once('SIGINT', stop);process.once('SIGTERM', stop);

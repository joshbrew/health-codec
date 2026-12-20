// Trusted test registry,not a stock deployment/audience policy.
import{sensoDevice}from'health-codec-node/senso/device';import{exposeHealthDevice}from'health-codec-node/server';import{decodeHealthWire}from'health-codec/rpc/wire';
export async function createDevices(){const config=decodeHealthWire(new URL(import.meta.url).searchParams.get('config'));return{glove:exposeHealthDevice(sensoDevice(config),undefined,{commands:['status']})};}

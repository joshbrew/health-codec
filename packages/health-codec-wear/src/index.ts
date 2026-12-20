import { registerPlugin } from '@capacitor/core';
import type { WearBridge } from 'health-codec/local/wear';
/** Android phone host only; paired foreground Wear OS companion supplies sensor acquisition. */
export function createCapacitorWearBridge(): WearBridge {
  const native=registerPlugin<WearBridge>('HealthCodecWear');
  // AbortSignals belong to the JS coordinator,not Capacitor's JSON call payload.
  // The native plugin separately bounds discovery/RPC;it cannot cancel a sent message.
  return {nodes:()=>native.nodes(),exchange:({nodeId,request})=>native.exchange({nodeId,request})};
}

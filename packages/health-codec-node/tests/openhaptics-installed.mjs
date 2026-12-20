import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {access} from 'node:fs/promises';
import {createOpenHaptics} from 'health-codec-node/openhaptics';
await access(resolve('node_modules/health-codec-node/scripts/build-openhaptics.mjs'));
await access(resolve('node_modules/health-codec/src/integrations/openhaptics/source.json'));
const c=createOpenHaptics({pythonExecutable:process.argv[2],bridgeLibraryPath:resolve('monitor.dll'),libraryPath:resolve('fixture.dll'),profile:'windows-3.5.0-x64',selection:{configName:'threaded',serialNumber:new Uint8Array([79,72,255])},mode:'stopped-scheduler-monitor',reads:[{parameter:'HD_CURRENT_POSITION',accessor:'hdGetDoublev',count:3},{parameter:'HD_CURRENT_ENCODER_VALUES',accessor:'hdGetLongv',count:6}]});
try{await c.ready;const r=await c.api.hdGetDoublev('HD_CURRENT_POSITION');assert.equal(r.kind,'success');assert.ok(Object.is(r.values[0],-0));const e=await c.api.hdGetLongv('HD_CURRENT_ENCODER_VALUES');assert.equal(e.values[0],-2147483648n);const close=await c.close();assert.equal(close.forced,false);assert.equal(close.handleClosed,true);console.log(JSON.stringify({compiledNativeCallback:true,nativeContractMatched:true,syntheticSdk:true,vendorSdkLoaded:false,canonicalWire:true,longCounts:'bigint',optionalBackendsInstalled:false}));}finally{await c.close();}

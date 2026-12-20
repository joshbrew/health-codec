import{openXrPcmDevice}from'health-codec/local/openxr-pcm';import{exposeHealthDevice}from'health-codec-node/server';
/** Synthetic app-owned native bridge; no SDK/runtime, native pointer, file or hardware is opened. */
export function createDevices(context){
 const mode=new URL(import.meta.url).searchParams.get('mode');let token,opened=false;
 const host={async open(){opened=true;token='worker-'+context.sessionId;if(mode==='reject-open')throw Error('lost native acknowledgement');if(mode==='malformed-open')return{extensionEnabled:true,binding:'left',state:5};return{session:token,extensionEnabled:true,binding:'left',state:5};},
 async getDeviceSampleRate(session){if(session!==token)throw Error('scope');return{xrResult:0,sampleRate:2000};},
 async submit(session,block,expiry){if(session!==token||!opened||!(block.samples instanceof Float32Array)||expiry<=Date.now())throw Error('native scope/type/deadline');if(block.samples[0]!==-.75||block.samples[1]!==0||block.samples[2]!==.75)throw Error('float32 payload changed');return{xrResult:0,samplesConsumed:block.samples.length};},
 async stop(session){if(session!==token)throw Error('scope');return{xrResult:0};},
 async close(session){if(session!==token)throw Error('scope');opened=false;return{released:mode!=='failed-close',possibleOutput:mode==='failed-close',stopResult:mode==='failed-close'?8:0};}};
 return{sensor:exposeHealthDevice(openXrPcmDevice({host}),{},{commands:['play','getDeviceSampleRate','stop']}),invalid:{setup:{},device:{id:'invalid-setup',transport:'fixture',api:{},async setup(){await new Promise(r=>setTimeout(r,15));throw Error('bad settings before acquisition');}}}};
}

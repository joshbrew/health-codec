export function openXrPcmFixture(){
 const controller=new AbortController(),calls=[],blocks=[],accepted=[];let token=0,live,release=true,resolveSubmit;
 const host={signal:controller.signal,nativeExtension:()=> 'native-extension',
  async open(){calls.push('open');live='fixture-'+ ++token;return {session:live,extensionEnabled:true,binding:'/user/hand/left',state:5};},
  async getDeviceSampleRate(session){if(session!==live)throw Error('wrong token');calls.push('rate');return{xrResult:0,sampleRate:2000};},
  async submit(session,block,expiry){if(session!==live||expiry<=Date.now())throw Error('wrong scope/expiry');calls.push('submit');blocks.push(block);const count=counts.length?counts.shift():block.samples.length;if(count>=0)accepted.push(...block.samples.subarray(0,count));if(waiting)await new Promise(r=>resolveSubmit=r);return {xrResult:0,samplesConsumed:count};},
  async stop(session){if(session!==live)throw Error('wrong token');calls.push('stop');return{xrResult:0};},
  async close(session){calls.push('close');if(session!==live)throw Error('wrong token');return{released:release,possibleOutput:!release,stopResult:release?0:8};},
 };let counts=[],waiting=false;
 return{host,calls,blocks,accepted,controller,setCounts(v){counts=[...v];},setRelease(v){release=v;},setWaiting(v){waiting=v;},resolveSubmit(){resolveSubmit?.();}};
}

export async function runActronikaEffectsProof({entry='health-codec/local/actronika',fixture='./fixtures/actronika-effects.mjs'}={}){
 const {createActronikaEffectController}=await import(entry);
 const {effectFixture,effectProperties}=await import(fixture);
 const check=(value,message)=>{if(!value)throw Error(message);};
 const f=effectFixture(),c=createActronikaEffectController(f.options);
 check(f.calls.length===0,'inert');check(c.api===f.sdk&&c.connection===f.connection,'exact tools');
 const source=effectProperties({maxDuration:0.008}),e=c.play({patternId:12,properties:source});source.volume=250;
 const receipt=await e.done;
 check(e.properties.volume===100&&e.properties.heading===720,'owned source');
 check(receipt.reason==='deadline'&&receipt.native.stopStatus===0&&receipt.native.state===-1&&!receipt.forced,'finite receipt');
 check(receipt.physicalStopConfirmed===false,'SDK scope');
 const abort=new AbortController(),second=c.play({patternId:12,properties:effectProperties(),signal:abort.signal});abort.abort();
 check((await second.done).reason==='aborted'&&c.activeEffects===0,'cancel');
 check(!c.close().forced,'clean close');
 return{finiteEffectController:true,finiteEffectFields:18,finiteEffectOwnership:true,finiteEffectDeadline:true,nativeSdkLoader:false,simulatedHostOnly:true,physicalOutput:false};
}

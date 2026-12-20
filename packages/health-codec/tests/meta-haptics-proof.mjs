import {setup,render,effect,settings} from './meta-haptics-fixture.mjs';
export function proveMetaHaptics(api) {
 const check=(v,s)=>{if(!v)throw Error(s);};
 const clip=effect(),acf=settings(),one=render(setup(api,{clip,acf}),1),blocks=render(setup(api,{clip,acf}),17);
 check(one.length===200&&one.every((v,i)=>v===blocks[i]),'block clock');
 const text=JSON.stringify(clip),read=api.readMetaHaptic(text);check(read.rawText===text&&read.file.metadata.custom.values[0]===null,'raw asset fidelity');
 const r=setup(api,{clip,acf,mode:'amplitude'}),out=render(r,3);check(out.every(Number.isFinite)&&r.done,'finite amplitude/EOF');r.reset();check(r.positionSamples===0,'reset');r.close();
 let closed=false;try{r.renderInto(new Float32Array(1));}catch(e){closed=e.code==='closed';}check(closed,'terminal close');
 return {samples:one.length,blockInvariant:true,rawPreserved:true,terminalClose:true,sdkLoaded:false,backendInstalled:false,openXrRuntimeExecuted:false,physicalOutput:false};
}

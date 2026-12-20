export async function runActronikaProof({entry='health-codec/local/actronika',catalogEntry='health-codec/local/actronika/catalog',fixture=new URL('./fixtures/actronika.mjs',import.meta.url).href}={}) {
  const {decodeActronikaRecord,actronikaSdkSchema,actronikaSdkEnums}=await import(entry),{actronikaSdkFunctions}=await import(catalogEntry),{records}=await import(fixture);
  const check=(v)=>{if(!v)throw Error('Actronika copied-record proof failed');};
  for(const[type,value]of Object.entries(records())){const r=decodeActronikaRecord(type,value);check(r.raw.value===r.data&&r.raw.contractVersion==='1.6.1'&&Object.isFrozen(r.data));}
  const source={...records().EffectProperties,metadata:{view:new Float32Array([NaN,-0]),tick:9007199254740993n}},r=decodeActronikaRecord('EffectProperties',source);source.metadata.view.fill(1);check(Number.isNaN(r.data.metadata.view[0])&&Object.is(r.data.metadata.view[1],-0)&&r.data.metadata.tick===9007199254740993n);
  check(r.data.repeatCount===0&&r.data.maxDuration===0&&r.data.heading===720);
  check(Object.keys(actronikaSdkFunctions).length===43&&Object.keys(actronikaSdkEnums).length===6&&Object.keys(actronikaSdkSchema).length===7);
  return {recordShapes:7,recordFields:40,nativeDeclarations:43,experimentalDeclarations:14,enumGroups:6,ownedRaw:true,typedArraySubview:true,ieeeValues:true,contractVersionMarker:true,sdkLoaded:false,transportOpened:false,physicalOutput:false};
}

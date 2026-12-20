export async function runForceDimensionProof(specifier='health-codec/local/force-dimension'){
 const {decodeForceDimensionRead,forceDimensionReads,forceDimensionFunctions}=await import(specifier);
 const r=decodeForceDimensionRead('dhdGetPosition',{deviceId:0,result:1,outputs:{px:-0,py:1,pz:2},sourceClock:'9007199254740993'});
 const error=decodeForceDimensionRead('dhdGetPosition',{deviceId:0,result:-1,outputs:{px:NaN}});
 if(r.kind!=='success'||!r.cached||!Object.is(r.outputs.px,-0)||r.raw.sourceClock!=='9007199254740993'||error.kind!=='error'||Object.hasOwn(error,'outputs'))throw Error('Native result contract failed');
 return {nativeFunctions:Object.keys(forceDimensionFunctions).length,selectedReadContracts:Object.keys(forceDimensionReads).length,negativeZero:true,sourceClockPreserved:true,cachedReadMarked:true,errorPointersNotPromoted:true,optionalBackendImported:false,vendorSdkLoaded:false,deviceConnected:false,outputDispatched:false};
}

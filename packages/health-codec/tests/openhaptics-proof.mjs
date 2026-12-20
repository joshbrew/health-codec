export async function runOpenHapticsProof(specifier='health-codec/local/openhaptics'){
 const {decodeOpenHapticsRead,openHapticsCatalogs,openHapticsReads}=await import(specifier);
 const receipt={profile:'windows-3.5.0-x64',deviceHandle:7,accessor:'hdGetDoublev',values:[12,-0,8],errors:[],errorsComplete:true,sourceClock:'9007199254740999'};
 const p=decodeOpenHapticsRead('HD_CURRENT_POSITION',receipt);
 const n=9223372036854775807n,l=decodeOpenHapticsRead('HD_CURRENT_ENCODER_VALUES',{...receipt,profile:'linux-3.4-0-amd64',accessor:'hdGetLongv',values:[n,0n,1n,2n,3n,4n]});
 const failed=decodeOpenHapticsRead('HD_CURRENT_POSITION',{...receipt,errors:[{errorCode:0x0302,internalErrorCode:-8,hHD:9}],values:[NaN]});
 if(p.kind!=='success'||!Object.is(p.values[1],-0)||p.raw.sourceClock!==receipt.sourceClock||l.kind!=='success'||l.values[0]!==n||failed.kind!=='error'||Object.hasOwn(failed,'values'))throw Error('Native receipt contract');
 return {profiles:Object.keys(openHapticsCatalogs).length,nativeFunctionsPerProfile:Object.keys(openHapticsCatalogs['windows-3.5.0-x64'].functions).length,selectedParameters:Object.keys(openHapticsReads).length,negativeZero:true,losslessLinuxLong:true,errorPointersNotPromoted:true,sourceClocksPreserved:true,optionalBackendImported:false,vendorSdkLoaded:false,schedulerStarted:false,deviceConnected:false,outputDispatched:false};
}

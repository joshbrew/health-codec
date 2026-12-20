import{fileFixture,nativeName}from"./viatom-files.mjs";import{bp2Pins}from"./viatom-bp2-native.mjs";
export const bp2StoredOptions=kind=>({profile:"bp2-sdk139-stored",kind,expectedVersion:1,checksum:"preserve"});
export function bp2Stored(kind="ecg",{words=[-32768,-1,0,1,32767],result=0x800001ff,extra=3}={}){
 const b=new Uint8Array(kind==="ecg"?48+words.length*2:19+extra),d=new DataView(b.buffer);b[0]=1;b[1]=kind==="ecg"?2:1;d.setUint32(2,0xffffffff,true);b[9]=255;
 if(kind==="ecg"){d.setUint32(10,0xffffffff,true);d.setUint32(16,result,true);d.setUint16(20,65535,true);d.setUint16(22,65534,true);d.setUint16(24,65533,true);d.setUint16(26,65532,true);b[28]=1;b.fill(0xa5,29,48);words.forEach((n,i)=>d.setInt16(48+i*2,n,true));}
 else{b[6]=255;d.setUint16(7,65535,true);b[10]=254;d.setUint16(11,65535,true);d.setUint16(13,65534,true);d.setUint16(15,65533,true);b[17]=255;b[18]=1;b.fill(0xa5,19);}
 return b;
}
export function bp2Files(kind="ecg",{respond,bytes=bp2Stored(kind),declaredBytes=bytes.length,...other}={}){
 let f;f=fileFixture("oxy2",{...other,bytes,declaredBytes,respond:r=>{const custom=respond?.(r);if(custom!==undefined)return custom;if(r.command===242){f.fileState.opened++;const b=new Uint8Array(4);new DataView(b.buffer).setUint32(0,declaredBytes,true);return b;}}});
 return{...f,bytes,fileName:nativeName,options:{profile:"bp2-sdk139-rt",source:f.options.source,expectedDeviceId:f.options.expectedDeviceId,expectedInfo:structuredClone(bp2Pins),responseStatus:1,responseCounter:"echo-request",openLink:()=>f.link,timeoutMs:100,closeTimeoutMs:100}};
}

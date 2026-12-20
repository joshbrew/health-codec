export async function runUltraleapHapticsProof(specifier='health-codec/local/ultraleap-haptics'){
 const {ultraleapHapticsContract:c,decodeUltraleapHapticsControlPoint:point,decodeUltraleapHapticsHistory:history,decodeUltraleapHapticsFirmwareVersions:firmware}=await import(specifier);
 const b=new Uint8Array(36),v=new DataView(b.buffer);v.setFloat32(0,-0,true);v.setFloat32(4,1.25,true);v.setUint32(8,0x7fc12345,true);v.setFloat32(24,2,true);v.setFloat64(28,42.5,true);const r=point(b);
 if(!Object.is(r.cp.x,-0)||r.cp.y!==1.25||!Number.isNaN(r.cp.z)||r.cp.intensity!==2||r.time!==42.5||new DataView(r.raw.buffer).getUint32(8,true)!==0x7fc12345)throw Error('Packed control point');
 const batch=new Uint8Array(72);batch.set(b);batch.set(b,36);const h=history(batch,2);if(h.length!==2||h[0].raw.buffer!==h[1].raw.buffer||h[0].raw.buffer===batch.buffer)throw Error('Owned batch');
 const f=new Uint8Array(72);new DataView(f.buffer).setUint32(60,0xf0000005,true);f[64]=5;f[67]=1;f[68]=0;f[69]=0xcc;const fw=firmware(f);if(fw.hardware_version.git_hash!==0xf0000005||fw.hardware_version.major!==5||fw.hardware_version.valid!==false||fw.hardware_version.raw[9]!==0xcc)throw Error('Firmware ABI');
 if(Object.keys(c.functions).length!==54||Object.keys(c.constants).length!==48||c.documentedHardware[0]!=='HDK-REC192'||c.functions.ulh_device_consume_control_point_history.effect!=='history-mutation'||c.constants.ULH_ERROR_INTERNAL!==-0xc0de||c.nativeExecutorInThisEntry!==false)throw Error('Pinned declaration catalog');
 return {pinnedSdk4ModelSplit:true,packedControlPointAndTime:true,rawNaNPayloadAndNegativeZero:true,ownedBoundedHistory:true,firmwareFieldsAndPadding:true,nativeBackendImported:false,vendorLibraryExecuted:false,deviceOpened:false,outputDispatched:false};
}

export async function runUltraleapHapticsHostProof(options){
 const {createUltraleapHaptics}=await import('health-codec-node/ultraleap-haptics');const c=createUltraleapHaptics(options);try{
  const m=await c.ready;if(!m.selectionVerified||m.emitting||m.emissionEnabledByOwner||m.physicalIdentityVerified||m.libraryVersion.major_version!==4||m.historyMaximum!==8192n)throw Error('SDK startup');
  const r=await c.read(1);if(r.writtenCount!==1||r.points[0].cp.x!==1||!Object.is(r.points[0].cp.y,-0)||!Number.isNaN(r.points[0].cp.z)||r.points[0].time!==100.25)throw Error('Packed history');
  const f=await c.api.ulh_device_get_firmware_versions();if(f.firmware.hardware_version.git_hash!==0xf0000005||f.raw[69]!==0xcc)throw Error('Firmware receipt');
  const s=await c.api.ulh_device_hape_is_emitting();if(s.nativeStatus!==0||s.value!==false)throw Error('SDK emission state');const close=await c.close();if(close.forced||!close.handleClosed||!close.contextClosed||!close.nonemittingObserved||!close.processExited||close.physicalStopAcknowledged)throw Error('SDK cleanup');
  return {nonemittingNativeOwner:true,explicitCandidateAndByteIdentity:true,typedPackedHistoryAndFirmware:true,sizeTRetainedAsBigInt:true,demandDrivenReads:true,canonicalWire:true,separateInactiveCloseContextReceipts:true,actualProcessExit:true,compiledSyntheticSdk:true,optionalBackendInstalled:false,vendorLibraryLoaded:false,physicalDeviceOpened:false,outputDispatched:false};
 }finally{await c.close();}
}

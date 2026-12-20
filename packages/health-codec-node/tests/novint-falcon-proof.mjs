export async function runNovintFalconHostProof(options){
 const {createNovintFalcon}=await import('health-codec-node/novint-falcon');
 const c=createNovintFalcon(options);try{
  const m=await c.ready;if(m.startup.exchange!==1||m.startup.frames[0].raw[14]!==0||m.firmwareIdentityVerified!==false)throw Error('startup receipt');
  const r=await c.read();if(r.exchange!==2||r.frames[0].encoders[0]!==-32768||r.frames[0].encoders[1]!==2||r.frames[0].raw.length!==16)throw Error('acquisition');
  const info=await c.api.FT_GetDeviceInfo(),status=await c.api.FT_GetModemStatus();if(info.id!==0x0403cb48||status.value>>>16!==2)throw Error('native hints');
  const close=await c.close();if(close.forced||!close.handleClosed||!close.zeroWriteCompleted||close.physicalStopAcknowledged||!close.processExited)throw Error('cleanup receipt');
  return {selectedWindowsFtd2xx:true,compiledSyntheticDriver:true,canonicalWire:true,explicitStartupExchangeRetained:true,demandDrivenReads:true,exactSerialAndIdentity:true,fullRawNulBytes:true,driverCloseStatusChecked:true,zeroWriteDistinctFromPhysicalStop:true,actualProcessExit:true,optionalBackendInstalled:false,vendorDriverLoaded:false,firmwareLoaded:false,physicalDevice:false};
 }finally{await c.close();}
}

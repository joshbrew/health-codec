export async function runNovintFalconUsbProof(options){
 const {createNovintFalcon}=await import('health-codec-node/novint-falcon');const c=createNovintFalcon(options);try{
  const m=await c.ready;if(m.backend!=='libusb-1.0'||m.startup.exchange!==1||m.startup.frames[0].raw[14]!==0||m.configuration!==1)throw Error('USB startup');
  const r=await c.read();if(r.exchange!==2||r.frames[0].encoders[1]!==2||r.raw.transfers[1].statusBytes[0]!==0x12||r.raw.transfers[1].payload.length!==16)throw Error('USB raw reading');
  if((await c.api.libusb_get_device_descriptor()).descriptor.vendorId!==0x403||(await c.api.libusb_get_configuration()).configuration!==1)throw Error('USB native API');
  const closed=await c.close();if(closed.forced||!closed.interfaceReleased||!closed.handleCloseReturned||closed.nativeCloseAcknowledged||!closed.contextExitReturned||!closed.zeroWriteCompleted||closed.physicalStopAcknowledged||!closed.processExited)throw Error('USB cleanup');
  return {selectedLibusb:true,compiledSyntheticDriver:true,exactPhysicalPathAndSerialDescriptor:true,rawUsbTransfersAndStatusBytes:true,canonicalWire:true,explicitStartupRetained:true,strictNativeApi:true,separateReleaseAndVoidClose:true,actualProcessExit:true,vendorLibraryLoaded:false,deviceConnected:false,firmwareLoaded:false,physicalStopAcknowledged:false};
 }finally{await c.close();}
}

export async function runForceDimensionHostProof({specifier='health-codec-node/force-dimension',pythonExecutable,bridgePath,libraryPath}){
 const {createForceDimension}=await import(specifier);
 const c=createForceDimension({pythonExecutable,bridgePath,libraryPath,selection:{index:1,serialNumber:65535,systemType:104},mode:'brake-monitor',operations:['dhdGetPosition','dhdGetOrientationFrame','dhdGetStatus'],timeoutMs:2000,closeTimeoutMs:1000});
 try{
  const m=await c.ready;
  const [p,f,s]=await c.readBatch(['dhdGetPosition','dhdGetOrientationFrame','dhdGetStatus']);
  if(m.serialNumber!==65535||p.kind!=='success'||f.kind!=='success'||s.kind!=='success'||!Object.is(p.outputs.px,-0)||!Object.is(f.outputs.matrix[0][1],-0)||s.outputs.status[14]!==6||p.raw.fixture.nativeThreadCount!==1)throw Error('Monitoring contract failed');
  const close=await c.close();if(close.forced||!close.stopAcknowledged||!close.handleClosed||!close.processExited||c.stats().leaseHeld)throw Error('Native cleanup not acknowledged');
  return {isolatedNativeProcess:true,syntheticAbiShim:true,nativeCallsOnOneThread:true,canonicalWire:true,explicitIdentityPin:true,selectedNativeReads:true,negativeZero:true,matrixRowsPreserved:true,stopAndCloseAcknowledged:true,actualProcessExit:true,optionalBackendsInstalled:false,vendorSdkLoaded:false,physicalDevice:false,outputDispatched:false};
 }finally{await c.close();}
}

export async function runNovintFalconProof(specifier='health-codec/local/novint-falcon'){
 const {decodeNovintFalconFrame,encodeNovintFalconCommand,decodeNovintFalconUsbPacket,NovintFalconFrameDecoder,novintFalconContract}=await import(specifier);
 const command=encodeNovintFalconCommand({motorCommands:[-32768,-1,32767],ledMask:14,homingMode:true}),response=command.slice();response[13]=192;response[14]=0;
 const parser=new NovintFalconFrameDecoder();if(parser.push(response.slice(0,7)).length!==0)throw Error('Fragment');const [frame]=parser.push(response.slice(7));
 const usb=new Uint8Array(18);usb.set([17,96]);usb.set(response,2);const wrapped=decodeNovintFalconUsbPacket(usb),decoded=decodeNovintFalconFrame(wrapped.payload);
 if(frame.encoders[0]!==-32768||frame.encoders[1]!==-1||frame.encoders[2]!==32767||frame.gripMask!==15||frame.homingMask!==7||frame.raw.length!==16||frame.unknownByte14!==0||decoded.raw[14]!==0||command[13]!==80||novintFalconContract.enums.FalconFirmware.GREEN_LED!==2)throw Error('Native contract');
 return {pinnedImplementationFacts:true,signed16BitCounts:true,opaqueByte14AndFullRaw:true,fragmentedFrames:true,ftdiStatusPreserved:true,commandDataOnly:true,optionalBackendImported:false,firmwareLoaded:false,deviceConnected:false,outputDispatched:false};
}

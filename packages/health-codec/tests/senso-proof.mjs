export async function runSensoProof({entry='health-codec/local/senso',wireEntry='health-codec/rpc/wire'}={}){
 const {decodeSensoMessage,encodeSensoCommand,SensoDecoder,sensoDk3Effects}=await import(entry),{encodeHealthWire,decodeHealthWire}=await import(wireEntry);
 const check=(v,message)=>{if(!v)throw Error(message);};
 const text='{"type":"position","src":"aa:bb:cc:dd:ee:ff","name":"Senso résumé","version":"3.1","data":{"type":"lh","ts":"00018446744073709551615","palm":{"pos":[0,0,0],"quat":[1,0,0,0],"delta":-0},"fingers":[{"ang":[0,0]},{"ang":[0,0]},{"ang":[0,0]},{"ang":[0,0]},{"ang":[0,0]}],"extra":{"nullable":null,"spaces":"keep  spaces"}}}',bytes=new TextEncoder().encode(text);
 const f=decodeSensoMessage(bytes,{protocol:'dk3'});bytes.fill(0);check(f.kind==='position'&&f.raw.bytes[0]===123,'Owned frame');check(f.packet.data.ts==='00018446744073709551615','Source clock');check(Object.is(f.packet.data.palm.delta,-0),'Negative zero');check(f.packet.data.extra.spaces==='keep  spaces','Source whitespace');
 const decoder=new SensoDecoder({protocol:'dk3'});let frames=[];for(const byte of new TextEncoder().encode(text+'\r\n'))frames.push(...decoder.push(Uint8Array.of(byte)));decoder.finish();check(frames.length===1&&frames[0].packet.name==='Senso résumé','UTF8 streaming');
 const roundtrip=decodeHealthWire(encodeHealthWire(f));check(Object.is(roundtrip.packet.data.palm.delta,-0)&&roundtrip.raw.bytes[0]===123,'Canonical wire');
 const command=encodeSensoCommand({type:'vibration',data:{type:'wrist',code:sensoDk3Effects.VibroClickWeak}},{protocol:'dk3',transport:'udp'});check(command.text==='{"type":"vibration","data":{"type":"wrist","code":20}}','Native effects');check(Object.keys(sensoDk3Effects).length===34,'Sample effect table');
 const unknown=decodeSensoMessage('{"type":"future","value":null}',{protocol:'dk3'});check(unknown.kind==='unknown'&&unknown.packet.value===null,'Unknown native type');
 return{protocolWorkflow:true,ownedBytes:true,sourceClockString:true,sourceNegativeZero:true,utf8SplitFraming:true,canonicalWire:true,sourceEffectIds:34,unknownFields:true,runtimeDependencies:0,sdkLoaded:false,transportOpened:false,physicalOutput:false};
}

/** Same pure native protocol workflow in an actual browser worker and isolated installed package. */
export async function runHaplyProof(entry='health-codec/local/haply'){
 const h=await import(entry),text=' {"session_id":7,"inverse3":[{"device_id":"selected","config":{"type":"inverse3"},"state":{"cursor_position":{"x":-0,"y":0.1,"z":0.2},"unknown_clock":"18446744073709551615"},"status":{"ready":true}}],"future":{"kept":true}} ';
 const bytes=new TextEncoder().encode(text),frame=h.decodeHaplyFrame(bytes,{kind:'inventory'});bytes.fill(0);
 if(!Object.is(frame.packet.inverse3[0].state.cursor_position.x,-0)||frame.raw.text!==text||frame.raw.bytes[0]!==32||!frame.raw.packet.future.kept)throw Error('Lost native source data');
 const probe=JSON.parse(new TextDecoder().decode(h.encodeHaplyCommand(h.haplyProbe({family:'inverse3',deviceId:'selected'}))));
 if(Object.keys(probe.inverse3[0].commands).join()!=='probe_position')throw Error('Unexpected control');
 const request=h.prepareHaplyHttpRequest('getSessionProfile',{path:{session_id:7}});if(request.path!=='/sessions/7/profile'||request.mutates)throw Error('Wrong native route');
 const version={project_name:'synthetic',project_version:'3.5.0',git_branch:'fixture',git_tag:'fixture',git_hash:'fixture',git_describe:'fixture',build_time:'original-string'};
 const response=h.decodeHaplyHttpResponse('getVersion',200,JSON.stringify(version));if(response.kind!=='success'||response.packet.build_time!=='original-string')throw Error('Wrong native response');
 const event=h.decodeHaplyEvent('{"name":"future-event","category":"system","level":"notice","data":{"counter":"18446744073709551615"},"message":"synthetic"}');
 if(event.packet.data.counter!=='18446744073709551615')throw Error('Lost event data');
 return {nativeFrameAndEventTools:true,rawBytesAndNegativeZero:true,unknownFieldsAndClockStrings:true,monitoringProbeOnly:true,httpOperationCount:Object.keys(h.haplyHttpOperations).length,integerSessionPath:true,deviceConnected:false,serviceLaunched:false,physicalOutput:false,optionalBackendImported:false};
}

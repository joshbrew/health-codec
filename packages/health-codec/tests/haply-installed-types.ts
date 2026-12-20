import {encodeHaplyCommand,haplyProbe,prepareHaplyHttpRequest,decodeHaplyHttpResponse} from 'health-codec/local/haply';
encodeHaplyCommand(haplyProbe({family:'inverse3',deviceId:'selected'}));
prepareHaplyHttpRequest('getSessionProfile',{path:{session_id:7}});
const response=decodeHaplyHttpResponse('getVersion',200,'{}');
if(response.kind==='success'){const version:string=response.packet.project_version;void version;}
// @ts-expect-error integer native session selector
prepareHaplyHttpRequest('getSessionProfile',{path:{session_id:'7'}});
// @ts-expect-error unknown native command cannot be silently ignored
encodeHaplyCommand({inverse3:[{device_id:'selected',commands:{setCursorForce:{}}}]});

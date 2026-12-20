import {decodeHaplyFrame,encodeHaplyCommand,haplyProbe,prepareHaplyHttpRequest,decodeHaplyHttpResponse} from 'health-codec/local/haply';
import type {HaplyWsInverse3State,HaplyHttpVersionResponse} from 'health-codec/local/haply';
const probe=haplyProbe({family:'inverse3',deviceId:'049D'});
encodeHaplyCommand(probe);
encodeHaplyCommand({inverse3:[{device_id:'049D',commands:{set_cursor_force:{vector:{x:0,y:0,z:0},execute:false}}}]});
const frame=decodeHaplyFrame('{}',{kind:'inventory'});
const state:HaplyWsInverse3State|undefined=frame.packet.inverse3?.[0]?.state;
const x:number|undefined=state?.cursor_position?.x;
prepareHaplyHttpRequest('setDeviceDamping',{path:{device_type:'inverse3',id_or_index:'049D'},query:{session:'7'},body:{scalar:0.1}});
const response=decodeHaplyHttpResponse('getVersion',200,'{}');
if(response.kind==='success'){const version:HaplyHttpVersionResponse=response.packet;void version.project_version;}
// @ts-expect-error native command spelling is exact
encodeHaplyCommand({inverse3:[{device_id:'049D',commands:{setCursorForce:{vector:{x:0,y:0,z:0}}}}]});
// @ts-expect-error required native session selector
prepareHaplyHttpRequest('setDeviceDamping',{path:{device_type:'inverse3',id_or_index:'049D'},body:{scalar:0.1}});
// @ts-expect-error probe family cannot infer arbitrary hardware
haplyProbe({family:'falcon',deviceId:'049D'});
// @ts-expect-error a service version string is not a number
if(response.kind==='success'){const bad:number=response.packet.project_version;void bad;}
void x;

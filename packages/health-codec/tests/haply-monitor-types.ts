import {createHealthApi} from 'health-codec/api';
import {haplyDevice,haplyEventsDevice} from 'health-codec/local/haply/device';
import {connectHaply} from 'health-codec/local/haply/connection';
const options={url:'ws://127.0.0.1:10001/',selection:{family:'inverse3' as const,deviceId:'selected'},endpointAccess:true as const,expectedServiceVersion:'3.5.0'};
const definition=haplyDevice({...options,onObservation(value,context){const family:'inverse3'=value.family;const x:number|undefined=value.device.state?.cursor_position?.x;context.signal.throwIfAborted();void family;void x;}});
const api=createHealthApi({arm:definition});const arm=api.device('arm');
async function workflow(){await arm.start();const activity=await arm.getActivity();if(activity.status==='ok'){const x:number|undefined=activity.data.activity.state?.cursor_position?.x;void x;}const native=arm.api.connection();const selection:'inverse3'=native.profile().selection.family;const raw:string=native.api.versionRaw.text;void raw;void selection;
 // @ts-expect-error current control force is not exposed as a measured force sensor
 await arm.getForce();
 // @ts-expect-error no actuator command is offered by the monitoring handle
 await arm.command('setForce',{x:1});
 await api.close();}
const events=haplyEventsDevice({url:'ws://127.0.0.1:10020/',serviceUrl:'http://127.0.0.1:10001/',serviceWideAccess:true,expectedServiceVersion:'3.5.0',onObservation(value){const level:string=value.packet.level;void level;}});
// @ts-expect-error whole-endpoint raw permission is required
connectHaply({url:'ws://127.0.0.1:10001/',selection:{family:'inverse3',deviceId:'selected'},expectedServiceVersion:'3.5.0'});
// @ts-expect-error events require explicit service-wide access
haplyEventsDevice({url:'ws://127.0.0.1:10020/',serviceUrl:'http://127.0.0.1:10001/',expectedServiceVersion:'3.5.0'});
void events;void workflow;

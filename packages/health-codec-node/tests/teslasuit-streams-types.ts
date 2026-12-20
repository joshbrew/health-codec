import {startTeslasuitStreams} from 'health-codec-node/teslasuit/streams';
import type {TeslasuitNativeFrame,TeslasuitStreamsClose} from 'health-codec-node/teslasuit/streams';
import type {TeslasuitSdkBinding} from 'health-codec-node/teslasuit/sdk';
import type {TsDeviceHandle} from 'health-codec/local/teslasuit';
declare const sdk:TeslasuitSdkBinding,device:TsDeviceHandle;
const session=startTeslasuitStreams(sdk,{device,streams:{ppg:'attached',rawPpg:'owned'},initializedOutputStatuses:[0],successfulCommandStatuses:[0],onFrame(frame){
 if(frame.kind==='rawPpg'){const samples:BigUint64Array|null=frame.data.nodes[0].infrared_data.value;void samples;}
 if(frame.kind==='ppg'){const valid:boolean|null=frame.data.nodes[0].is_heart_rate_valid.value;void valid;}
 // @ts-expect-error Unselected EMG callback data is absent from the discriminated union.
 frame.data.options;
}});
const emg=startTeslasuitStreams(sdk,{device,streams:{emg:'owned'},selection:{emgChannelIndexesByNode:{7:[9]}},initializedOutputStatuses:[0],successfulCommandStatuses:[0],onFrame(frame){const samples:BigInt64Array|null=frame.data.nodes[0].channels[0].channel_data.value;void samples;}});
// @ts-expect-error Selected IMU requires explicit source bone indexes.
startTeslasuitStreams(sdk,{device,streams:{mocapSensors:'owned'},initializedOutputStatuses:[0],successfulCommandStatuses:[0],onFrame(){}});
// @ts-expect-error BIA never owns or starts excitation through passive sensor acquisition.
startTeslasuitStreams(sdk,{device,streams:{bia:'owned'},initializedOutputStatuses:[0],successfulCommandStatuses:[0],onFrame(){}});
declare const receipt:TeslasuitStreamsClose;
// @ts-expect-error Software stop acceptance cannot certify native callback drain.
const drained:true=receipt.callbacksDrained;
declare const raw:TeslasuitNativeFrame<{rawPpg:'attached'}>;
const tick:bigint|null=raw.data.nodes[0].timestamp.value;
void[session,emg,drained,tick];

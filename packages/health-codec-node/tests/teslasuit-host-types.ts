import {createTeslasuitHost} from 'health-codec-node/teslasuit/host';
import type {TeslasuitHostOptions,TeslasuitSdkClose} from 'health-codec-node/teslasuit/host';
import type {TeslasuitSdkBinding} from 'health-codec-node/teslasuit/sdk';
import {teslasuitDevice} from 'health-codec/local/teslasuit';
import type {TsDeviceHandle,TeslasuitHost} from 'health-codec/local/teslasuit';
declare const sdk:TeslasuitSdkBinding;
const config:TeslasuitHostOptions={exclusiveInitializationStatuses:[0],initializedOutputStatuses:[0],successfulCommandStatuses:[0],selection:{emgChannelIndexesByNode:{7:[9]}},onDiagnostic(d){const code:string=d.code;void code;}};
const host=createTeslasuitHost(sdk,config),compatible:TeslasuitHost=host;
const definition=teslasuitDevice({host,sourceId:'selected',selection:{device:{uuid:new Uint8Array(16)},productType:1,deviceSide:0},expectedSdkVersion:{major:2,minor:5,patch:1,build:7},streams:{ppg:'owned',emg:'attached'}});
const handle:TsDeviceHandle=definition.api.connection().handle;
const callbackCount:number|null=definition.api.connection().stats().stream?.callbacks??null;
const originalStatus:number=definition.api.native.ts_device_get_product_type(handle);
const receipt:Promise<TeslasuitSdkClose>=definition.api.connection().close();
// @ts-expect-error Unselected IMU does not create a generic accelerometer getter.
definition.getAccelerometer;
// @ts-expect-error Required SDK ownership-status policy cannot be omitted.
createTeslasuitHost(sdk,{initializedOutputStatuses:[0],successfulCommandStatuses:[0]});
// @ts-expect-error Names/serial and UUIDs are obtained through typed descriptors,not arbitrary ad-hoc fields.
definition.api.connection().descriptor.arbitraryField;
void[compatible,callbackCount,originalStatus,receipt];

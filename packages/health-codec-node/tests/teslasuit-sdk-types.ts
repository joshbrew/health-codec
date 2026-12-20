import {loadTeslasuitSdk,teslasuitEstimatedAbi} from 'health-codec-node/teslasuit/sdk';
import type {TeslasuitSdkOptions,TeslasuitSdkBinding} from 'health-codec-node/teslasuit/sdk';
import type {TeslasuitNativePointer,TsDeviceHandle,TsVersion} from 'health-codec/local/teslasuit';
const options:TeslasuitSdkOptions={libraryPath:'C:/trusted/teslasuit_api.dll',librarySha256:'0'.repeat(64),abiProfile:'estimated-windows-x64'};
const sdk:Promise<TeslasuitSdkBinding>=loadTeslasuitSdk(options);
const estimated:false=teslasuitEstimatedAbi.vendorValidated;
declare const binding:TeslasuitSdkBinding;
const version:TsVersion=binding.api.ts_get_version();
const handle:TsDeviceHandle=binding.api.ts_device_open(0n as TeslasuitNativePointer<'TsDevice*'>);
const recordName:string=binding.types.TsHrv;
// @ts-expect-error Only explicitly estimated profile is available without the vendor SDK.
loadTeslasuitSdk({...options,abiProfile:'verified'});
// @ts-expect-error Branded native pointer is not a copied JavaScript record.
binding.api.ts_device_open({uuid:new Uint8Array(16)});
// @ts-expect-error Native uint64 arguments require exact bigint.
binding.api.ts_emg_get_channel_data(0n as TeslasuitNativePointer<'TsEmgData'>,0,0,0n as TeslasuitNativePointer<'int64_t*'>,2);
// @ts-expect-error Native callback registration never accepts an unowned JavaScript function.
binding.api.ts_mocap_set_sensor_skeleton_update_callback(handle,()=>{},0n as TeslasuitNativePointer<'void*'>);
// @ts-expect-error A loaded estimated binding cannot claim vendor validation.
const validated:true=binding.vendorValidated;
void[sdk,estimated,version,handle,recordName,validated];

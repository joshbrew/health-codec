import {createOpenHaptics,type OpenHapticsOptions,type OpenHapticsConnection,type OpenHapticsMonitorRead} from 'health-codec-node/openhaptics';
const options={pythonExecutable:'/python',bridgeLibraryPath:'/monitor.so',libraryPath:'/libHD.so',profile:'linux-3.4-0-amd64',selection:{configName:'name',serialNumber:new Uint8Array([1])},mode:'stopped-scheduler-monitor',reads:[{parameter:'HD_CURRENT_POSITION',accessor:'hdGetDoublev',count:3},{parameter:'HD_CURRENT_ENCODER_VALUES',accessor:'hdGetLongv',count:6}]} as const satisfies OpenHapticsOptions<readonly [{parameter:'HD_CURRENT_POSITION';accessor:'hdGetDoublev';count:3},{parameter:'HD_CURRENT_ENCODER_VALUES';accessor:'hdGetLongv';count:6}]>;
const board=createOpenHaptics(options);
async function hints(){
 const position=await board.api.hdGetDoublev('HD_CURRENT_POSITION');if(position.kind==='success'){const mm:number=position.values[2];void mm;}
 const encoders=await board.api.hdGetLongv('HD_CURRENT_ENCODER_VALUES');if(encoders.kind==='success'){const raw:bigint=encoders.values[5];void raw;}
 const batch=await board.readBatch(['HD_CURRENT_ENCODER_VALUES','HD_CURRENT_POSITION']);if(batch[0].kind==='success'){const n:bigint=batch[0].values[0];void n;}
 // @ts-expect-error Unselected native parameter.
 await board.read('HD_LAST_POSITION');
 // @ts-expect-error Wrong selected accessor.
 await board.api.hdGetDoublev('HD_CURRENT_ENCODER_VALUES');
 // @ts-expect-error No actuator executor.
 board.api.hdSetDoublev('HD_CURRENT_FORCE',[1,2,3]);
 // @ts-expect-error Three-component native position.
 const wrong:typeof options.reads[0]={parameter:'HD_CURRENT_POSITION',accessor:'hdGetDoublev',count:6};void wrong;
}
void hints;
function broadDevice(board:OpenHapticsConnection<readonly OpenHapticsMonitorRead[]>){void board.api.hdGetDoublev('HD_CURRENT_POSITION');void board.api.hdGetString('HD_VERSION');}
void broadDevice;

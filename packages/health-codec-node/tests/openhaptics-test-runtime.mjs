import {resolve,join} from 'node:path';
import {openHapticsReads} from 'health-codec/local/openhaptics';
export const allOpenHapticsReads=Object.entries(openHapticsReads).map(([parameter,spec])=>({parameter,accessor:spec.accessors.includes('hdGetDoublev')?'hdGetDoublev':spec.accessors[0],count:spec.kind==='bytes'?0:spec.lengths.at(-1)}));
export const commonReads=allOpenHapticsReads.filter(r=>['HD_CURRENT_POSITION','HD_CURRENT_ENCODER_VALUES','HD_CURRENT_FORCE','HD_CURRENT_TORQUE','HD_CURRENT_JOINT_TORQUE','HD_CURRENT_GIMBAL_TORQUE','HD_UPDATE_RATE'].includes(r.parameter));
export function openHapticsTestOptions(mode='normal',extra={}){return {
 pythonExecutable:process.env.HEALTH_CODEC_OPENHAPTICS_PYTHON??process.env.HEALTH_CODEC_PLUX_TEST_PYTHON??join(process.env.LOCALAPPDATA??'','Programs/Python/Python311/python.exe'),
 bridgeLibraryPath:process.env.HEALTH_CODEC_OPENHAPTICS_MONITOR??resolve('.temp/openhaptics-final-native/monitor.dll'),
 libraryPath:process.env.HEALTH_CODEC_OPENHAPTICS_FIXTURE??resolve('.temp/openhaptics-final-native/fixture.dll'),
 profile:'windows-3.5.0-x64',selection:{configName:mode,serialNumber:new Uint8Array([79,72,255])},mode:'stopped-scheduler-monitor',reads:commonReads.map(r=>({...r})),timeoutMs:2000,closeTimeoutMs:500,...extra,
};}

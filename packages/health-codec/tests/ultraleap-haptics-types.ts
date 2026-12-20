import {ultraleapHapticsContract,decodeUltraleapHapticsControlPoint,decodeUltraleapHapticsHistory,decodeUltraleapHapticsFirmwareVersions,type UltraleapHapticsTimedControlPoint} from 'health-codec/local/ultraleap-haptics';
const p:UltraleapHapticsTimedControlPoint=decodeUltraleapHapticsControlPoint(new Uint8Array(36));const intensity:number=p.cp.intensity;void intensity;
const time:number=p.time;void time;const raw:Uint8Array=p.raw;void raw;
const history=decodeUltraleapHapticsHistory(new Uint8Array(),0);const record:UltraleapHapticsTimedControlPoint|undefined=history[0];void record;
const versions=decodeUltraleapHapticsFirmwareVersions(new Uint8Array(72));const valid:boolean=versions.mcu_dfu_flashloader_version.valid;void valid;const hash:number=versions.fpga_solver_version.git_hash;void hash;
const status:-4097=ultraleapHapticsContract.constants.ULH_ERROR_INVALID_ARGUMENT;void status;
const effect:'emission-state'=ultraleapHapticsContract.functions.ulh_device_hape_stop.effect;void effect;
const noExecutor:false=ultraleapHapticsContract.nativeExecutorInThisEntry;void noExecutor;
const rawCSignature:'const char*'=ultraleapHapticsContract.functions.ulh_device_get_model_name.returns;void rawCSignature;
// @ts-expect-error No invented acquisition clock.
p.timeMs;
// @ts-expect-error No measured acoustic pressure in rendered control points.
p.cp.pressure;
// @ts-expect-error No executable native methods in the declaration catalog.
ultraleapHapticsContract.functions.ulh_device_hape_start();
// @ts-expect-error Wrong firmware member name is not silently accepted.
versions.calibration;
// @ts-expect-error Immutable source facts.
ultraleapHapticsContract.nativeExecutorInThisEntry=true;

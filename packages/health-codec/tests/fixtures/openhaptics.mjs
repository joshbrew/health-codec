// Independent native buffer examples selected from the reviewed API table rows.
const groups=[
 ['hdGetIntegerv',1,['HD_CURRENT_BUTTONS','HD_LAST_BUTTONS','HD_USER_STATUS_LIGHT','HD_INPUT_DOF','HD_OUTPUT_DOF','HD_CALIBRATION_STYLE','HD_UPDATE_RATE','HD_INSTANTANEOUS_UPDATE_RATE']],
 ['hdGetBooleanv',1,['HD_CURRENT_SAFETY_SWITCH','HD_CURRENT_INKWELL_SWITCH','HD_LAST_SAFETY_SWITCH','HD_LAST_INKWELL_SWITCH']],
 ['hdGetLongv',6,['HD_CURRENT_ENCODER_VALUES','HD_LAST_ENCODER_VALUES']],
 ['hdGetLongv',3,['HD_CURRENT_MOTOR_DAC_VALUES']],
 ['hdGetDoublev',3,['HD_CURRENT_POSITION','HD_LAST_POSITION','HD_CURRENT_VELOCITY','HD_LAST_VELOCITY','HD_CURRENT_ANGULAR_VELOCITY','HD_LAST_ANGULAR_VELOCITY','HD_CURRENT_JOINT_ANGLES','HD_LAST_JOINT_ANGLES','HD_CURRENT_GIMBAL_ANGLES','HD_LAST_GIMBAL_ANGLES','HD_CURRENT_FORCE','HD_CURRENT_TORQUE','HD_CURRENT_JOINT_TORQUE','HD_CURRENT_GIMBAL_TORQUE']],
 ['hdGetDoublev',16,['HD_CURRENT_TRANSFORM','HD_LAST_TRANSFORM']],
 ['hdGetDoublev',6,['HD_MAX_WORKSPACE_DIMENSIONS','HD_USABLE_WORKSPACE_DIMENSIONS']],
 ['hdGetFloatv',1,['HD_TABLETOP_OFFSET','HD_SOFTWARE_FORCE_IMPULSE_LIMIT']],
 ['hdGetDoublev',1,['HD_CURRENT_PINCH_VALUE','HD_LAST_PINCH_VALUE','HD_NOMINAL_MAX_STIFFNESS','HD_NOMINAL_MAX_DAMPING','HD_NOMINAL_MAX_FORCE','HD_NOMINAL_MAX_CONTINUOUS_FORCE','HD_SOFTWARE_VELOCITY_LIMIT','HD_FORCE_RAMPING_RATE']],
 ['hdGetDoublev',6,['HD_MOTOR_TEMPERATURE']],
 ['hdGetString',0,['HD_VERSION','HD_DEVICE_MODEL_TYPE','HD_DEVICE_DRIVER_VERSION','HD_DEVICE_VENDOR','HD_DEVICE_SERIAL_NUMBER']],
];
export const vectors=groups.flatMap(([accessor,count,names])=>names.map(parameter=>({parameter,accessor,values:accessor==='hdGetString'?new Uint8Array([0xff,0x33,0x2e,0x35]):Array.from({length:count},(_,i)=>accessor==='hdGetLongv'?BigInt(i)-3n:accessor==='hdGetBooleanv'?255:accessor==='hdGetIntegerv'?8:i===0?-0:i/2)})));
export function receipt(vector,extra={}){return {profile:'windows-3.5.0-x64',deviceHandle:7,accessor:vector.accessor,values:vector.values,errors:[],errorsComplete:true,...extra};}

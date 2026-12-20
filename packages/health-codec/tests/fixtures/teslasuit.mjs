export function teslasuitRecords(){
 const vector={x:-0,y:NaN,z:Infinity},quat={w:1,x:-0,y:0,z:0};
 return{
  TsVersion:{major:2,minor:5,patch:1,build:4294967295},
  TsDevice:{uuid:Uint8Array.from({length:16},(_,i)=>i)},
  TsVec2f:{x:-0,y:Infinity},TsVec3f:vector,TsQuat:quat,
  TsMocapBone:{position:vector,rotation:quat},
  TsMocapSensor:{quat9x:quat,quat6x:quat,accel:vector,gyro:vector,magn:vector,linear_accel:vector,timestamp:18446744073709551615n},
  TsForceFeedbackConfig:{bone:999,angle:-Infinity,hardness_percent:255,lock_direction:-77},
  TsHapticParam:{type:4294967295,value:18446744073709551615n},
  TsHapticParamMultiplier:{type:2,value:NaN},
  TsEmgOptions:{lower_bandwidth:0,upper_bandwidth:4294967295,sampling_frequency:0,sample_size:255},
  TsBiaConfig:{channels:new Uint32Array([0,4294967295]),number_of_channels:2,start_frequency:0,frequency_step:1,number_of_steps:4294967295},
  TsComplex:{real_value:-2147483648,im_value:2147483647},
  TsHrv:{mean_rr:NaN,sdnn:-0,sdsd:Infinity,rmssd:-Infinity,sd1:1,sd2:2,lf_hf:3},
 };
}

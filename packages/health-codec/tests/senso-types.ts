import {decodeSensoMessage,encodeSensoCommand,SensoDecoder,sensoDk3Effects} from 'health-codec/local/senso';
import type {SensoPositionData,SensoDk3Imu,SensoCommand} from 'health-codec/local/senso';
const frame=decodeSensoMessage('{}',{protocol:'dk3'});
if(frame.kind==='position'){const pose:SensoPositionData=frame.packet.data;const clock:string|undefined=pose.ts;const q:readonly[number,number,number,number]=pose.palm.quat;void[clock,q];}
if(frame.kind==='raw_data'){const raw:SensoDk3Imu|undefined=frame.packet.data.imu_0;void raw;}
if(frame.kind==='state'){const calibration:number|undefined=frame.packet.calibrated;void calibration;}
const driver=decodeSensoMessage('{}',{protocol:'driver'});
// @ts-expect-error DK3 raw_data is not advertised by the earlier driver contract.
if(driver.kind==='raw_data')void driver.packet;
const command:SensoCommand<'driver'>={type:'vibration',dst:'aa:bb:cc:dd:ee:ff',data:{type:'thumb',dur:100,str:1}};
encodeSensoCommand(command,{protocol:'driver',transport:'tcp'});
encodeSensoCommand({type:'vibration',data:{type:'wrist',code:'20 21'}},{protocol:'dk3',transport:'udp'});
// @ts-expect-error Source-specific motor and strength/duration fields stay distinct.
encodeSensoCommand<'driver'>({type:'vibration',dst:'aa:bb:cc:dd:ee:ff',data:{type:'wrist',dur:10,str:1}},{protocol:'driver',transport:'tcp'});
// @ts-expect-error Explicit source protocol is required;no auto detection.
new SensoDecoder({});
void new SensoDecoder({protocol:'dk3'});
void sensoDk3Effects.VibroClickWeak;

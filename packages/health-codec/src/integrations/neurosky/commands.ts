import {ThinkGearError} from './models.js';
export type ThinkGearHardware={readonly family:'tgam';readonly firmware:'1.7'}|{readonly family:'tgem';readonly firmware:'1.6'|'1.7'};
export type ThinkGearSerialCommand=
 |{readonly firmware:'1.7';readonly page:'mode';readonly mode:'normal9600'|'normal1200'|'raw57600'|'fft57600'}
 |{readonly firmware:'1.7';readonly page:'raw';readonly enabled:boolean;readonly resolution:8|10;readonly marker:boolean}
 |{readonly firmware:'1.7';readonly page:'measurements';readonly poorSignal:boolean;readonly integerPowers:boolean;readonly floatPowers:boolean;readonly battery:boolean}
 |{readonly firmware:'1.7';readonly page:'esense';readonly attention:boolean;readonly meditation:boolean}
 |{readonly firmware:'1.7';readonly page:'baud';readonly baudRate:1200|9600|57600|'unchanged'}
 |{readonly firmware:'1.6';readonly page:'mode';readonly attention:boolean;readonly meditation:boolean;readonly raw:boolean;readonly baudRate:9600|57600}
 |{readonly firmware:'1.6';readonly page:'measurements';readonly powers:boolean;readonly resolution:8|10}
 |{readonly firmware:'1.6';readonly page:'test';readonly enabled:boolean};
/** Pure documented command encoding. Does not write,guess firmware or change host baud.
 * Source:https://developer.neurosky.com/docs/doku.php?id=thinkgear_communications_protocol */
export function encodeThinkGearCommand(hardware:ThinkGearHardware,command:ThinkGearSerialCommand):{readonly byte:number;readonly baudRate?:number}{
  if(!hardware||!command||!['tgam','tgem'].includes(hardware.family)||!['1.6','1.7'].includes(hardware.firmware)||hardware.family==='tgam'&&hardware.firmware!=='1.7'||command.firmware!==hardware.firmware||hardware.family==='tgam'&&command.page!=='mode')throw new ThinkGearError('input');
  const bit=(v:boolean)=>{if(typeof v!=='boolean')throw new ThinkGearError('input');return Number(v);},resolution=(v:number)=>{if(v!==8&&v!==10)throw new ThinkGearError('input');return v===10?2:0;};
  if(command.firmware==='1.6'){
    if(command.page==='mode'){if(![9600,57600].includes(command.baudRate))throw new ThinkGearError('input');return{byte:bit(command.attention)|bit(command.meditation)<<1|bit(command.raw)<<2|(command.baudRate===57600?8:0),baudRate:command.baudRate};}
    if(command.page==='measurements')return{byte:0x10|bit(command.powers)|resolution(command.resolution)};
    if(command.page==='test')return{byte:0xf0|bit(command.enabled)};
  }else{
    if(command.page==='mode'){const modes=['normal9600','normal1200','raw57600','fft57600'] as const,index=modes.indexOf(command.mode);if(index<0)throw new ThinkGearError('input');return{byte:index,baudRate:[9600,1200,57600,57600][index]};}
    if(command.page==='raw')return{byte:0x10|bit(command.enabled)|resolution(command.resolution)|bit(command.marker)<<2};
    if(command.page==='measurements')return{byte:0x20|bit(command.poorSignal)|bit(command.integerPowers)<<1|bit(command.floatPowers)<<2|bit(command.battery)<<3};
    if(command.page==='esense')return{byte:0x30|bit(command.attention)|bit(command.meditation)<<1};
    if(command.page==='baud'){const rates=['unchanged',1200,9600,57600] as const,index=rates.indexOf(command.baudRate);if(index<0)throw new ThinkGearError('input');return{byte:0x60|index,...(index?{baudRate:rates[index] as number}:{})};}
  }throw new ThinkGearError('input');
}

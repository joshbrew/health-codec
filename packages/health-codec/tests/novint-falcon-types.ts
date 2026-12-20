import {decodeNovintFalconFrame,encodeNovintFalconCommand,NovintFalconFrameDecoder,decodeNovintFalconUsbPacket,novintFalconContract,type NovintFalconTriple,type NovintFalconProfile} from 'health-codec/local/novint-falcon';
const r=decodeNovintFalconFrame(new Uint8Array(16));const count:number=r.encoders[2];const raw:Uint8Array=r.raw;const profile:NovintFalconProfile=r.profile;
// @ts-expect-error Three encoder counts only.
r.encoders[3];
// @ts-expect-error Raw counts do not include computed meters or force.
r.position;
// @ts-expect-error Readonly wire observations.
r.buttons.plus=true;
const values:NovintFalconTriple=[-1,0,1];encodeNovintFalconCommand({motorCommands:values,ledMask:14,homingMode:false});
// @ts-expect-error Numeric even LED bit mask;no guessed color string.
encodeNovintFalconCommand({motorCommands:values,ledMask:'red'});
// @ts-expect-error No reserved byte14 writer.
encodeNovintFalconCommand({motorCommands:values,byte14:1});
// @ts-expect-error Exactly three motor command slots.
encodeNovintFalconCommand({motorCommands:[1,2]});
const parser=new NovintFalconFrameDecoder(),frames=parser.push(raw),end=parser.finish();const tail:Uint8Array=end.tail;
const usb=decodeNovintFalconUsbPacket(new Uint8Array(2));const status:readonly [number,number]=usb.modemStatus;
const packetBytes:16=novintFalconContract.wire.packetBytes;const activeProbe:'bool'=novintFalconContract.effects['FalconFirmware.isFirmwareLoaded'].returns;
void [count,raw,profile,frames,tail,status,packetBytes,activeProbe];

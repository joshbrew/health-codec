import{openHidPort,openUsbPort,type HidDeviceLike,type UsbDeviceLike,type BytePacket}from'health-codec/local/ports';
import{createAntFrameDecoder,encodeAntFrame}from'health-codec/local/ant';
declare const hid:HidDeviceLike,usb:UsbDeviceLike;
const h=openHidPort(hid);void h.read().then((packet:BytePacket)=>packet.reportId);void h.write(Uint8Array.of(0),{reportId:0});void h.readFeature(1);
// @ts-expect-error HID output always specifies its native report ID
void h.write(Uint8Array.of(0));
const u=openUsbPort(usb,{interfaceNumber:0,inputEndpoint:1,readLength:64});void u.write(Uint8Array.of(1));
// @ts-expect-error USB output does not take a HID report ID
void u.write(Uint8Array.of(1),{reportId:1});
// @ts-expect-error no guessed USB endpoints
void openUsbPort(usb,{interfaceNumber:0});
createAntFrameDecoder().feed(encodeAntFrame(0x4a,Uint8Array.of(0)),frame=>{const native:Uint8Array=frame.payload;void native;});

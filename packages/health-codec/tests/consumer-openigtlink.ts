import {decodeOpenIgtLink,createOpenIgtLinkDecoder,openIgtPixelValues,openIgtCrc64,type OpenIgtMessage,type OpenIgtImage} from 'health-codec/clinical/openigtlink';
declare const raw:Uint8Array;
const message:OpenIgtMessage=decodeOpenIgtLink(raw),crc:bigint=openIgtCrc64(raw);void crc;
if(message.kind==='image'){
 const image:OpenIgtImage=message;const size:readonly[number,number,number]=image.size;
 const coordinates:'RAS'|'LPS'=image.coordinateSystem;const bytes:Uint8Array=image.pixelBytes;
 const values= openIgtPixelValues(image);void [size,coordinates,bytes,values];
}
const batch=createOpenIgtLinkDecoder().push(raw);if(batch.status==='error'){const pending:0=batch.pendingBytes;void pending;}
const nativeEncoding:number|undefined=message.extended?.metadata[0]?.encoding;void nativeEncoding;
// @ts-expect-error IMAGE-specific fields require actual message discrimination.
message.pixelBytes;
// @ts-expect-error Unknown/transform messages cannot be interpreted as pixel data.
openIgtPixelValues(message);
// @ts-expect-error Decoder does not invent a scanner control API.
createOpenIgtLinkDecoder().startScanner();

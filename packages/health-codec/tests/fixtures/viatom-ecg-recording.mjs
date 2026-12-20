// Synthetic independent encoder:always absolute16LE samples. No SDK or patient data.
export const fileSamples = Int16Array.of(0, -32768, 32767, -1, 126, -126, 256, -256);
export const fileOptions = family => ({family,profile:"er1-er2-10-20-v1",
  expectedVersion:7,expectedMagic:0xf1234567,checksum:"preserve"});
export function ecgRecording({values=fileSamples,compressed,version=7,magic=0xf1234567,duration=0xf2345678}={}) {
  compressed ??= Uint8Array.from(Array.from(values,v=>[128,v&255,(v>>8)&255]).flat());
  const b=new Uint8Array(30+compressed.length),d=new DataView(b.buffer);
  b[0]=version;for(let i=1;i<10;i++)b[i]=i+70;
  b.set(compressed,10);const t=b.length-20;
  d.setUint32(t,duration,true);d.setUint16(t+4,0xabcd,true);
  b.set([11,22,33,44,55,66,77,88,99,111],t+6);d.setUint32(b.length-4,magic,true);
  return b;
}

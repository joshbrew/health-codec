// Independently constructed wire fixtures; bit-at-a-time CRC oracle differs from production lookup algorithm.
export const u16 = (n, le=true) => le ? [n & 255, n >>> 8] : [n >>> 8, n & 255];
export const u32 = (n, le=true) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0,n,le); return [...b]; };
export function crc(bytes) { let c=0; for(const byte of bytes) { c ^= byte; for(let i=0;i<8;i++) c=(c&1)?(c>>>1)^0xa001:c>>>1; } return c; }
export function definition(global, fields, { local=0, le=true, dev=[] }={}) {
  return [64 | (dev.length?32:0) | local,0,le?0:1,...u16(global,le),fields.length,...fields.flat(),...(dev.length?[dev.length,...dev.flat()]:[])];
}
export function file(records, {headerSize=14, headerCrc=true, protocol=0x20}={}) {
  const data=records.flat(), header=[headerSize,protocol,...u16(21800),...u32(data.length),46,70,73,84];
  if(headerSize>=14) { header.push(...new Array(headerSize-14).fill(0)); header.push(...u16(headerCrc?crc(header):0)); }
  const body=[...header,...data]; return Uint8Array.from([...body,...u16(crc(body))]);
}
export const basicFile = () => file([definition(20,[[253,4,0x86],[3,1,2],[4,1,2],[5,4,0x86],[6,2,0x84]]),[0,...u32(100),140,88,...u32(510),...u16(2800)]]);

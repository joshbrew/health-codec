import { deflateSync } from 'node:zlib';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const size=240;
const bytes=Buffer.alloc((size*4+1)*size);
for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
  const offset=y*(size*4+1)+1+x*4;
  const points=[[17,49],[31,49],[40,27],[50,69],[60,44],[79,44]].map(point=>point.map(n=>n*2.5));
  let distance=100;
  for(let i=1;i<points.length;i++) {
    const [a,b]=points[i-1], [c,d]=points[i];
    const u=Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)));
    distance=Math.min(distance,Math.hypot(x-a-u*(c-a),y-b-u*(d-b)));
  }
  const color=distance<7.5?[124,225,187,255]:[16,21,36,255];
  bytes.set(color,offset);
}
function chunk(name,data) {
  const label=Buffer.from(name); const body=Buffer.concat([label,data]);
  let crc=0xffffffff;
  for(const value of body) { crc^=value;for(let i=0;i<8;i++)crc=crc&1?0xedb88320^(crc>>>1):crc>>>1; }
  const result=Buffer.alloc(12+data.length);result.writeUInt32BE(data.length);label.copy(result,4);data.copy(result,8);result.writeUInt32BE((crc^0xffffffff)>>>0,8+data.length);return result;
}
const header=Buffer.alloc(13);header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=6;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(bytes)),chunk('IEND',Buffer.alloc(0))]);
const target=resolve(dirname(fileURLToPath(import.meta.url)),'../app/assets/round.r');
await mkdir(target,{recursive:true});await writeFile(resolve(target,'icon.png'),png);

// Independently constructed synthetic fixed rows;not vendor or patient data.
export const logProfiles = ["er1-hr-3byte-v1", "er2-analysis-32byte-v1"];
export const logOptions = profile => ({profile, family:profile===logProfiles[0]?"er1":"er2",
  expectedVersion:7,checksum:"preserve",...(profile===logProfiles[0]?{expectedMagic:0xf1234567}:{})});
export function ecgLog(profile,{hrRows=[[0,255,127],[255,0,128],[65,7,255]],results=[0xffffffff,0x80000401,0],extra=0}={}){
  const hr=profile===logProfiles[0],count=hr?hrRows.length:results.length,
    b=new Uint8Array((hr?30:80)+count*(hr?3:32)+extra),d=new DataView(b.buffer);
  b[0]=7;for(let i=1;i<(hr?10:80);i++)b[i]=(i+70)&255;
  if(hr){for(let i=0;i<count;i++)b.set(hrRows[i],10+3*i);
    const t=b.length-20;d.setUint32(t,0xf2345678,true);
    for(let i=4;i<16;i++)b[t+i]=i+99;d.setUint32(b.length-4,0xf1234567,true);
  }else{d.setUint32(10,0xf2345678,true);
    for(let i=0;i<count;i++){const p=80+32*i;d.setUint32(p,results[i],true);
      d.setUint16(p+4,[0,65535,123][i%3],true);d.setUint16(p+6,65534,true);
      d.setUint16(p+8,65533,true);d.setUint16(p+10,65532,true);d.setInt16(p+12,[-32768,32767,-1][i%3],true);
      for(let j=14;j<32;j++)b[p+j]=(j+i)&255;
    }
  }
  return b;
}

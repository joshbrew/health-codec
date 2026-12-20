"""Independent IEEE754/interleaving vectors;synthetic values only,standard library only."""
import json,math,struct
from pathlib import Path
vectors=[]
for port,columns in [('primary',16),('aux',144),('legacyPrimary',16),('legacyAux',48)]:
    values=[float(row*1000+column)/8 for row in range(2) for column in range(columns)]
    values[:6]=[-0.0,-1.25,float('nan'),float('inf'),float('-inf'),1e-20]
    for endian,marker in [('little','<'),('big','>')]:
        raw=b''.join(struct.pack(marker+'f',v) for v in values)
        rounded=[struct.unpack(marker+'f',raw[i:i+4])[0] for i in range(0,len(raw),4)]
        vectors.append(dict(port=port,columns=columns,endian=endian,hex=raw.hex(),values=[('nan' if math.isnan(v) else 'inf' if v==math.inf else '-inf' if v==-math.inf else '-0' if v==0 and math.copysign(1,v)<0 else v) for v in rounded]))
Path(__file__).with_name('trigno-vectors.json').write_text(json.dumps(vectors,indent=2)+'\n',encoding='utf-8')
print('Generated eight independent endian/multiplex vectors')

"""Independent transaction fixtures from TI ADS1299 Rev C sections9.4.4/9.5.1; no JS decoder import."""
from pathlib import Path
from fractions import Fraction
import json
out=[]
boundary=[-8388608,8388607,-1,0,1,-2,0x123456,-0x123456]
for channels in (4,6,8):
    for variant in range(8):
        counts=[boundary[(variant+i)%8] for i in range(channels)]
        positive=(variant*37)&255;negative=(255-variant*23)&255;gpio=(variant*3)&15
        word=0xC00000|(positive<<12)|(negative<<4)|gpio
        payload=word.to_bytes(3,'big')+b''.join(n.to_bytes(3,'big',signed=True) for n in counts)
        gain=[1,2,4,6,8,12,24,1][:channels]
        reference='4.096' if variant%2 else '4.5'
        nominal=[float(Fraction(n)*Fraction(reference)/g/(2**23)) for n,g in zip(counts,gain)]
        out.append(dict(id=f'{channels}ch-{variant}',channels=channels,bytes=list(payload),counts=counts,status=dict(word=word,leadOffPositive=positive,leadOffNegative=negative,gpio=gpio),scale=dict(referenceVolts=float(reference),gain=gain),nominalVolts=nominal))
Path(__file__).with_name('ads1299-vectors.json').write_text(json.dumps({'source':'TI ADS1299 SBAS499C; Python int.to_bytes(signed=True) and exact Fraction voltage arithmetic','vectors':out},indent=2)+'\n',encoding='utf-8',newline='\n')

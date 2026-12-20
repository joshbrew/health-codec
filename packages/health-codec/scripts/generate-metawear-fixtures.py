"""Original struct vectors from the pinned MetaWear wire specification. No vendor SDK."""
import json, struct
from pathlib import Path
rows=[]
def add(name,module,register,payload,**expected):
    rows.append(dict(name=name,bytes=list(bytes([module,register])+payload),**expected))
for implementation,register in [(1,28),(4,5)]:
    add(f'acc-{implementation}',3,4,struct.pack('<hhh',-32768,16384,32767),context=dict(accelerometer=dict(implementation=implementation,rangeG=4)),kind='vector',values=[-4,2,32767/8192])
    add(f'acc-packed-{implementation}',3,register,struct.pack('<9h',1,2,3,-4,-5,-6,7,8,9),context=dict(accelerometer=dict(implementation=implementation,rangeG=2)),kind='vector',values=[n/16384 for n in [1,2,3,-4,-5,-6,7,8,9]])
for implementation,register,packed in [(0,5,7),(1,4,5)]:
    add(f'gyro-{implementation}',19,register,struct.pack('<hhh',164,-328,0),context=dict(gyroscope=dict(implementation=implementation,rangeDps=2000)),kind='vector',values=[10,-20,0])
    add(f'gyro-packed-{implementation}',19,packed,struct.pack('<9h',*[164]*9),context=dict(gyroscope=dict(implementation=implementation,rangeDps=2000)),kind='vector',values=[10]*9)
add('mag',21,5,struct.pack('<hhh',-16,32,32767),context=dict(magnetometer=dict(implementation=0,revision=2)),kind='vector',values=[-1,2,32767/16])
add('mag-packed',21,9,struct.pack('<9h',*range(9)),context=dict(magnetometer=dict(implementation=0,revision=2)),kind='vector',values=[n/16 for n in range(9)])
for register in range(4,11):
    count=4 if register in [7,8] else 3
    values=[1.25,-2.5,3.75,4.0][:count]
    add(f'fusion-{register}',25,register,struct.pack('<'+'f'*count,*values)+(bytes([3]) if register<=6 else b''),kind='fusion',values=values)
add('temperature',4,129,bytes([2])+struct.pack('<h',-80),kind='scalar',value=-10)
add('pressure',18,1,struct.pack('<I',25939200),kind='scalar',value=101325)
add('altitude',18,2,struct.pack('<i',-512),kind='scalar',value=-2)
add('light',20,3,struct.pack('<I',123456),kind='scalar',value=123.456)
add('battery',17,140,struct.pack('<BH',87,4100),kind='battery')
add('absent',18,128,b'',kind='module')
add('module',4,128,bytes([1,0,0,1,3]),kind='module')
add('log-clock',11,132,struct.pack('<IB',0xffffffff,7),kind='log-clock')
add('logs',11,7,struct.pack('<BII',0xff,0xffffffff,0x80000000)+struct.pack('<BII',0x20,1,2),kind='logs')
add('switch',1,1,bytes([1]),kind='switch')
add('calibration',25,139,bytes([3,2,1]),kind='calibration')
add('unknown',99,2,bytes([1,2,3]),kind='register')
# Exact negative-zero and NaN payload words;decoded non-finite flags plus raw bits must survive.
add('float-bits',25,9,struct.pack('<III',0x80000000,0x7fc01234,0x7f800000),kind='fusion',bits=[0x80000000,0x7fc01234,0x7f800000])
target=Path(__file__).resolve().parents[1]/'tests/fixtures/metawear-reference.json'
target.write_text(json.dumps(rows,indent=2)+'\n',encoding='utf8')
print(len(rows),'independent MetaWear vectors')

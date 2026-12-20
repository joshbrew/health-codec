"""Independent synthetic session evidence: native struct headers, bitwise CRCs, explicit clocks.
No patient data, production JS, SDK or copied importer implementation.
"""
from pathlib import Path
import runpy, struct, json
ROOT=Path(__file__).parent
chunk=runpy.run_path(str(ROOT/'philips-prs1-reference.py'))['chunk']
vectors={}
equipment=bytes([0x71,3,60,180,70,15,50,0x93,0x85,0xcb,1,0x56,0xaa,0xee,0x77])
def timed(delta,width):return struct.pack('<H',delta)+bytes(width-2)
def summary(name,stamp=1000,sid=7,records=None,**kw):
    if records is None:records=[(0,equipment),(2,timed(10,2)),(3,timed(20,33)),(1,timed(5,5))]
    vectors[name]=chunk(version=2,kind=0,family=0,fv=2,ext=1,sid=sid,stamp=stamp,payload=b''.join(bytes([c])+b for c,b in records),**kw)
summary('anchor')
summary('later',stamp=2000)
summary('other-id',stamp=2000,sid=8)
summary('overlap-other-id',stamp=1005,sid=8)
summary('overflow',stamp=0xfffffff0)
summary('zero',records=[(0,equipment),(1,timed(0,5))])
summary('no-off',records=[(0,equipment),(2,timed(10,2))])
summary('no-mask-off',records=[(0,equipment),(2,timed(10,2)),(1,timed(5,5))])
summary('off-first',records=[(1,timed(5,5)),(0,equipment)])
summary('double-on',records=[(0,equipment),(0,equipment),(1,timed(5,5))])
summary('clock-barrier',records=[(0,equipment),(5,struct.pack('<I',500)),(1,timed(5,5))])
vectors['after-off']=chunk(version=2,kind=0,family=0,fv=4,ext=1,sid=7,stamp=1000,payload=b'\x00'+bytes(24)+b'\x01'+timed(5,7)+b'\x07'+timed(1,4))
vectors['unsupported-anchor']=chunk(version=2,kind=0,family=9,fv=9,ext=1,sid=7,stamp=1000,payload=b'opaque')
def event(name,stamp=1010,sid=7,family=0,fv=2,version=2):
    vectors[name]=chunk(version=version,kind=0,family=family,fv=fv,ext=2,sid=sid,stamp=stamp,payload=b'\x02\x00\x00\x64')
for name,kw in {'event':{},'later-event':{'stamp':2010},'at-end':{'stamp':1035},'before':{'stamp':999},'wrong-id':{'sid':8},'wrong-family':{'family':5},'wrong-version':{'version':3},'unknown-role':{'fv':3}}.items():event(name,**kw)
for name,stamp in [('wave',1010),('wave2',1015),('overrun',1033)]:
    vectors[name]=chunk(version=2,kind=1,family=0,fv=2,ext=5,sid=7,stamp=stamp,signals=((0,2,0),),count=2,seconds=2,payload=bytes([1,2,3,4]))
vectors['wrong-wave-layout']=chunk(version=2,kind=0,family=0,fv=2,ext=5,sid=7,stamp=1010,payload=b'opaque')
(ROOT/'philips-sessions-reference.json').write_text(json.dumps({'generator':'Independent Python native struct + bitwise CRC; explicit native-clock truth','bounds':[1000,1035],'mask':[1010,1030],'vectors':vectors},indent=2)+'\n',encoding='utf-8')
print(str(len(vectors))+' synthetic session vectors generated')

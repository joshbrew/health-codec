"""Independent development-only stdlib layout check. No vendor/BTK code executed."""
import ctypes as c
import hashlib
import json
from pathlib import Path
import struct
import sys

class General(c.LittleEndianStructure):
    _pack_ = 1
    _fields_ = [('channels',c.c_int32),('rows',c.c_int32),('word8',c.c_int32),('resolution',c.c_int32),('rate',c.c_double),('words24',c.c_int32*7),('word52',c.c_uint16),('textLength',c.c_uint16)]

def reference(path):
    b=Path(path).read_bytes()
    assert hashlib.sha256(b).hexdigest()=='94e2299f3e8a64620ec20f00d70a58fbf6d18b8f00128b06fb81548c43962250'
    assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()=='5abffc4b8bbdcff93b083a94649a7e5b207af3bb'
    assert c.sizeof(General)==56
    g=General.from_buffer_copy(b[66:122])
    device=122+g.textLength
    def counted(at):
        n=b[at];return b[at+1:at+1+n].decode('latin1'),at+1+n
    at=device+64;strings=[]
    for _ in range(3):
        value,at=counted(at);strings.append(value)
    geom=at
    amps=[];at=geom+92
    for _ in range(3):
        value,at=counted(at);amps.append(value)
    tail=at;data=tail+368
    assert len(b)==data+g.rows*g.channels*4
    h=dict(profile='observed-dll1-planar-f32-le',marker=2,tableDimensions=[1,3],prefixWords=list(struct.unpack_from('<4i',b)),tableValues=list(struct.unpack_from('<3i',b,28)),channels=g.channels,sampleCount=g.rows,sampleRate=g.rate,resolutionWord=g.resolution,generalWords24=list(g.words24),generalWord52=g.word52,generalText=b[122:device].decode('latin1'),deviceOffset=device,dataOffset=data,layout='channel-major',raw=b[:data].hex())
    h['generalWord8']=g.word8
    h['device']=dict(fixedWords=list(struct.unpack_from('<16i',b,device)),strings=strings,contactStart=struct.unpack_from('<i',b,geom)[0],contactEnd=struct.unpack_from('<i',b,geom+4)[0],valueAfterContact=struct.unpack_from('<d',b,geom+8)[0],wordAfterContact=struct.unpack_from('<i',b,geom+16)[0],geometryValues=list(struct.unpack_from('<4d',b,geom+20)),zValues=list(struct.unpack_from('<2d',b,geom+76)),amplifierStrings=amps,outputValue=struct.unpack_from('<d',b,tail)[0],scaleValues=list(struct.unpack_from('<16d',b,tail+8)),rangeValues=list(struct.unpack_from('<16d',b,tail+136)),raw=b[device:data].hex())
    return dict(header=h,values=list(struct.unpack_from('<'+str(g.rows*g.channels)+'f',b,data)))

Path(sys.argv[2]).write_text(json.dumps(reference(sys.argv[1]),ensure_ascii=True),encoding='utf8')

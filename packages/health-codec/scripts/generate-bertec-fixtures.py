"""Original independent struct-packed2.57 reference vectors;no SDK/header import or binary execution."""
import base64,json,struct
from pathlib import Path
def info(serial,channels,hardware=True):
    raw=bytearray(616)
    struct.pack_into('<HBBiHH',raw,0,0xf123,2,7,0,1000,0x6817)
    raw[12:12+len(serial)]=serial.encode()
    raw[44:53]=b'Synthetic'
    struct.pack_into('<iBB',raw,76,channels,int(hardware),int(hardware))
    struct.pack_into('<5f',raw,84,400,600,-0.01,0.02,-0.003)
    for channel in range(channels):
        name=['FX','FY','FZ','MX','MY','MZ'][channel] if channel<6 else 'P'+str(channel)
        raw[104+channel*16:104+channel*16+len(name)]=name.encode()
    return bytes(raw)
infos=[info('FIX-A',6),info('FIX-B',32,False)]
frames=[]
for row in range(3):
    raw=bytearray(8+168*2);struct.pack_into('<i',raw,0,2)
    for device,count in enumerate([6,32]):
        at=8+168*device;struct.pack_into('<i',raw,at,count)
        for channel in range(count):struct.pack_into('<f',raw,at+4+channel*4,(device+1)*100+row*10+channel)
        struct.pack_into('<QQQBB',raw,at+136,(2**64-1-row) if device==0 else row+1,2**64-1,([2**64-2,2**64-1,0][row]),0x81+row,0xff-row)
    if row==0:
        struct.pack_into('<III',raw,12,0x80000000,0x7fc01234,0x7f800000)
    frames.append(bytes(raw))
encoded=lambda raw:base64.b64encode(raw).decode()
value={'profile':'bertec-2.57-le-pack8','layout':{'deviceInfo':616,'frameHeader':8,'deviceData':168,'additionalOffset':136,'control':24},'infos':[encoded(i) for i in infos],'frames':[encoded(f) for f in frames],'batch':encoded(b''.join(frames)),'expected':{'serials':['FIX-A','FIX-B'],'channels':[6,32],'rows':3,'firstClock':'18446744073709551615','firstFrameCounter':'18446744073709551614'}}
target=Path(__file__).resolve().parents[1]/'tests/fixtures/bertec-reference.json';target.write_text(json.dumps(value,indent=2)+'\n',encoding='utf8')
print('2 DeviceInfo + 3 independent multi-device frame vectors')

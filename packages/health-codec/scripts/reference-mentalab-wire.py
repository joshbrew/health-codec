"""Pinned public packet math on synthetic bytes;no vendor module import/device/runtime."""
import abc
import ast
import contextlib
import hashlib
import io
import json
import logging
import pathlib
import struct
import sys
from enum import IntEnum
from types import SimpleNamespace
import numpy as np

root = pathlib.Path(sys.argv[1])
tree = ast.parse((root / 'src/explorepy/packet.py').read_text(encoding='utf-8'))
class FletcherError(Exception): pass
scope = {'abc': abc, 'np': np, 'nb': SimpleNamespace(njit=lambda **kw: lambda f: f), 'IntEnum': IntEnum, 'logger': logging.getLogger('mentalab-reference'), 'FletcherError': FletcherError, 'EXG_UNIT': 1e-6, 'GAIN': 1e-6*8388607*6.0}
nodes = [n for n in tree.body if isinstance(n, ast.ClassDef)]
nodes += [n for n in tree.body if isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id == 'PACKET_CLASS_DICT' for t in n.targets)]
exec(compile(ast.Module(body=nodes, type_ignores=[]), '<pinned public packet classes>', 'exec'), scope)
registry = scope['PACKET_CLASS_DICT']
assert len(registry) == 29
layouts = {62: (8,16,'little'),144:(4,33,'little'),146:(8,16,'little'),148:(32,4,'little'),150:(8,16,'little'),151:(8,1,'big'),152:(32,1,'big'),153:(16,1,'big'),208:(4,33,'little'),210:(8,16,'little')}
sentinel = b'\xaf\xbe\xad\xde'
def body(pid, case):
    if pid in layouts:
        channels,samples,order = layouts[pid]
        values = []
        for row in range(samples):
            if order != 'big': values.append(([0,1,6,255][row%4]<<16)|0xaaff)
            values.extend([-8388608,-1,0,1,8388607][(case+ch+row)%5] for ch in range(channels))
        return b''.join(int(v&0xffffff).to_bytes(3,order) for v in values)
    if pid in (13,14): return struct.pack('<9h',-32768,32767,-1,0,1,-32000,1500,-1500,0)+(struct.pack('<4f',-1,0,0.5,1) if pid==14 else b'')
    if pid==19: return struct.pack('<BHH',255,65535,[0,2200,2457,65535][case%4])
    if pid==27: return struct.pack('<Q',2**64-1)
    if pid==111: return b''
    if 96<=pid<=100:
        info=struct.pack('<HBB',1234,6,0xa5)
        return info if pid==96 else b'Explore_Test123'+bytes([0xaa])+info+bytes([3])+(bytes([0x21]) if pid>=98 else b'')
    if pid==192: return bytes([0xa7,0x55])
    if pid==193: return bytes([0xa7,1,2,3,4,255,0x66])
    if pid in (195,196,197): return struct.pack('<HHHH',2,3,65535,65535)
    if pid==194: return struct.pack('<H',65535)
    if pid in (177,178): return bytes([0xaa,0xbb,0xcc,0xdd])+struct.pack('<HH',65535,0xabcd)
    if pid==199: return 'Explore\x00version β'.encode()
    raise AssertionError(pid)
def expected(p,pid):
    if pid in layouts:
        result={'roundedMicrovolts':p.data.tolist()}
        if hasattr(p,'status'): result['status']={k:v.tolist() for k,v in p.status.items()}
        return result
    if pid in (13,14): return {'acc':p.acc.tolist(),'gyro':p.gyro.tolist(),'mag':p.mag.tolist(),'quaternion':p.quat.tolist() if pid==14 else None}
    if pid==19: return {'temperature':int(p.temperature),'lightLux':float(p.light[0]),'batteryVolts':float(p.battery[0]),'estimatedBatteryPercent':p.battery_percentage}
    if pid==27: return {'hostTimestampWord':str(int(p.host_timestamp[0]))}
    if 96<=pid<=100: return p.get_info()
    if pid==192: return {'opcode':int(p.opcode)}
    if pid==193: return {'opcode':int(p.opcode),'status':int(p.status)}
    if pid in (195,196,197): return p.get_info()
    if pid in (194,177,178): return {'code':int(p.code),'label':p.get_data()[1][0],**({'addressWord':int(p.mac_address,16)} if pid!=194 else {})}
    if pid==199: return {'text':p.info}
    return None
cases=[]
for width in (4,8):
    for pid,cls in registry.items():
        for i in range(4 if pid in layouts or pid==19 else 1):
            data=body(pid,i);ticks=2**(width*8)-1;trailer=b'\xff'*4 if pid==27 else sentinel
            frame=bytes([int(pid),255])+struct.pack('<H',width+len(data)+4)+ticks.to_bytes(width,'little')+data+trailer
            with contextlib.redirect_stdout(io.StringIO()), np.errstate(divide='ignore',invalid='ignore',over='ignore'): p=cls(0,data+trailer)
            cases.append({'id':int(pid),'class':cls.__name__,'timestampBytes':width,'ticks':str(ticks),'hex':frame.hex(),'expected':expected(p,pid)})
facts={'commit':'e0263d7af468c85e9661d337a82b03a2a1646835','packetIds':{str(int(k)):v.__name__ for k,v in registry.items()},'caseCount':len(cases),'reference':'Whitelisted public AST packet classes with NumPy,no Numba JIT/vendor module import;synthetic bytes only','sourceFiles':[{'path':str(p.relative_to(root)).replace('\\','/'),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size} for p in [root/'src/explorepy'/n for n in ['packet.py','parser.py','tools.py','BLEClient.py','serial_client.py','command.py']]],'vendorPackageImported':False,'physicalHardware':False}
pathlib.Path(sys.argv[2]).write_text(json.dumps({'facts':facts,'cases':cases},indent=2)+'\n',encoding='utf-8')
print(json.dumps({'referenceCases':len(cases),'nativePacketIds':len(registry),'vendorImported':False,'physicalHardware':False}))

"""Execute only pinned public command constructors/serialization on synthetic clocks;no vendor imports or device I/O."""
import abc,ast,hashlib,json,logging,pathlib,sys
from enum import Enum
from datetime import datetime
root=pathlib.Path(sys.argv[1]);file=root/'src/explorepy/command.py';source=file.read_text(encoding='utf-8');tree=ast.parse(source)
names={'CommandID','OpcodeID','Command','Command2B','Command4B','Command64B','SetSPS','ZMeasurementEnable','ZMeasurementDisable','MemoryFormat','SoftReset','SetChTest','SetBinaryTime'}
nodes=[n for n in tree.body if isinstance(n,ast.ClassDef) and n.name in names or isinstance(n,ast.FunctionDef) and n.name=='int2bytearray']
class RemoveLocalDateImport(ast.NodeTransformer):
    def visit_ImportFrom(self,node):return None if node.module=='datetime' else node
scope={'abc':abc,'Enum':Enum,'datetime':type('FixedDate',(),{'now':staticmethod(lambda:datetime(2026,10,31,12,34,56))}),'logger':logging.getLogger('reference')}
module=RemoveLocalDateImport().visit(ast.Module(body=nodes,type_ignores=[]));ast.fix_missing_locations(module);exec(compile(module,'<pinned public command definitions>','exec'),scope)
cases=[]
def add(kind,args,command,ns):
    stamp=scope['int2bytearray'](ns,4);command.get_time=lambda:setattr(command,'host_ts',stamp)
    cases.append({'command':{'kind':kind,**args},'unixNanoseconds':str(ns),'stampHex':stamp.hex(),'hex':command.translate().hex()})
for ns in [0,1,0xffffffff,0x100000000,1700000000123456789,2**64-1]:
    for rate in [250,500,1000,2000,4000,8000,16000]:add('samplingRate',{'sampleRateHz':rate},scope['SetSPS'](rate),ns)
    for enabled in [False,True]:add('impedance',{'enabled':enabled},scope['ZMeasurementEnable' if enabled else 'ZMeasurementDisable'](),ns)
    for mask in [0,1,127,255]:add('testSignal',{'channelMask':mask},scope['SetChTest'](mask),ns)
    add('formatMemory',{},scope['MemoryFormat'](),ns);add('resetSettings',{},scope['SoftReset'](),ns)
for mask in range(256):add('testSignal',{'channelMask':mask},scope['SetChTest'](mask),1700000000123456789)
rtc=scope['SetBinaryTime']();rtc.get_time=lambda:setattr(rtc,'host_ts',bytes(4));rtc_bytes=rtc.translate();declared=int.from_bytes(rtc_bytes[2:4],'little');assert len(rtc_bytes)==64 and declared==40 and len(rtc.param)==51
facts={'commit':'e0263d7af468c85e9661d337a82b03a2a1646835','commandFrames':len(cases),'nativeControlKinds':5,'commandBytes':14,'commandHeaderTimestampBytes':4,'timestampPolicy':'Exact public int2bytearray first8hex digits,big-endian4bytes;not low32bits/device clock/UTC sync','sourceFile':{'path':'src/explorepy/command.py','sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'bytes':file.stat().st_size},'excludedBinaryTime':{'declaredPayloadBytes':declared,'actualFrameBytes':len(rtc_bytes),'expectedFrameFromDeclaredLength':declared+4,'parameterBytes':len(rtc.param),'reason':'Inconsistent public serializer;requires verified firmware length/grammar contract before a native setter.'},'statusPolicy':'Public change_setting tests matching opcode but does not interpret status byte;health-codec returns unedited ACK/status and applied:not-established','channelMask':'Public Explore.set_channels updates SettingsManager virtual mask;no guessed nativeA2 setter','vendorImported':False,'physicalHardware':False}
pathlib.Path(sys.argv[2]).write_text(json.dumps({'facts':facts,'cases':cases},indent=2)+'\n',encoding='utf-8');print(json.dumps({'commandFrames':len(cases),'nativeKinds':5,'malformedRtcExcluded':True,'vendorImported':False}))

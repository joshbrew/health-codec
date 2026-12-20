"""Reconcile independent APEX ABI facts against pinned source AST,without executing vendor code.
Usage:python -B reference-tmsi-apex.py LOCAL_APEX_SOURCE_FOLDER [REPORT]
"""
import ast,ctypes as C,hashlib,json,re,sys
from pathlib import Path
workspace=Path(__file__).resolve().parents[3];root=Path(sys.argv[1]);node=workspace/'packages/health-codec-node/src/integrations/tmsi/apex'
schema=json.loads((node/'abi.json').read_text(encoding='utf-8'))
types={'c_ushort':'u16','c_uint':'u32','c_short':'i16','c_int':'i32','c_byte':'i8','c_ubyte':'u8','c_char':'char','c_float':'f32','c_void_p':'handle'}
def kind(n):
    if isinstance(n,ast.Name):return types.get(n.id,n.id)
    if isinstance(n,ast.BinOp)and isinstance(n.op,ast.Mult):return [kind(n.left),ast.literal_eval(n.right)]
    if isinstance(n,ast.Call)and isinstance(n.func,ast.Name)and n.func.id=='POINTER':return '*'+kind(n.args[0])
    raise AssertionError(ast.dump(n))
tree=ast.parse((root/'apex_API_structures.py').read_text(encoding='utf-8-sig'));observed={}
for cls in tree.body:
    if isinstance(cls,ast.ClassDef)and cls.name in schema['structures']:
        a={n.targets[0].id:n.value for n in cls.body if isinstance(n,ast.Assign)and isinstance(n.targets[0],ast.Name)}
        observed[cls.name]={'pack':ast.literal_eval(a['_pack_']),'fields':[[ast.literal_eval(v.elts[0]),kind(v.elts[1])]for v in a['_fields_'].elts]}
assert observed==schema['structures']
api=ast.parse((root/'apex_API.py').read_text(encoding='utf-8-sig'));functions={};expected_functions={**schema['functions'],**schema.get('controlFunctions',{})}
for n in ast.walk(api):
    if isinstance(n,ast.Assign):
        for t in n.targets:
            if isinstance(t,ast.Attribute)and isinstance(t.value,ast.Name)and t.value.id in expected_functions and t.attr=='argtype':functions[t.value.id]={'arguments':[kind(v)for v in n.value.elts],'returns':'u32'}
# Reconcile one wrapper pointer defect using the actual allocator and call.
assert functions['TMSiGetDevicePowerStatus']['arguments']==['handle','*TMSiDevInfoReport']
device=ast.parse((root/'apex_device.py').read_text(encoding='utf-8-sig'));power=next(n for n in ast.walk(device)if isinstance(n,ast.FunctionDef)and n.name=='__get_device_power_status')
assert any(isinstance(n,ast.Assign)and isinstance(n.value,ast.Call)and isinstance(n.value.func,ast.Name)and n.value.func.id=='TMSiDevPowerStatus'and any(isinstance(t,ast.Name)and t.id=='power_status'for t in n.targets)for n in power.body)
call=next(n for n in ast.walk(power)if isinstance(n,ast.Call)and isinstance(n.func,ast.Name)and n.func.id=='TMSiGetDevicePowerStatus')
assert ast.unparse(call.args[1])=='pointer(power_status)'
functions['TMSiGetDevicePowerStatus']['arguments'][1]='*TMSiDevPowerStatus'
assert functions==expected_functions
enums=ast.parse((root/'apex_API_enums.py').read_text(encoding='utf-8-sig'));statuses=next(c for c in enums.body if isinstance(c,ast.ClassDef)and c.name=='TMSiDeviceRetVal')
status_values={n.targets[0].id:ast.literal_eval(n.value)for n in statuses.body if isinstance(n,ast.Assign)and isinstance(n.targets[0],ast.Name)}
assert status_values['TMSiStatusDllNoEventAvailable']==0x03001012 and status_values['TMSiStatusDllBufferError']==0x03001009
for file in schema['source']['files']:assert hashlib.sha256((root/file['path']).read_bytes()).hexdigest()==file['sha256']
text=(workspace/'packages/health-codec/src/integrations/tmsi/apex/abi-schema.ts').read_text(encoding='utf-8');literal=text[text.index('=')+1:text.rindex('as const')].strip().removesuffix(';').strip();literal=re.sub(r',\s*([}\]])',r'\1',literal);literal=re.sub(r'(?m)^(\s*)([A-Za-z_$][\w$]*)\s*:',r'\1"\2":',literal);assert json.loads(literal)==schema['structures']
sys.path.insert(0,str(node));from apex_abi import ABI,STRUCTURES,ctype
class Symbols:
    def __getattr__(self,name):
        class Function:
            def __call__(self,*args):raise AssertionError('No native execution in source audit')
        f=Function();setattr(self,name,f);return f
symbols=Symbols();bound=ABI('unused','a'*64,library=symbols)
assert len(bound.info()['symbols'])==20
bound.enable_controls(['TMSiPairDevice']);assert len(bound.info()['symbols'])==21
bound.enable_controls();assert len(bound.info()['symbols'])==38
for name,spec in functions.items():
    assert getattr(symbols,name).argtypes==[ctype(t)for t in spec['arguments']]
    assert getattr(symbols,name).restype is C.c_uint32
layouts={name:{'pack':cls._pack_,'size':C.sizeof(cls),'offsets':{field:getattr(cls,field).offset for field,_ in cls._fields_}}for name,cls in STRUCTURES.items()}
assert layouts['TMSiImpedanceSample']['size']==6 and layouts['TMSiDevPowerStatus']['size']==22
report={'schemaVersion':1,'integration':'tmsi','branch':'apex-native-acquisition','reviewedAt':'2026-10-31','status':'implemented-selected-apex-acquisition','source':schema['source'],'structures':schema['structures'],'functions':functions,'layouts64Bit':layouts,'sourceReconciliation':{'structureFacts':'matched','coreSchemaFacts':'matched','effectiveArgtypesAndUint32Returns':'matched','powerStatusPointer':'corrected to actual TMSiDevPowerStatus allocator/call;wrapper declared InfoReport','closeInterface':'one argument per declaration and ordinary close;no stale takeover branch','runtimeVersionGetterAvailable':True},'contracts':{'libraryPin':'required trusted exact SHA256 before loader;actual native driver version retained','singleOwner':'one isolated child main thread owns C calls and handle;no busy takeover','discovery':'single returned-count device and dongle calls;USB or explicitly pinned already-paired Bluetooth','sourceIdentity':'deviceId+recorder uint32 serial,plus dongleId+serial for Bluetooth;no pairing or fallback','readiness':'full native metadata/config snapshot,SDK buffer reset,explicit flags,start status and first nonempty matching data','signal':'all header channels including disabled rows;raw Float32 words,live tag1;no scalar conversion','impedance':'packed6-byte uint16 ChanIdx/int16 Re/int16 Im;all reordered/repeated/unknown tags retained;no synthetic dataType','dataRead':'demand buffer fetch,no per-chunk config polling;one cached first chunk,one raw cursor,16 queued operations','cleanup':'matching stop,one-handle CloseInterface,actual process exit;separate statuses,standalone card state never inferred'},'remaining':['Step3 explicit settings/controls,SD/native file contracts and final resource/model/runtime audit','Actual native-library ABI/current driver/firmware/model/USB/Bluetooth/timing acceptance priority1,last'],'vendorImported':False,'nativeLibraryLoaded':False,'physicalHardware':False}
destination=Path(sys.argv[2])if len(sys.argv)>2 else workspace/'packages/health-codec/evidence/audits/tmsi-apex-native-audit.json';destination.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'sourceFiles':len(schema['source']['files']),'structures':len(observed),'functions':len(functions),'nativeCalls':0,'coreSchema':'matched','powerPointerReconciled':True}))

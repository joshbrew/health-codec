"""Reconcile the independent SAGA ABI against public pinned source AST.
Usage: python -B reference-tmsi-saga.py LOCAL_SAGA_SOURCE_FOLDER [REPORT]
No vendor Python import,driver load or hardware access. Declaration facts only.
"""
import ast,ctypes as C,hashlib,json,sys
from pathlib import Path
workspace=Path(__file__).resolve().parents[3]
root=Path(sys.argv[1]);node=workspace/'packages/health-codec-node/src/integrations/tmsi/saga'
schema=json.loads((node/'abi.json').read_text(encoding='utf-8'))
types={'c_ushort':'u16','c_uint':'u32','c_short':'i16','c_int':'i32','c_byte':'i8','c_ubyte':'u8','c_char':'char','c_float':'f32','c_void_p':'handle'}
def kind(n):
    if isinstance(n,ast.Name):return types.get(n.id,n.id)
    if isinstance(n,ast.BinOp)and isinstance(n.op,ast.Mult):return [kind(n.left),ast.literal_eval(n.right)]
    if isinstance(n,ast.Call)and isinstance(n.func,ast.Name)and n.func.id=='POINTER':return '*'+kind(n.args[0])
    raise AssertionError(ast.dump(n))
tree=ast.parse((root/'saga_API_structures.py').read_text(encoding='utf-8-sig'))
observed={}
for cls in tree.body:
    if isinstance(cls,ast.ClassDef)and cls.name in schema['structures']:
        assignments={n.targets[0].id:n.value for n in cls.body if isinstance(n,ast.Assign)and isinstance(n.targets[0],ast.Name)}
        observed[cls.name]={'pack':ast.literal_eval(assignments['_pack_']),'fields':[[ast.literal_eval(v.elts[0]),kind(v.elts[1])]for v in assignments['_fields_'].elts]}
assert observed==schema['structures']
api=ast.parse((root/'saga_API.py').read_text(encoding='utf-8-sig'));functions={};expected_functions={**schema['functions'],**schema.get('controlFunctions',{})}
for n in ast.walk(api):
    if isinstance(n,ast.Assign):
        for t in n.targets:
            if isinstance(t,ast.Attribute)and isinstance(t.value,ast.Name)and t.value.id in expected_functions and t.attr=='argtype':functions[t.value.id]={'arguments':[kind(v)for v in n.value.elts],'returns':'u32'}
assert functions==expected_functions
for file in schema['source']['files']:assert hashlib.sha256((root/file['path']).read_bytes()).hexdigest()==file['sha256']
core=workspace/'packages/health-codec/src/integrations/tmsi/saga/abi-schema.ts';text=core.read_text(encoding='utf-8');literal=text[text.index('=')+1:text.rindex('as const')].strip();literal=literal.removesuffix(';').strip()
# Restore JSON key quoting after formatting,without executing source.
import re
literal=re.sub(r',\s*([}\]])',r'\1',literal)
literal=re.sub(r'(?m)^(\s*)([A-Za-z_$][\w$]*)\s*:',r'\1"\2":',literal)
assert json.loads(literal)==schema['structures']
sys.path.insert(0,str(node));from saga_abi import ABI,STRUCTURES,ctype
class Symbols:
    def __getattr__(self,name):
        class Function:
            def __call__(self,*args):raise AssertionError('Audit must not call native code')
        f=Function();setattr(self,name,f);return f
symbols=Symbols();bound=ABI('unused','a'*64,library=symbols)
assert len(bound.info()['symbols'])==11
bound.enable_controls();assert len(bound.info()['symbols'])==17
for name,spec in functions.items():
    assert getattr(symbols,name).argtypes==[ctype(t)for t in spec['arguments']]
    assert getattr(symbols,name).restype is C.c_uint32
layouts={name:{'pack':cls._pack_,'size':C.sizeof(cls),'offsets':{field:getattr(cls,field).offset for field,_ in cls._fields_}}for name,cls in STRUCTURES.items()}
report={'schemaVersion':1,'integration':'tmsi','branch':'saga-native-acquisition','reviewedAt':'2026-10-31','status':'implemented-selected-saga-acquisition','source':schema['source'],'structures':schema['structures'],'functions':functions,'layouts64Bit':layouts,
        'sourceReconciliation':{'structureFacts':'matched','coreSchemaFacts':'matched','argtypesAndUint32ReturnWidths':'matched','vendorArgtypeTypoCorrected':True,'runtimeVersionGetterAvailable':False},
        'contracts':{'libraryPin':'required exact SHA256 before loader;no inferred SDK release','singleOwner':'one child main thread owns all C calls;no takeover of already-open handles','dataRead':'SDK internal buffer,demand pulls,no per-chunk configuration request,one cached first chunk only','dataStage':'raw GetDeviceData float storage with Uint32 word views;no Python SampleData conversion','modeTags':{'signal':1,'impedance':2,'storedUnsupported':3},'discovery':'one explicit call,max64 slots,0xffff unused sentinel','sourceIdentity':'observed exact device ID plus recorder+dock uint32 serials checked before stream start','readiness':'status/configuration,active row map,local SDK buffer reset,explicit sampling flags,start return and first matching nonempty native data','cleanup':'matching signal/impedance stop attempt,exact return statuses,owned handle close,actual child exit;standalone recording never inferred'},
        'remaining':['Step3 explicit settings/controls,SD/native file contracts and final resource/model/runtime audit','Raw sensor metadata exposed;unknown sensor calibration,Python masks and exponent/overflow transformations are not guessed','Actual library ABI,driver/current firmware/model/transport/timing acceptance priority1,last'],
        'vendorImported':False,'nativeLibraryLoaded':False,'physicalHardware':False}
destination=Path(sys.argv[2])if len(sys.argv)>2 else workspace/'packages/health-codec/evidence/audits/tmsi-saga-native-audit.json'
destination.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'sourceFiles':3,'structures':len(observed),'functions':len(functions),'nativeCalls':0,'coreSchema':'matched'}))

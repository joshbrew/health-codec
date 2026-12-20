"""Extract public C API facts and hashes;never import or execute the vendor SDK.
Usage: python -B reference-brainaccess-headers.py HEADER_ROOT DESTINATION [NODE_ABI_DIR]
HEADER_ROOT contains the locally obtained public SDK C_api/include/core folder.
No vendor source bodies or binaries are copied into the package.
"""
import ctypes as C
import hashlib
import json
from pathlib import Path
import re
import sys

root=Path(sys.argv[1]);destination=Path(sys.argv[2])
files=sorted(root.glob('*.h'))
assert len(files)==20, 'Review changed SDK headers before regenerating'
clean=lambda s:re.sub(r'//[^\n]*|/\*.*?\*/','',s,flags=re.S)
texts={p.name:clean(p.read_text(encoding='utf-8'))for p in files}
signatures={}
for text in texts.values():
    for result,name,args in re.findall(r'BA_CORE_DLL_EXPORT\s+([\w\s*]+?)\s+(ba_\w+)\s*\((.*?)\)\s*NOEXCEPT',text,re.S):
        signatures[name]={'returns':' '.join(result.split()),'arguments':' '.join(args.split())}
constants={}
for filename,text in texts.items():
    values={name:int(value,0)for name,value in re.findall(r'^\s*#define\s+(BA_\w+)\s+(0x[0-9a-fA-F]+|\d+)\b',text,re.M)}
    if values:constants[filename]=values
assert signatures['ba_core_close']['returns']=='ba_init_error'
assert signatures['ba_eeg_manager_get_sample_frequency']['returns']=='ba_data_stream_rate'
assert signatures['ba_eeg_manager_set_channel_bias']['arguments'].count(',')==1
assert 'typedef uint8_t ba_log_level;'in texts['log_level.h']
assert 'typedef uint8_t ba_data_stream_rate;'in texts['stream_rate.h']

fields={}
layouts={}
primitive={'bool':C.c_bool,'uint8_t':C.c_uint8,'size_t':C.c_size_t,'char':C.c_char,'ba_log_level':C.c_uint8}
for filename,name in [('bacore.h','CoreConfig'),('charging_settings.h','ChargingSettings')]:
    body=re.search(r'typedef\s+struct\s*(?:\w+\s*)?\{(.*?)\}',texts[filename],re.S).group(1)
    parsed=[];declarations=[]
    for declaration in body.split(';'):
        if not declaration.strip():continue
        match=re.fullmatch(r'\s*(\w+)\s+(\w+)(?:\[(\d+)\])?\s*',declaration);assert match,declaration
        kind,field,array=match.groups();ctype=primitive[kind]
        declarations.append((field,ctype*int(array)if array else ctype))
        parsed.append({'name':field,'cType':kind,'arrayLength':int(array)if array else None})
    cls=type(name,(C.Structure,),{'_fields_':declarations})
    fields[name]=parsed
    layouts[name]={'size':C.sizeof(cls),'alignment':C.alignment(cls),'offsets':{field:getattr(cls,field).offset for field,_ in declarations}}

if len(sys.argv)>3:
    sys.path.insert(0,str(Path(sys.argv[3]).resolve()))
    from abi import CoreConfig,ChargingSettings,bind
    from types import SimpleNamespace
    class Symbols:
        def __getattr__(self,name):
            fn=SimpleNamespace();setattr(self,name,fn);return fn
    symbols=Symbols();bound=bind(symbols)
    for name in bound:
        if name in signatures:
            arguments=signatures[name]['arguments']
            arity=0 if arguments in ('','void')else len(arguments.split(','))
            assert len(getattr(symbols,name).argtypes)==arity, name
    assert symbols.ba_core_close.restype is C.c_uint8
    assert symbols.ba_eeg_manager_get_sample_frequency.restype is C.c_uint8
    assert symbols.ba_eeg_manager_set_channel_bias.argtypes==[C.c_void_p,C.c_uint16]
    assert symbols.ba_eeg_manager_get_charging_settings.restype is ChargingSettings
    assert symbols.ba_eeg_manager_set_charging_settings.argtypes==[C.c_void_p,ChargingSettings]
    # Compare ABI layout generated from actual header declarations,independently
    # of the production declarations and stale vendor Python wrapper.
    for name,actual in [('CoreConfig',CoreConfig),('ChargingSettings',ChargingSettings)]:
        assert C.sizeof(actual)==layouts[name]['size']
        actual_fields=actual._fields_
        assert len(actual_fields)==len(fields[name])
        for (field,ctype),expected in zip(actual_fields,fields[name]):
            assert getattr(actual,field).offset==layouts[name]['offsets'][expected['name']]
            expected_type=primitive[expected['cType']]
            if expected['arrayLength']:expected_type=expected_type*expected['arrayLength']
            assert ctype is expected_type, (name,field,ctype,expected_type)

report={'schemaVersion':1,'integration':'brainaccess','reviewedAt':'2026-10-31',
        'source':{'url':'https://www.brainaccess.ai/wp-content/uploads/downloads/BrainAccessSDK.zip',
                  'sha256':'4c9a29ebda36e5f11ea71be7c811c9a4370a82fb2e20d927a6a9f40d6f2a7271','bytes':1183300,
                  'scope':'Public SDK C headers observed2026-10-31;paired with version3.6.1 exports. Vendor bodies/binaries not redistributed.'},
        'headerFiles':[{'path':p.name,'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}for p in files],
        'signatures':signatures,'constants':constants,'structureFields':fields,'native64BitLayouts':layouts,
        'reconciledContracts':[
            'Sampling getter returns uint8 rate code0..6. Published Python wrapper maps the code to Hz;health-codec does the same and preserves requested rate without fallback.',
            'core_close returns uint8 ba_init_error. Preserve actual status;only0 can contribute to clean shutdown.',
            'CoreConfig log_level is uint8,not Python c_int. Following bool offsets209..212 matter even though total432-byte size matches.',
            'ChargingSettings is bool enabled first,unsigned uint8 timeout second. Python unused signed/reversed structure is not authoritative.',
            'Bias setter has manager and channel only. Do not pass Python wrapper polarity argument.',
            'C model codes0MINI_V2,1MIDI,2MAXI,3EMG,4HALO,5HALO_V2 are raw SDK model codes,not marketing/product acceptance.',
        ],
        'supplementalPythonContract':['get_stream_channel_data_types export/type table from pinned Python3.6.1 callback source;not declared in this header set'],
        'excludedOperations':['OTA requires a separate explicit firmware/model/rollback and signed-image policy;no automatic update or update-path setter',
                              'Full-battery callback/type is declared but no callable full-battery getter exists in shipped manager header;no fabricated method'],
        'vendorImported':False,'nativeCoreInitialized':False,'physicalHardware':False}
destination.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'headerFiles':len(files),'signatures':len(signatures),'independentLayoutChecks':'passed'if len(sys.argv)>3 else'not-requested','nativeCoreInitialized':False}))

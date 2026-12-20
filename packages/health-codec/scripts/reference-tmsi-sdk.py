"""Read public pinned Python AST as API facts only;no vendor imports/native loading.
Usage: python -B reference-tmsi-sdk.py LOCAL_SOURCE_ROOT DESTINATION [LSL_WRITER]
Source files come from commit a681b36e4ba7eb8c64a78453f740fad654dc1627.
The pre-existing pinned LSL writer audit supplies the independent sample-order fact.
"""
import ast,hashlib,json
from pathlib import Path
import sys
root=Path(sys.argv[1]);destination=Path(sys.argv[2])
names=['TMSiSDK/sample_data_server/sample_data.py','TMSiSDK/sample_data_server/sample_data_server.py','TMSiSDK/device/tmsi_channel.py','TMSiSDK/device/tmsi_impedance_channel.py','TMSiSDK/device/tmsi_device_enums.py','TMSiSDK/device/tmsi_device.py','TMSiSDK/device/tmsi_measurement.py']
for model in ['saga','apex']:
    names+=[f'TMSiSDK/device/devices/{model}/measurements/{mode}_measurement.py'for mode in ['signal','impedance','download']]
    names+=[f'TMSiSDK/device/devices/{model}/{model}_structures/{model}_channel.py',f'TMSiSDK/device/devices/{model}/{model}_structures/{model}_config.py',f'TMSiSDK/device/devices/{model}/{model}_API_structures.py']
names+=['TMSiSDK/device/devices/apex/apex_structures/apex_impedance_channel.py','TMSiSDK/device/devices/saga/saga_structures/saga_sensor.py']
trees={p:ast.parse((root/p).read_text(encoding='utf-8-sig'))for p in names}
sample=next(c for c in trees[names[0]].body if isinstance(c,ast.ClassDef)and c.name=='SampleData')
fields=[t.attr for n in ast.walk(sample)if isinstance(n,ast.Assign)for t in n.targets if isinstance(t,ast.Attribute)]
assert fields==['num_sample_sets','num_samples_per_sample_set','samples']
enums={}
for cls in trees['TMSiSDK/device/tmsi_device_enums.py'].body:
    if isinstance(cls,ast.ClassDef)and cls.name!='MeasurementType':
        enums[cls.name]={n.targets[0].id:ast.literal_eval(n.value)for n in cls.body if isinstance(n,ast.Assign)and isinstance(n.targets[0],ast.Name)}
methods={}
for path,tree in trees.items():
    methods[path]=[{'class':c.name,'methods':[{'name':n.name,'arguments':ast.unparse(n.args),'returns':ast.unparse(n.returns)if n.returns else None}for n in c.body if isinstance(n,ast.FunctionDef)and not n.name.startswith('_')]}for c in tree.body if isinstance(c,ast.ClassDef)]
writer=Path(sys.argv[3])if len(sys.argv)>3 else root/'TMSiFileFormats/file_formats/lsl_stream_writer.py'
w=writer.read_bytes();assert hashlib.sha256(w).hexdigest()=='2bf4235fa9107d78ee7e3ec7024385d231bca1a970109621f3e430e3b9f12a92'
assert b'sd.samples[i*sd.num_samples_per_sample_set'in w
apex=ast.unparse(trees['TMSiSDK/device/devices/apex/measurements/impedance_measurement.py'])
assert 'i.ImpedanceRe if ii % 2 == 0 else i.ImpedanceIm'in apex
assert '[samples_exploded[i][j] for j in range(len(samples_exploded[0])) for i in range(len(samples_exploded))]'in apex
for model in ['saga','apex']:
    code=ast.unparse(trees[f'TMSiSDK/device/devices/{model}/measurements/signal_measurement.py'])
    assert ('10 ** self.channels[i].get_channel_exp()'if model=='saga'else'10 ** channels[i].get_channel_exp()')in code
    assert 'support_functions.float_to_uint'in code and 'i / factor'in code
    assert '0.0 if i == OVERFLOW else i'in code
report={'schemaVersion':1,'integration':'tmsi','reviewedAt':'2026-10-31','sdkVersion':'5.3.0.0','repository':'https://gitlab.com/tmsi/tmsi-python-interface','commit':'a681b36e4ba7eb8c64a78453f740fad654dc1627',
        'sourceFiles':[{'path':p,'bytes':(root/p).stat().st_size,'sha256':hashlib.sha256((root/p).read_bytes()).hexdigest()}for p in names],
        'sampleDataFields':fields,'enums':enums,'publicMethods':methods,
        'layout':{'signal':'sample-set-major interleaved','sagaImpedance':'one native scalar per active impedance row','apexImpedance':'sample-set-major real0,imaginary0,real1,imaginary1;metadata order retained','lslWriterIndependentHash':hashlib.sha256(w).hexdigest()},
        'conversionBoundaries':['SampleData is after vendor conversion,including original exponent scaling,optional sensor calibration/masks,format0x0020 bit reinterpretation and overflow-to-zero handling','Float64 input preserves those Python numbers;it cannot restore information already discarded by upstream conversion','The LSL outlet uses float32;direct SampleData avoids that additional rounding','SAGA signal uses get_num_active_channels/get_device_active_channels;APEX signal uses get_num_channels/get_device_channels. Preserve all emitted rows,including disabled APEX rows.','SAGA scalar impedance source-unit semantics are not established by normal channel-unit labels;keep device-native','APEX real and imaginary units come from independent metadata fields;the SDK converter discards per-record ChanIdx and retains positional pairs. No restored native tags,magnitude or phase.','Channel.get_channel_sampling_frequency may differ across aligned sample-set rows;preserve each reported rate','Receipt time is host provenance;no per-sample timestamps or live/stored provenance is inferred'],
        'implementedScope':'Independent owned SampleData snapshots,typed complete metadata/impedance and common host-source handles;no device backend yet',
        'remaining':['Step2 isolated direct C runtime/device discovery/acquisition/read-only settings,raw device data and diagnostics','Step3 explicit configuration/controls,SD/native file contracts and final source/model/runtime/resource audit','Physical/current driver/model/firmware/sustained acceptance priority1,last'],
        'vendorImported':False,'nativeRuntimeLoaded':False,'binariesBundled':False,'physicalHardware':False}
destination.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'sourceFiles':len(names),'sampleDataFields':len(fields),'enumSets':len(enums),'vendorImported':False}))

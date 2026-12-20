"""Static legacy source contract audit;never import/build/run the vendor SDK.
Usage: python audit-orbbec-v1-sdk.py <pinned-source-root> <output.json>
"""
import hashlib
import json
from pathlib import Path
import re
import sys

COMMIT='7c8328700110b17ede015ea84b464997a9968744'
FILES=['src/pyorbbecsdk/'+n for n in ['context.cpp','context.hpp','device.cpp','sensor.cpp','frame.cpp','stream_profile.cpp','types.cpp','properties.cpp','record_playback.cpp','pyorbbecsdk.cpp']]+['README.md','setup.py','CMakeLists.txt','sdk/include/libobsensor/h/ObTypes.h','sdk/include/libobsensor/h/Property.h','sdk/include/libobsensor/hpp/Frame.hpp','sdk/include/libobsensor/hpp/Device.hpp','sdk/include/libobsensor/hpp/Context.hpp','sdk/include/libobsensor/hpp/RecordPlayback.hpp']

def audit(root):
    root=Path(root);sources={p:(root/p).read_bytes() for p in FILES}
    texts={p:b.decode('utf-8') for p,b in sources.items()}
    methods={p:sorted(set(re.findall(r'\.def\(\s*"([^"_][^"]*)"',v))) for p,v in texts.items() if p.endswith('.cpp')}
    f=texts['src/pyorbbecsdk/frame.cpp'];c=texts['src/pyorbbecsdk/context.cpp'];t=texts['src/pyorbbecsdk/types.cpp'];s=texts['src/pyorbbecsdk/sensor.cpp']
    docs={p:(root/p).read_bytes() for p in ['SDK-README.md','OpenNI-README.md','release.json','sdk-release.json','sdk-tag.json','openni-tag.json']}
    return {'schemaVersion':1,'sourceTag':'v1.3.4','wrapperSourceCommit':COMMIT,'expectedNativeSdkVersion':'1.10.16','runtimeWrapperVersion':None,
      'setupDeclaredVersion':re.search(r"version='([^']+)'",texts['setup.py']).group(1),
      'sdkCommit':json.loads(docs['sdk-tag.json'])['sha'],'openniReferenceCommit':json.loads(docs['openni-tag.json'])['sha'],
      'sourceHashes':{p:hashlib.sha256(v).hexdigest() for p,v in sources.items()},'documentHashes':{p:hashlib.sha256(v).hexdigest() for p,v in docs.items()},'methodNamesByFile':methods,
      'facts':{'wrapperVersionMarkerBound':'__version__' in texts['src/pyorbbecsdk/pyorbbecsdk.cpp'],
        'namedFrameCapsule':'py::capsule(ptr, "frame_data_pointer")' in f,
        'frameProfileGetterBound':'get_stream_profile' in methods['src/pyorbbecsdk/frame.cpp'],
        'irDataSourceGetterBound':'get_data_source' in methods['src/pyorbbecsdk/frame.cpp'],
        'pixelTypeGetterBound':'get_pixel_type' in methods['src/pyorbbecsdk/frame.cpp'],
        'strideGetterBound':any('stride' in n.lower() for n in methods['src/pyorbbecsdk/frame.cpp']),
        'deviceAccessModeBound':'OBDeviceAccessMode' in t,
        'changeCallbackTokenBound':'register_device_changed_callback' in c,
        'deviceNameListGetterBound':'get_device_name_by_index' in methods['src/pyorbbecsdk/device.cpp'],
        'boolRangeTypeRegistered':'py::class_<OBBoolPropertyRange>' in t,
        'distortionModelFieldBound':bool(re.search(r'def_readwrite\("model",\s*&OBCameraDistortion::',t)),
        'profileExtrinsicsBound':'get_extrinsic_to' in methods['src/pyorbbecsdk/stream_profile.cpp'],
        'sensorStartHoldsGil':'gil_scoped_release' not in s[s.index('.def("start"'):s.index('"stop"')],
        'recordDeviceClassBound':'ob::RecordDevice' in texts['src/pyorbbecsdk/record_playback.cpp'],
        'recorderPythonConstructorBound':'py::init' in texts['src/pyorbbecsdk/record_playback.cpp'],
        'openniViaSdkV1Documented':'original OpenNI protocol devices through built-in code' in docs['SDK-README.md'].decode('utf-8')},
      'modelRoutes':[
        {'model':'Astra+','route':'sdk-v1','protocol':'UVC','sourceFirmware':['1.0.22','1.0.21','1.0.20','1.0.19'],'acceptance':'priority1,last'},
        {'model':'Astra Pro Plus','route':'sdk-v1','protocol':'OpenNI via SDK-v1','sourceFirmware':None,'notes':'SDK-v1 driver list and separate OpenNI support list name this model;no exact firmware row in pinned wrapper product table. Actual native enumeration/profile/driver acceptance required.','acceptance':'priority1,last'},
        {'model':'Gemini 2 XL','route':'sdk-v1','protocol':'network or host-supported native transport','sourceFirmware':['Obox:V1.2.5','VL:1.4.54'],'acceptance':'priority1,last'}],
      'scope':'Explicit SDK-v1 compatibility path for SDK-supported OpenNI devices,not a standalone OpenNI2/Astra SDK adapter or automatic firmware/protocol migration. Host-selected extension hash identifies a binary,not proof of source/build or dependent SDK library identity.'}

if __name__=='__main__':Path(sys.argv[2]).write_text(json.dumps(audit(sys.argv[1]),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

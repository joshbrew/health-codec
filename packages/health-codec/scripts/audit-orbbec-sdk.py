"""Reproduce public source names/hashes/binding facts without compiling/importing the SDK.
Usage: python audit-orbbec-sdk.py <pinned wrapper tree or flat folder> <output.json> [native SDK tree or flat folder]
"""
import hashlib
import json
from pathlib import Path
import re
import sys

FILES=['src/pyorbbecsdk/'+n for n in ['__init__.py','context.cpp','device.cpp','sensor.cpp','frame.cpp','stream_profile.cpp','types.cpp','pyorbbecsdk.cpp']]+['pyproject.toml','CMakeLists.txt','README.md','sdk/include/libobsensor/h/ObTypes.h','sdk/include/libobsensor/h/Version.h','sdk/include/libobsensor/hpp/Frame.hpp','sdk/include/libobsensor/hpp/StreamProfile.hpp','sdk/include/libobsensor/hpp/Sensor.hpp','sdk/lib/win_x64/OrbbecSDKVersion.cmake','sdk/include/libobsensor/h/Frame.h']
FILES += ['src/pyorbbecsdk/record_playback.cpp','src/pyorbbecsdk/properties.cpp','sdk/include/libobsensor/hpp/RecordPlayback.hpp','sdk/include/libobsensor/h/Property.h','sdk/include/libobsensor/hpp/Device.hpp']
NATIVE=['src/core/frame/FrameFactory.cpp','src/device/component/sensor/imu/ImuStreamer.cpp','src/media/record/RecordDevice.cpp','src/media/ros/RosbagWriter.cpp','src/media/playback/PlaybackDevicePort.cpp','src/media/ros/RosbagReader.cpp','src/media/playback/PlaybackDevicePort.hpp']


def read(root,name):
    p=Path(root)/name
    if not p.is_file():p=Path(root)/Path(name).name
    return p.read_bytes()


def chunk(text,name):
    match=re.search(r'\.def\(\s*"'+re.escape(name)+'"',text)
    if not match:raise ValueError('Missing audited binding')
    end=text.find('.def',match.end())
    return text[match.start():end if end>=0 else len(text)]


def audit(root,native_root):
    sources={p:read(root,p) for p in FILES};native={p:read(native_root,p) for p in NATIVE}
    f=sources['src/pyorbbecsdk/frame.cpp'].decode('utf-8');s=sources['src/pyorbbecsdk/sensor.cpp'].decode('utf-8')
    methods={p:sorted(set(re.findall(r'\.def\(\s*"([^"_][^"]*)"',v.decode('utf-8')))) for p,v in sources.items() if p.endswith('.cpp')}
    return {'schemaVersion':1,'wrapperVersion':'2.1.3','wrapperCommit':'4d01233f1ac6a3dc03ac702cc976c8886ed670cf','sdkVersion':re.search(r'set\(PACKAGE_VERSION "([^"]+)"',sources['sdk/lib/win_x64/OrbbecSDKVersion.cmake'].decode('utf-8')).group(1),
            'nativeCommit':'575347ca742d219ef61b1e214e97043f17f48d23','sourceHashes':{p:hashlib.sha256(v).hexdigest() for p,v in sources.items()},'nativeSourceHashes':{p:hashlib.sha256(v).hexdigest() for p,v in native.items()},'methodNamesByFile':methods,
            'frameCapsuleExposed':'py::capsule(ptr, "frame_data_pointer")' in chunk(f,'get_data_pointer'),
            'pixelGetterCopiesIntoNumpy':'py::array_t<uint8_t> result(data_size)' in chunk(f,'get_data') and 'std::memcpy' in chunk(f,'get_data'),
            'videoStrideGetterBound':any('stride' in n.lower() for n in methods['src/pyorbbecsdk/frame.cpp']),
            'sensorStartReleasesGil':'gil_scoped_release' in chunk(s,'start'),'sensorStopReleasesGil':'gil_scoped_release' in chunk(s,'stop'),
            'nativeImuValuesAreProcessedSdkOutputs':'calculateAccelGravity' in native[NATIVE[1]].decode('utf-8') and 'calculateGyroDPS' in native[NATIVE[1]].decode('utf-8'),
            'controlsAndRecording':{'boolRangeUsesCur':'.def_readwrite("cur", &OBBoolPropertyRange::cur)' in sources['src/pyorbbecsdk/types.cpp'].decode('utf-8'),
              'recordDeviceSeparateFromDevice':'py::class_<ob::RecordDevice, std::shared_ptr<ob::RecordDevice>>' in sources['src/pyorbbecsdk/record_playback.cpp'].decode('utf-8'),
              'recordHasPythonClose':any(n in methods['src/pyorbbecsdk/record_playback.cpp'] for n in ['close','stop']),
              'nativeRecorderClonesFrame':'createFrameFromOtherFrame(frame, true)' in native[NATIVE[2]].decode('utf-8'),
              'nativeRecorderQueueFrames':65535 if 'maxFrameQueueSize_(UINT16_MAX)' in native[NATIVE[2]].decode('utf-8') else None,
              'nativeErrorRenameSuffix':'_error' if 'path + "_error"' in native[NATIVE[3]].decode('utf-8') else None,
              'playbackNativeNsToMs':1000000 if re.search(r'playbackTimeFreq_\s*=\s*1000000',native[NATIVE[6]].decode('utf-8')) else None,
              'playbackNativeQueueFrames':10 if re.search(r'maxFrameQueueSize_\s*=\s*10;',native[NATIVE[6]].decode('utf-8')) else None,
              'nativeSeekSwallowsSdkException':'Error when seeking to position:' in native[NATIVE[4]].decode('utf-8'),
              'calibrationArraysAreNumpy':'py::array_t<float> result({3, 3})' in sources['src/pyorbbecsdk/types.cpp'].decode('utf-8')}}


if __name__=='__main__':Path(sys.argv[2]).write_text(json.dumps(audit(sys.argv[1],sys.argv[3] if len(sys.argv)>3 else sys.argv[1]),indent=2)+'\n',encoding='utf-8')

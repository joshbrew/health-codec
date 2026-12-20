"""Static source-fact audit only;does not compile/import/execute RealSense.
Usage: python scripts/audit-realsense-sdk.py <SDK source root or flat source folder> <output.json>
Only API names,source hashes and audited binding/export facts are emitted.
"""
import hashlib
import json
from pathlib import Path
import re
import sys

FILES = ['wrappers/python/pyrs_frame.cpp','wrappers/python/pyrs_sensor.cpp','wrappers/python/pyrs_device.cpp',
         'wrappers/python/c_files.cpp','include/librealsense2/h/rs_sensor.h','include/librealsense2/h/rs_frame.h','include/librealsense2/h/rs_types.h',
         'wrappers/python/pyrs_record_playback.cpp','wrappers/python/pyrs_context.cpp','wrappers/python/pyrs_options.cpp',
         'include/librealsense2/hpp/rs_record_playback.hpp','src/media/record/record_device.cpp','src/media/playback/playback_device.cpp','src/media/ros_factory.cpp']


def audit(root):
    raw={}
    for name in FILES:
        path=Path(root)/name
        if not path.is_file():path=Path(root)/Path(name).name
        raw[name]=path.read_bytes()
    frame=raw[FILES[0]].decode('utf-8');sensor=raw[FILES[1]].decode('utf-8')
    record=raw[FILES[7]].decode('utf-8');hpp=raw[FILES[10]].decode('utf-8');factory=raw[FILES[13]].decode('utf-8')
    return {'schemaVersion':1,'sdkVersion':'2.59.1.11053','tag':'v2.59.1',
            'sourceHashes':{k:hashlib.sha256(v).hexdigest() for k,v in raw.items()},
            'methodNamesByFile':{k:sorted(set(re.findall(r'\.def\(\s*"([^"_][^"]*)"',v.decode('utf-8')))) for k,v in raw.items() if k.endswith('.cpp')},
            'bufferExport':{'usesFrameDataPointer':'const_cast<void*>(vf.get_data())' in frame,'exportsRowStride':'vf.get_stride_in_bytes()' in frame,'flatFramedPayloadAvailable':'self.get_data_size()' in frame,'noNumpyNeeded':True},
            'notificationBinding':{'methodIncorrectlyBoundToSeverity':bool(re.search(r'\.def\("get_serialized_data",\s*&rs2::notification::get_severity',sensor)),
                                   'propertyBoundToSerializedData':bool(re.search(r'\.def_property_readonly\("serialized_data",\s*&rs2::notification::get_serialized_data',sensor))},
            'recordPlayback':{'nativePositionUnsigned64Nanoseconds':'uint64_t get_position()' in hpp,
                              'durationChronoNanoseconds':'std::chrono::nanoseconds get_duration()' in hpp,
                              'seekChronoNanoseconds':'seek(std::chrono::nanoseconds time)' in hpp,
                              'recorderHasNoPythonClose':'.def("close"' not in record and '.def("stop"' not in record,
                              'recordCompressionOverload':'rs2::device, bool' in record,
                              'ros2BuildSelectsWriterRegardlessOfExtension':bool(re.search(r'#ifdef BUILD_ROSBAG2\s+rcutils_logging_set_output_handler.*?return std::make_shared<ros2_writer>\(file, compress\)',factory,re.S)),
                              'db3ReaderRequiresBuildRosbag2':'Cannot open .db3 files without BUILD_ROSBAG2' in factory}}



if __name__=='__main__':Path(sys.argv[2]).write_text(json.dumps(audit(sys.argv[1]),indent=2)+'\n',encoding='utf-8')

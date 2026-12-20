"""Explicit legacy SDK-v1 source contract. Never imports SDK-v2 or auto-installs a backend."""
import hashlib
import importlib.machinery
import importlib.util
import os
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import runtime

class Backend:
    ir_source=True
    name='v1';frame_profile=pixel_type=distortion_model=extrinsics=bool_range=False
    @staticmethod
    def versions():return {'sdk':'v1','wrapperVersion':None,'sdkVersion':'1.10.16'}
    @staticmethod
    def load(options,Failure):
        # The source tag has no __version__,and setup.py says1.3.1 even at tag1.3.4.
        # Hash exactly the host-selected extension before any extension initialization.
        try:
            binding=options['binding'];path=Path(binding['path'])
            if not path.is_absolute() or not path.is_file() or not any(str(path).endswith(s) for s in importlib.machinery.EXTENSION_SUFFIXES):raise Failure('input')
            with path.open('rb') as stream:
                before=os.fstat(stream.fileno());digest=hashlib.file_digest(stream,'sha256').hexdigest();after=os.fstat(stream.fileno())
            if (before.st_dev,before.st_ino,before.st_size,before.st_mtime_ns)!=(after.st_dev,after.st_ino,after.st_size,after.st_mtime_ns) or digest!=binding['sha256']:raise Failure('ownership')
            named=path.stat()
            if (named.st_dev,named.st_ino,named.st_size,named.st_mtime_ns)!=(after.st_dev,after.st_ino,after.st_size,after.st_mtime_ns):raise Failure('ownership')
            spec=importlib.util.spec_from_file_location('pyorbbecsdk',path)
            sdk=importlib.util.module_from_spec(spec);spec.loader.exec_module(sdk)
            if sdk.get_version()!='1.10.16':raise Failure('backend-version')
            return sdk
        except Failure:raise
        except Exception:raise Failure('backend-missing')
    @staticmethod
    def listed(devices,i,text):
        return {'name':None,'serial':text(devices.get_device_serial_number_by_index(i),256),'uid':text(devices.get_device_uid_by_index(i),256),'connectionType':None,'pid':devices.get_device_pid_by_index(i),'vid':devices.get_device_vid_by_index(i)}
    @staticmethod
    def open_device(devices,i,sdk):return devices.get_device_by_index(i)
    @staticmethod
    def open_network(context,network,sdk):return context.create_net_device(network['address'],network['port'])
    @staticmethod
    def watch(context,callback):context.set_device_changed_callback(callback);return True
    @staticmethod
    def unwatch(context,token):context.set_device_changed_callback(lambda *_:None)

class Session(runtime.Session):
    def __init__(self,options,sdk=None):super().__init__(options,Backend,sdk)

def main(factory=Session):runtime.main(factory)
if __name__=='__main__':main()

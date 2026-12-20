"""Selected SDK-v2 contract;backend is loaded only by explicit helper startup."""
import importlib.metadata
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import runtime

class Backend:
    ir_source=False
    name='v2';frame_profile=pixel_type=distortion_model=extrinsics=bool_range=True
    @staticmethod
    def versions():return {'sdk':'v2','wrapperVersion':'2.1.3','sdkVersion':'2.10.6'}
    @staticmethod
    def load(options,Failure):
        try:
            if importlib.metadata.version('pyorbbecsdk2')!='2.1.3':raise Failure('backend-version')
            import pyorbbecsdk as sdk
            if sdk.__version__!='2.1.3' or sdk.get_version()!='2.10.6':raise Failure('backend-version')
            return sdk
        except Failure:raise
        except Exception:raise Failure('backend-missing')
    @staticmethod
    def listed(devices,i,text):
        return {'name':text(devices.get_device_name_by_index(i)),'serial':text(devices.get_device_serial_number_by_index(i),256),'uid':text(devices.get_device_uid_by_index(i),256),'connectionType':text(devices.get_device_connection_type_by_index(i),256),'pid':devices.get_device_pid_by_index(i),'vid':devices.get_device_vid_by_index(i)}
    @staticmethod
    def open_device(devices,i,sdk):return devices.get_device_by_index(i,sdk.OBDeviceAccessMode.OB_DEVICE_EXCLUSIVE_ACCESS)
    @staticmethod
    def open_network(context,network,sdk):return context.create_net_device(network['address'],network['port'],sdk.OBDeviceAccessMode.OB_DEVICE_EXCLUSIVE_ACCESS)
    @staticmethod
    def watch(context,callback):return context.register_device_changed_callback(callback)
    @staticmethod
    def unwatch(context,token):context.unregister_device_changed_callback(token)

class Session(runtime.Session):
    def __init__(self,options,sdk=None):super().__init__(options,Backend,sdk)

def main(factory=Session):runtime.main(factory)
if __name__=='__main__':main()

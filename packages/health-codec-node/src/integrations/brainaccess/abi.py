"""Independent pinned3.6.1 C ABI. stdlib only;never imports the vendor Python SDK."""
import ctypes as C
import os
from pathlib import Path
import sys


class Failure(Exception):
    def __init__(self, code, status=None): self.code, self.native_status = code, status


class Version(C.Structure):
    _fields_ = [('major', C.c_uint8), ('minor', C.c_uint8), ('patch', C.c_uint8)]


class DeviceInfo(C.Structure):
    _fields_ = [('model', C.c_uint8), ('hardware', Version), ('firmware', Version),
                ('serial', C.c_size_t), ('samples', C.c_size_t)]


class Battery(C.Structure):
    _fields_ = [('level', C.c_uint8), ('charger', C.c_bool), ('charging', C.c_bool)]


class ChargingSettings(C.Structure):
    # C3.6.1 headers, not the stale unused Python wrapper class.
    _fields_ = [('enabled', C.c_bool), ('sleep_timeout', C.c_uint8)]


class BleDevice(C.Structure):
    # void* preserves the char* ABI without ctypes' unbounded automatic decode.
    _fields_ = [('name', C.c_void_p), ('mac', C.c_void_p)]


class Annotation(C.Structure):
    _fields_ = [('sample', C.c_size_t), ('text', C.c_void_p)]


class CoreConfig(C.Structure):
    _fields_ = [('log_buffer_size', C.c_size_t), ('log_path', C.c_char * 200),
                ('log_level', C.c_uint8), ('append_logs', C.c_bool),
                ('timestamps_enabled', C.c_bool), ('autoflush', C.c_bool),
                ('thread_ids_enabled', C.c_bool), ('chunk_size', C.c_size_t),
                ('enable_logs', C.c_bool), ('update_path', C.c_char * 200),
                ('adapter_index', C.c_uint8)]


VoidCallback = C.CFUNCTYPE(None, C.c_void_p)
BoolCallback = C.CFUNCTYPE(None, C.c_bool, C.c_void_p)
ChunkCallback = C.CFUNCTYPE(None, C.POINTER(C.c_void_p), C.c_size_t, C.c_void_p)
BatteryCallback = C.CFUNCTYPE(None, C.POINTER(Battery), C.c_void_p)
TYPES = [(C.c_float, 'f32', 'float32'), (C.c_uint8, 'u8', 'uint8'),
         (C.c_size_t, 'u64', 'size_t'), (C.c_double, 'f64', 'float64')]


def integer(value, low, high):
    if type(value) is not int or not low <= value <= high: raise Failure('input')
    return value


def cstring(pointer, maximum=1024):
    if not pointer: raise Failure('format')
    p = C.cast(pointer, C.POINTER(C.c_uint8))
    out = bytearray()
    for i in range(maximum+1):
        value = p[i]
        if value == 0: return bytes(out)
        if i == maximum: raise Failure('capacity')
        out.append(value)
    raise Failure('capacity')


def version(value): return {k: int(getattr(value, k)) for k in ('major', 'minor', 'patch')}


def bind(lib):
    p, z, b, u8, u16 = C.c_void_p, C.c_size_t, C.c_bool, C.c_uint8, C.c_uint16
    specs = {
        'ba_core_get_version': ([], C.POINTER(Version)),
        'ba_core_init': ([], u8),
        'ba_core_close': ([], u8),
        'ba_core_get_config': ([C.POINTER(CoreConfig)], u8),
        'ba_core_set_config': ([C.POINTER(CoreConfig)], u8),
        'ba_core_scan': ([C.POINTER(C.POINTER(BleDevice)), C.POINTER(z)], u8),
        'ba_eeg_manager_new': ([], p), 'ba_eeg_manager_free': ([p], None),
        'ba_eeg_manager_connect': ([p, C.c_char_p, BoolCallback, p], u8),
        'ba_eeg_manager_disconnect': ([p], None),
        'ba_eeg_manager_is_connected': ([p], b), 'ba_eeg_manager_is_streaming': ([p], b),
        'ba_eeg_manager_start_stream': ([p, VoidCallback, p], u8),
        'ba_eeg_manager_stop_stream': ([p, VoidCallback, p], u8),
        'ba_eeg_manager_load_config': ([p, VoidCallback, p], u8),
        'ba_eeg_manager_set_channel_enabled': ([p, u16, b], None),
        'ba_eeg_manager_set_channel_gain': ([p, u16, u8], None),
        'ba_eeg_manager_set_channel_bias': ([p, u16], None),
        'ba_eeg_manager_set_impedance_mode': ([p, u8], None),
        'ba_eeg_manager_set_data_stream_rate': ([p, u8], u8),
        'ba_eeg_manager_get_device_info': ([p], C.POINTER(DeviceInfo)),
        'ba_eeg_manager_get_sample_frequency': ([p], u8),
        'ba_eeg_manager_get_channel_index': ([p, u16], z),
        'ba_eeg_manager_get_stream_channel_data_types': ([p, C.POINTER(C.POINTER(u8)), C.POINTER(z)], None),
        'ba_eeg_manager_get_battery_info': ([p], Battery),
        'ba_eeg_manager_get_annotations': ([p, C.POINTER(C.POINTER(Annotation)), C.POINTER(z)], None),
        'ba_eeg_manager_annotate': ([p, C.c_char_p], u8),
        'ba_eeg_manager_clear_annotations': ([p], None),
        'ba_eeg_manager_get_charging_settings': ([p], ChargingSettings),
        'ba_eeg_manager_set_charging_settings': ([p, ChargingSettings], b),
        'ba_eeg_manager_set_callback_chunk': ([p, ChunkCallback, p], None),
        'ba_eeg_manager_set_callback_battery': ([p, BatteryCallback, p], None),
        'ba_eeg_manager_set_callback_disconnect': ([p, VoidCallback, p], None),
        'ba_core_device_features_get': ([C.POINTER(DeviceInfo)], p),
        'ba_core_device_features_has_gyro': ([p], b), 'ba_core_device_features_has_accel': ([p], b),
        'ba_core_device_features_is_bipolar': ([p], b), 'ba_core_device_features_electrode_count': ([p], u8),
    }
    try:
        for name, (args, result) in specs.items():
            fn = getattr(lib, name); fn.argtypes, fn.restype = args, result
    except Exception: raise Failure('backend-version')
    return list(specs)


class ABI:
    def __init__(self, path, library=None):
        if sys.byteorder != 'little' or C.sizeof(C.c_size_t) != 8 or sys.platform not in ('win32', 'linux'):
            raise Failure('backend-version')
        self.directory = None
        if library is None:
            p = Path(path)
            if not p.is_absolute() or not p.is_file(): raise Failure('backend-missing')
            try:
                if sys.platform == 'win32': self.directory = os.add_dll_directory(str(p.parent))
                library = C.CDLL(str(p))
            except Exception: raise Failure('backend-missing')
        self.lib = library
        self.symbols = bind(library)
        ptr = self.lib.ba_core_get_version()
        if not ptr: raise Failure('backend-version')
        self.version = version(ptr.contents)
        if list(self.version.values()) != [3, 6, 1]: raise Failure('backend-version')

    def runtime(self):
        return {'profile': 'brainaccess-c-3.6.1', 'coreVersion': self.version,
                'sizeTBits': 64, 'byteOrder': 'little', 'platform': sys.platform,
                'vendorPythonImported': False, 'symbols': self.symbols,
                'structSizes': {k.__name__: C.sizeof(k) for k in (Version, DeviceInfo, Battery, ChargingSettings, BleDevice, Annotation, CoreConfig)}}

    def call(self, name, *args): return getattr(self.lib, 'ba_'+name)(*args)

    def checked(self, name, *args):
        status = int(self.call(name, *args))
        if status != 0: raise Failure('device', status)
        return status

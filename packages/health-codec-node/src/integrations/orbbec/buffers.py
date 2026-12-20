"""One bounded SDK capsule snapshot;never call the full-frame NumPy getter.
The callback retains its shared_ptr Frame until this synchronous bulk copy ends.
Only pinned SDK frame_data_pointer capsules are accepted,not arbitrary addresses.
"""
import ctypes as C
import platform
import sys
import sysconfig

SUPPORTED = platform.python_implementation() == 'CPython' and (3,11) <= sys.version_info[:2] <= (3,14) and sysconfig.get_config_var('Py_GIL_DISABLED') != 1
POINTER = C.PYFUNCTYPE(C.c_void_p,C.py_object,C.c_char_p)(('PyCapsule_GetPointer',C.pythonapi)) if SUPPORTED else None


def copy_frame(frame,size,maximum):
    if not SUPPORTED:raise ValueError('backend-version')
    if type(size) is not int or not 0<size<=maximum:raise ValueError('capacity')
    capsule=frame.get_data_pointer()
    pointer=POINTER(capsule,b'frame_data_pointer')
    if not pointer:raise ValueError('format')
    return C.string_at(pointer,size)

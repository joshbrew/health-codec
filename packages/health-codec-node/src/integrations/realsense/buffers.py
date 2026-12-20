"""Bounded SDK-owned buffer copy through CPython's public Py_buffer protocol.
The pinned binding exports the frame's data pointer. get_data_size covers row
padding that memoryview.tobytes() would discard. No NumPy or native compilation.
"""
import ctypes as C
import platform
import sys
import sysconfig


class Buffer(C.Structure):
    _fields_ = [('buf', C.c_void_p), ('obj', C.c_void_p), ('len', C.c_ssize_t),
                ('itemsize', C.c_ssize_t), ('readonly', C.c_int), ('ndim', C.c_int),
                ('format', C.c_char_p), ('shape', C.POINTER(C.c_ssize_t)),
                ('strides', C.POINTER(C.c_ssize_t)), ('suboffsets', C.POINTER(C.c_ssize_t)),
                ('internal', C.c_void_p)]


_SUPPORTED = platform.python_implementation() == 'CPython' and (3,11) <= sys.version_info[:2] <= (3,14) and sysconfig.get_config_var('Py_GIL_DISABLED') != 1


# Bind once to private function objects,keeping the GIL and Python exception
# checks. Other modules cannot overwrite our ctypes argument declarations.
_ACQUIRE = C.PYFUNCTYPE(C.c_int, C.py_object, C.POINTER(Buffer), C.c_int)(('PyObject_GetBuffer', C.pythonapi)) if _SUPPORTED else None
_RELEASE = C.PYFUNCTYPE(None, C.POINTER(Buffer))(('PyBuffer_Release', C.pythonapi)) if _SUPPORTED else None


def require_supported_runtime():
    if not _SUPPORTED: raise ValueError('backend-version')


def copy_frame_buffer(frame, size, maximum):
    require_supported_runtime()
    if type(size) is not int or not 0 < size <= maximum:
        raise ValueError('capacity')
    data = frame.get_data()  # SDK keep_alive owns frame until the buffer is released.
    view = Buffer()
    _ACQUIRE(data, C.byref(view), 0x11c)  # PyBUF_FULL_RO;strided read-only export.
    try:
        if not view.buf or not 1 <= view.ndim <= 3 or not 1 <= view.itemsize <= 8 or view.suboffsets:
            raise ValueError('format')
        extent = view.itemsize
        for i in range(view.ndim):
            if not view.shape or not view.strides or view.shape[i] <= 0 or view.strides[i] <= 0:
                raise ValueError('format')
            extent += (view.shape[i]-1)*view.strides[i]
        if not 0 < view.len <= size or extent > size:
            raise ValueError('format')
        return C.string_at(view.buf, size)
    finally:
        _RELEASE(C.byref(view))

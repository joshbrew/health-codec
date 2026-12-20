"""Explicit optional HDF5 child. No downloads, plugins, arbitrary commands or whole-dataset reads.
Logical values are converted by HDF5 to canonical little-endian response buffers, not file-storage bytes.
"""

import sys, os, json, struct, ctypes as C, pathlib, math, stat

os.environ["HDF5_PLUGIN_PRELOAD"] = "::"
os.environ["HDF5_PLUGIN_PATH"] = ""


def send(meta, parts=()):
    size = sum(len(p) for p in parts)
    head = json.dumps(meta, separators=(",", ":"), allow_nan=False).encode()
    sys.stdout.buffer.write(struct.pack("<II", len(head), size))
    sys.stdout.buffer.write(head)
    for part in parts:
        sys.stdout.buffer.write(part)
    sys.stdout.buffer.flush()


class Failure(Exception):
    def __init__(self, code):
        self.code = code


def fail(code):
    raise Failure(code)


def need(test, code="schema"):
    if not test:
        fail(code)


if sys.version_info < (3, 11):
    send({"type": "failed", "code": "backend"})
    sys.exit(0)

try:
    import h5py
    import numpy as np
except ImportError:
    send({"type": "failed", "code": "backend-missing"})
    sys.exit(0)


# HDF5 uses its own loaded library; never search PATH for an unrelated native ABI.
def native_library():
    base = pathlib.Path(h5py.__file__).resolve().parent
    candidates = []
    for directory in (base, base.parent / "h5py.libs", base.parent / "h5py/.libs"):
        if directory.is_dir():
            candidates += [
                p
                for p in directory.iterdir()
                if "hdf5" in p.name.lower()
                and "hl" not in p.name.lower()
                and p.suffix.lower() in (".dll", ".so", ".dylib")
                or "libhdf5-" in p.name
                and ".so" in p.name
            ]
    need(len(candidates) == 1, "backend")
    try:
        dll = C.CDLL(str(candidates[0]))
    except OSError:
        fail("backend")
    dll.H5Dread.argtypes = [C.c_int64] * 5 + [C.c_void_p]
    dll.H5Dread.restype = C.c_int
    dll.H5Iget_type.argtypes = [C.c_int64]
    dll.H5Iget_type.restype = C.c_int
    dll.H5Pset_vlen_mem_manager.argtypes = [
        C.c_int64,
        C.c_void_p,
        C.c_void_p,
        C.c_void_p,
        C.c_void_p,
    ]
    dll.H5Pset_vlen_mem_manager.restype = C.c_int
    dll.H5PLset_loading_state.argtypes = [C.c_uint]
    dll.H5PLset_loading_state.restype = C.c_int
    need(dll.H5PLset_loading_state(0) >= 0, "backend")
    state = C.c_uint(1)
    dll.H5PLget_loading_state.argtypes = [C.POINTER(C.c_uint)]
    need(dll.H5PLget_loading_state(C.byref(state)) >= 0 and state.value == 0, "backend")
    dll.H5Eset_auto2.argtypes = [C.c_int64, C.c_void_p, C.c_void_p]
    dll.H5Eset_auto2(0, None, None)
    return dll


malloc = C.pythonapi.PyMem_RawMalloc
malloc.argtypes = [C.c_size_t]
malloc.restype = C.c_void_p
free = C.pythonapi.PyMem_RawFree
free.argtypes = [C.c_void_p]
free.restype = None
ALLOC = C.CFUNCTYPE(C.c_void_p, C.c_size_t, C.c_void_p)
FREE = C.CFUNCTYPE(None, C.c_void_p, C.c_void_p)


class Budget:
    def __init__(self, limit):
        self.limit = limit
        self.live = 0
        self.peak = 0
        self.denied = False
        self.pointers = {}

        def alloc(n, _):
            try:
                n = max(1, n)
                if n > self.limit - self.live:
                    self.denied = True
                    return None
                p = malloc(n)
                if not p:
                    self.denied = True
                    return None
                self.pointers[p] = n
                self.live += n
                self.peak = max(self.peak, self.live)
                return p
            except BaseException:
                self.denied = True
                return None

        def release(p, _):
            if p in self.pointers:
                self.live -= self.pointers.pop(p)
                free(p)

        self.alloc = ALLOC(alloc)
        self.release = FREE(release)

    def close(self):
        for p in list(self.pointers):
            free(p)
        self.pointers.clear()
        self.live = 0

    def bytes(self, p, n):
        if n == 0:
            return b""
        need(bool(p) and p in self.pointers and n <= self.pointers[p], "schema")
        return C.string_at(p, n)


# Independent canonical response layouts, mirroring named fields rather than file offsets/padding.
idx = np.dtype(
    [
        (n, "<u2")
        for n in (
            "kspace_encode_step_1",
            "kspace_encode_step_2",
            "average",
            "slice",
            "contrast",
            "phase",
            "repetition",
            "set",
            "segment",
        )
    ]
    + [("user", "<u2", (8,))]
)
acq = np.dtype(
    [
        ("version", "<u2"),
        ("flags", "<u8"),
        ("measurement_uid", "<u4"),
        ("scan_counter", "<u4"),
        ("acquisition_time_stamp", "<u4"),
        ("physiology_time_stamp", "<u4", (3,)),
        ("number_of_samples", "<u2"),
        ("available_channels", "<u2"),
        ("active_channels", "<u2"),
        ("channel_mask", "<u8", (16,)),
        ("discard_pre", "<u2"),
        ("discard_post", "<u2"),
        ("center_sample", "<u2"),
        ("encoding_space_ref", "<u2"),
        ("trajectory_dimensions", "<u2"),
        ("sample_time_us", "<f4"),
    ]
    + [
        (n, "<f4", (3,))
        for n in (
            "position",
            "read_dir",
            "phase_dir",
            "slice_dir",
            "patient_table_position",
        )
    ]
    + [("idx", idx), ("user_int", "<i4", (8,)), ("user_float", "<f4", (8,))]
)
image = np.dtype(
    [
        ("version", "<u2"),
        ("data_type", "<u2"),
        ("flags", "<u8"),
        ("measurement_uid", "<u4"),
        ("matrix_size", "<u2", (3,)),
        ("field_of_view", "<f4", (3,)),
        ("channels", "<u2"),
    ]
    + [
        (n, "<f4", (3,))
        for n in (
            "position",
            "read_dir",
            "phase_dir",
            "slice_dir",
            "patient_table_position",
        )
    ]
    + [
        (n, "<u2")
        for n in ("average", "slice", "contrast", "phase", "repetition", "set")
    ]
    + [("acquisition_time_stamp", "<u4"), ("physiology_time_stamp", "<u4", (3,))]
    + [(n, "<u2") for n in ("image_type", "image_index", "image_series_index")]
    + [
        ("user_int", "<i4", (8,)),
        ("user_float", "<f4", (8,)),
        ("attribute_string_len", "<u4"),
    ]
)
wave = np.dtype(
    dict(
        names=[
            "version",
            "flags",
            "measurement_uid",
            "scan_counter",
            "time_stamp",
            "number_of_samples",
            "channels",
            "sample_time_us",
            "waveform_id",
        ],
        formats=["<u2", "<u8", "<u4", "<u4", "<u4", "<u2", "<u2", "<f4", "<u2"],
        offsets=[0, 8, 16, 20, 24, 28, 30, 32, 36],
        itemsize=40,
    )
)
need(acq.itemsize == 340 and image.itemsize == 198 and wave.itemsize == 40, "backend")


def match_dtype(actual, expected):
    actual = np.dtype(actual)
    expected = np.dtype(expected)
    if expected.names:
        need(actual.names is not None and set(actual.names) == set(expected.names))
        for n in expected.names:
            match_dtype(actual.fields[n][0], expected.fields[n][0])
    elif expected.subdtype:
        need(actual.subdtype is not None and actual.subdtype[1] == expected.subdtype[1])
        match_dtype(actual.subdtype[0], expected.subdtype[0])
    else:
        need(
            actual.kind == expected.kind
            and actual.itemsize == expected.itemsize
            and not actual.metadata
        )


class HVL(C.Structure):
    _fields_ = [("length", C.c_size_t), ("pointer", C.c_void_p)]


class Acquisition(C.Structure):
    _fields_ = [("head", C.c_ubyte * 340), ("traj", HVL), ("data", HVL)]


class Waveform(C.Structure):
    _fields_ = [("head", C.c_ubyte * 40), ("data", HVL)]


class Reader:
    def __init__(self, config):
        self.o = config
        self.dll = native_library()
        self.file = None
        self.datasets = {}
        self.series = {}
        self.arrays = {}
        self.texts = {}
        self.peak = 0
        self.entries = 0
        self.denials = 0
        path = config["path"]
        need(os.path.isabs(path) and "\0" not in path, "input")
        info = os.stat(path)
        need(
            stat.S_ISREG(info.st_mode) and info.st_size <= config["maxFileBytes"],
            "bounds",
        )
        self.file = h5py.File(
            path,
            "r",
            rdcc_nbytes=min(config["maxChunkBytes"], 8388608),
            rdcc_nslots=521,
        )
        names = self.children(self.file)
        groups = []
        for name in names:
            obj = self.child(self.file, name)
            if isinstance(obj, h5py.Group):
                groups.append(obj.name)
        selected = config.get("group")
        if selected is None:
            need(len(groups) == 1, "ambiguous-group")
            selected = groups[0]
        group = self.lookup(selected)
        need(isinstance(group, h5py.Group), "input")
        self.group = group
        manifest = {
            "format": "ismrmrd-hdf5",
            "group": group.name,
            "availableGroups": groups,
            "acquisitions": None,
            "waveforms": None,
            "images": [],
            "arrays": [],
            "texts": [],
            "unknown": [],
            "backend": {
                "python": sys.version.split()[0],
                "h5py": h5py.__version__,
                "hdf5": h5py.version.hdf5_version,
                "dynamicPlugins": False,
            },
        }
        for name in self.children(group):
            obj = self.child(group, name)
            if name in ("data", "waveforms"):
                need(isinstance(obj, h5py.Dataset) and len(obj.shape) == 1)
                self.validate_dataset(obj)
                schema = acq if name == "data" else wave
                need(
                    obj.dtype.names is not None
                    and set(obj.dtype.names)
                    == (
                        {"head", "traj", "data"} if name == "data" else {"head", "data"}
                    )
                )
                match_dtype(obj.dtype.fields["head"][0], schema)
                for field in ("traj", "data") if name == "data" else ("data",):
                    dtype = h5py.check_vlen_dtype(obj.dtype.fields[field][0])
                    need(isinstance(dtype, np.dtype))
                    match_dtype(
                        dtype, np.dtype("<u4" if name == "waveforms" else "<f4")
                    )
                self.datasets[name] = obj
                manifest["acquisitions" if name == "data" else "waveforms"] = {
                    "path": obj.name,
                    "count": obj.shape[0],
                }
            elif name in ("xml", "config", "config_file"):
                need(isinstance(obj, h5py.Dataset))
                self.text_schema(obj)
                self.texts[obj.name] = obj
                manifest["texts"].append(
                    {"path": obj.name, "role": name, "encoding": self.encoding(obj)}
                )
            elif isinstance(obj, h5py.Group):
                keys = self.children(obj)
                if set(keys) == {"header", "attributes", "data"}:
                    h = self.child(obj, "header")
                    a = self.child(obj, "attributes")
                    d = self.child(obj, "data")
                    need(all(isinstance(v, h5py.Dataset) for v in (h, a, d)))
                    for v in (h, a, d):
                        self.validate_dataset(v)
                    need(
                        len(h.shape) == 1
                        and a.shape == h.shape
                        and len(d.shape) == 5
                        and d.shape[0] == h.shape[0]
                    )
                    match_dtype(h.dtype, image)
                    self.text_schema(a, rows=True)
                    code, mt = self.numeric_type(d)
                    mt.close()
                    entry = {
                        "path": obj.name,
                        "count": h.shape[0],
                        "shape": list(d.shape[1:]),
                        "dataType": code,
                        "encoding": self.encoding(a),
                    }
                    self.series[obj.name] = (h, a, d, code)
                    manifest["images"].append(entry)
                else:
                    manifest["unknown"].append({"path": obj.name, "kind": "group"})
            elif isinstance(obj, h5py.Dataset):
                self.validate_dataset(obj)
                try:
                    code, mt = self.numeric_type(obj)
                    mt.close()
                except Failure:
                    manifest["unknown"].append({"path": obj.name, "kind": "dataset"})
                    continue
                need(len(obj.shape) >= 1)
                entry = {
                    "path": obj.name,
                    "count": obj.shape[0],
                    "shape": list(obj.shape[1:]),
                    "dataType": code,
                }
                self.arrays[obj.name] = (obj, code)
                manifest["arrays"].append(entry)
            else:
                fail("schema")
        self.manifest = manifest

    def children(self, group):
        result = []
        overflow = False

        def visit(name):
            nonlocal overflow
            if self.entries >= self.o["maxEntries"]:
                overflow = True
                return 1
            self.entries += 1
            need(len(name) <= 512, "bounds")
            result.append(name.decode("utf-8"))

        group.id.links.iterate(visit)
        need(not overflow, "bounds")
        return result

    def child(self, group, name):
        need(
            len((group.name.rstrip("/") + "/" + name).encode("utf-8")) <= 512, "bounds"
        )
        need(isinstance(group.get(name, getlink=True), h5py.HardLink), "unsupported")
        return group[name]

    def lookup(self, path):
        need(
            isinstance(path, str)
            and path.startswith("/")
            and len(path.encode()) <= 512
            and "\0" not in path
            and "\\" not in path,
            "input",
        )
        parts = path.split("/")[1:]
        need(all(p and p not in (".", "..") for p in parts), "input")
        value = self.file
        for p in parts:
            need(isinstance(value, h5py.Group), "schema")
            value = self.child(value, p)
        return value

    def validate_dataset(self, d):
        need(d.shape is not None and len(d.shape) <= self.o["maxDimensions"], "bounds")
        need(all(0 <= x <= 9007199254740991 for x in d.shape), "bounds")
        dcpl = d.id.get_create_plist()
        try:
            need(
                dcpl.get_external_count() == 0
                and dcpl.get_layout() != h5py.h5d.VIRTUAL,
                "unsupported",
            )
            for i in range(dcpl.get_nfilters()):
                need(dcpl.get_filter(i)[0] in (1, 2, 3, 4, 6), "unsupported")
        finally:
            dcpl.close()
        if d.chunks:
            need(
                math.prod(d.chunks) * d.dtype.itemsize <= self.o["maxChunkBytes"],
                "bounds",
            )

    def text_schema(self, d, rows=False):
        self.validate_dataset(d)
        need(d.shape == (1,) or d.shape == () or rows and len(d.shape) == 1)
        need(h5py.check_string_dtype(d.dtype) is not None)
        if not h5py.check_string_dtype(d.dtype).length:
            need(d.id.get_type().get_class() == h5py.h5t.STRING)
        else:
            need(d.dtype.itemsize <= self.o["maxMetadataBytes"], "bounds")

    def encoding(self, d):
        return h5py.check_string_dtype(d.dtype).encoding

    def numeric_type(self, d):
        dt = d.dtype
        mapping = {
            ("u", 2): 1,
            ("i", 2): 2,
            ("u", 4): 3,
            ("i", 4): 4,
            ("f", 4): 5,
            ("f", 8): 6,
        }
        if (dt.kind, dt.itemsize) in mapping:
            return mapping[(dt.kind, dt.itemsize)], h5py.h5t.py_create(
                dt.newbyteorder("<")
            )
        tid = d.id.get_type()
        try:
            need(
                tid.get_class() == h5py.h5t.COMPOUND and tid.get_nmembers() == 2,
                "unsupported",
            )
            names = [tid.get_member_name(i) for i in range(2)]
            need(set(names) in ({b"real", b"imag"}, {b"r", b"i"}), "unsupported")
            real = b"real" if b"real" in names else b"r"
            imag = b"imag" if b"imag" in names else b"i"
            members = {name: tid.get_member_type(names.index(name)) for name in names}
            try:
                width = members[real].get_size()
                need(
                    width in (4, 8)
                    and all(
                        t.get_class() == h5py.h5t.FLOAT and t.get_size() == width
                        for t in members.values()
                    ),
                    "unsupported",
                )
                mt = h5py.h5t.create(h5py.h5t.COMPOUND, width * 2)
                base = h5py.h5t.IEEE_F32LE if width == 4 else h5py.h5t.IEEE_F64LE
                mt.insert(real, 0, base)
                mt.insert(imag, width, base)
                return 7 if width == 4 else 8, mt
            finally:
                for t in members.values():
                    t.close()
        finally:
            tid.close()

    def selection(self, d, index, count=None):
        if d.shape == ():
            need(index == 0, "bounds")
            return d.id.get_space(), h5py.h5s.create(h5py.h5s.SCALAR)
        need(
            isinstance(index, int)
            and not isinstance(index, bool)
            and 0 <= index < d.shape[0],
            "bounds",
        )
        shape = (1,) + d.shape[1:]
        space = d.id.get_space()
        space.select_hyperslab((index,) + (0,) * (len(d.shape) - 1), shape)
        memory = h5py.h5s.create_simple(shape)
        return space, memory

    def read_native(self, d, index, mt, buffer, budget):
        need(self.dll.H5Iget_type(d.id.id) == h5py.h5i.DATASET, "backend")
        space, memory = self.selection(d, index)
        dxpl = h5py.h5p.create(h5py.h5p.DATASET_XFER)
        try:
            need(
                self.dll.H5Pset_vlen_mem_manager(
                    dxpl.id,
                    C.cast(budget.alloc, C.c_void_p),
                    None,
                    C.cast(budget.release, C.c_void_p),
                    None,
                )
                >= 0,
                "backend",
            )
            status = self.dll.H5Dread(
                d.id.id, mt.id, memory.id, space.id, dxpl.id, C.byref(buffer)
            )
            self.peak = max(self.peak, budget.peak)
            if budget.denied:
                self.denials += 1
            if status < 0:
                fail("bounds" if budget.denied else "schema")
        finally:
            dxpl.close()
            memory.close()
            space.close()

    def header(self, d, index, schema, nested=False):
        size = schema.itemsize
        buffer = (C.c_ubyte * size)()
        mt = h5py.h5t.py_create(schema)
        if nested:
            outer = h5py.h5t.create(h5py.h5t.COMPOUND, size)
            outer.insert(b"head", 0, mt)
            mt.close()
            mt = outer
        budget = Budget(0)
        try:
            self.read_native(d, index, mt, buffer, budget)
            raw = bytes(buffer)
            need(struct.unpack_from("<H", raw)[0] == 1, "version")
            return raw, np.frombuffer(raw, dtype=schema)[0]
        finally:
            mt.close()
            budget.close()

    def read_text(self, d, index=0):
        self.text_schema(d, rows=True)
        tid = d.id.get_type()
        budget = Budget(self.o["maxMetadataBytes"] + 1)
        try:
            if tid.is_variable_str():
                buffer = C.c_void_p()
                self.read_native(d, index, tid, buffer, budget)
                p = buffer.value
                if not p:
                    return b""
                data = budget.bytes(p, budget.pointers.get(p, 0))
                end = data.find(b"\0")
                need(end >= 0, "schema")
                need(end <= self.o["maxMetadataBytes"], "bounds")
                return data[:end]
            buffer = (C.c_ubyte * tid.get_size())()
            self.read_native(d, index, tid, buffer, budget)
            return bytes(buffer)  # Fixed string padding is retained.
        finally:
            tid.close()
            budget.close()

    def compound(self, kind, index):
        d = self.datasets.get("data" if kind == "acquisition" else "waveforms")
        need(d is not None, "input")
        schema = acq if kind == "acquisition" else wave
        head, fields = self.header(d, index, schema, True)
        samples = int(fields["number_of_samples"])
        channels = int(
            fields["active_channels" if kind == "acquisition" else "channels"]
        )
        trajectory = (
            int(fields["trajectory_dimensions"]) if kind == "acquisition" else 0
        )
        dataBytes = samples * channels * (8 if kind == "acquisition" else 4)
        trajBytes = samples * trajectory * 4
        need(dataBytes + trajBytes <= self.o["maxReadBytes"], "bounds")
        if kind == "acquisition":
            need(not int(fields["flags"]) & (15 << 52), "unsupported")
        cls = Acquisition if kind == "acquisition" else Waveform
        buffer = cls()
        mt = h5py.h5t.create(h5py.h5t.COMPOUND, C.sizeof(cls))
        ht = h5py.h5t.py_create(schema)
        mt.insert(b"head", cls.head.offset, ht)
        ht.close()
        vtype = h5py.h5t.vlen_create(
            h5py.h5t.IEEE_F32LE if kind == "acquisition" else h5py.h5t.STD_U32LE
        )
        mt.insert(b"data", cls.data.offset, vtype)
        if kind == "acquisition":
            mt.insert(b"traj", cls.traj.offset, vtype)
        vtype.close()
        budget = Budget(self.o["maxReadBytes"])
        try:
            self.read_native(d, index, mt, buffer, budget)
            need(bytes(buffer.head) == head, "schema")
            need(buffer.data.length * 4 == dataBytes)
            data = budget.bytes(buffer.data.pointer, dataBytes)
            parts = [head]
            if kind == "acquisition":
                need(buffer.traj.length * 4 == trajBytes)
                parts.append(budget.bytes(buffer.traj.pointer, trajBytes))
            parts.append(data)
            return {
                "kind": kind,
                "path": d.name,
                "index": index,
                "partLengths": [len(p) for p in parts],
            }, parts
        finally:
            mt.close()
            budget.close()

    def numeric(self, d, index, code):
        width = {1: 2, 2: 2, 3: 4, 4: 4, 5: 4, 6: 8, 7: 8, 8: 16}[code]
        n = math.prod(d.shape[1:]) * width
        need(n <= self.o["maxReadBytes"], "bounds")
        actual, mt = self.numeric_type(d)
        need(actual == code)
        budget = Budget(0)
        buffer = (C.c_ubyte * n)()
        try:
            self.read_native(d, index, mt, buffer, budget)
            return bytes(buffer)
        finally:
            mt.close()
            budget.close()

    def perform(self, request):
        method = request.get("method")
        index = request.get("index", 0)
        need(
            isinstance(index, int)
            and not isinstance(index, bool)
            and 0 <= index <= 9007199254740991,
            "input",
        )
        if method == "readAcquisition":
            return self.compound("acquisition", index)
        if method == "readWaveform":
            return self.compound("waveform", index)
        if method in ("readAcquisitionHeader", "readWaveformHeader", "readImageHeader"):
            if method == "readImageHeader":
                path = request.get("path")
                need(path in self.series, "input")
                d = self.series[path][0]
                schema = image
                kind = "image-header"
                nested = False
            else:
                key = "data" if method == "readAcquisitionHeader" else "waveforms"
                d = self.datasets.get(key)
                need(d is not None, "input")
                schema = acq if key == "data" else wave
                kind = "acquisition-header" if key == "data" else "waveform-header"
                nested = True
            raw, _ = self.header(d, index, schema, nested)
            return {
                "kind": kind,
                "path": d.name,
                "index": index,
                "partLengths": [len(raw)],
            }, [raw]
        path = request.get("path")
        if method == "readText":
            need(path in self.texts, "input")
            data = self.read_text(self.texts[path])
            return {
                "kind": "text",
                "path": path,
                "index": 0,
                "encoding": self.encoding(self.texts[path]),
                "partLengths": [len(data)],
            }, [data]
        if method == "readImage":
            need(path in self.series, "input")
            h, a, d, code = self.series[path]
            head, fields = self.header(h, index, image)
            expected = [
                int(fields["channels"]),
                int(fields["matrix_size"][2]),
                int(fields["matrix_size"][1]),
                int(fields["matrix_size"][0]),
            ]
            need(list(d.shape[1:]) == expected and int(fields["data_type"]) == code)
            attrs = self.read_text(a, index)
            need(len(attrs) == int(fields["attribute_string_len"]))
            data = self.numeric(d, index, code)
            parts = [head, attrs, data]
            return {
                "kind": "image",
                "path": path,
                "index": index,
                "dataType": code,
                "shape": expected,
                "partLengths": [len(p) for p in parts],
            }, parts
        if method == "readArray":
            need(path in self.arrays, "input")
            d, code = self.arrays[path]
            data = self.numeric(d, index, code)
            return {
                "kind": "array",
                "path": path,
                "index": index,
                "dataType": code,
                "shape": list(d.shape[1:]),
                "partLengths": [len(data)],
            }, [data]
        if method == "stats":
            return {
                "kind": "stats",
                "peakVlenBytes": self.peak,
                "deniedVlenAllocations": self.denials,
                "partLengths": [],
            }, []
        fail("input")

    def close(self):
        if self.file is not None:
            self.file.close()
            self.file = None


reader = None
try:
    line = sys.stdin.buffer.readline(16385)
    need(len(line) <= 16384 and line.endswith(b"\n"), "input")
    config = json.loads(line)
    reader = Reader(config)
    send({"type": "ready", "manifest": reader.manifest})
    while True:
        line = sys.stdin.buffer.readline(16385)
        if not line:
            break
        need(len(line) <= 16384 and line.endswith(b"\n"), "input")
        request = json.loads(line)
        request_id = request.get("id")
        try:
            if request.get("method") == "close":
                send(
                    {
                        "type": "reply",
                        "id": request_id,
                        "value": {"kind": "closed", "partLengths": []},
                    }
                )
                break
            meta, parts = reader.perform(request)
            send({"type": "reply", "id": request_id, "value": meta}, parts)
        except Failure as e:
            send({"type": "reply", "id": request_id, "code": e.code})
        except Exception:
            send({"type": "reply", "id": request_id, "code": "io"})
except Failure as e:
    send({"type": "failed", "code": e.code})
except OSError:
    send({"type": "failed", "code": "io"})
except Exception:
    send({"type": "failed", "code": "backend" if reader is None else "io"})
finally:
    if reader is not None:
        reader.close()

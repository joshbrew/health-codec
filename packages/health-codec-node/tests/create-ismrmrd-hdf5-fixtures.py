"""Synthetic independent HDF5 writer using h5py/NumPy and prior stdlib wire vectors.
This never imports the production bridge or an ismrmrd runtime.
"""

import pathlib, json, base64, sys, struct
import h5py, numpy as np

target = pathlib.Path(sys.argv[1])
target.mkdir(parents=True, exist_ok=True)
vectors = json.loads(
    (
        pathlib.Path(__file__).parents[2]
        / "health-codec/tests/fixtures/ismrmrd-vectors.json"
    ).read_text()
)["vectors"]


def packet(kind, code=None):
    return next(
        base64.b64decode(v["wire"])
        for v in vectors
        if v["little"]
        and v["kind"] == kind
        and (code is None or v.get("datatype") == code)
    )


counter = np.dtype(
    [
        (x, "<u2")
        for x in (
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
    + [("user", "<u2", 8)]
)
acq = np.dtype(
    [
        ("version", "<u2"),
        ("flags", "<u8"),
        ("measurement_uid", "<u4"),
        ("scan_counter", "<u4"),
        ("acquisition_time_stamp", "<u4"),
        ("physiology_time_stamp", "<u4", 3),
        ("number_of_samples", "<u2"),
        ("available_channels", "<u2"),
        ("active_channels", "<u2"),
        ("channel_mask", "<u8", 16),
        ("discard_pre", "<u2"),
        ("discard_post", "<u2"),
        ("center_sample", "<u2"),
        ("encoding_space_ref", "<u2"),
        ("trajectory_dimensions", "<u2"),
        ("sample_time_us", "<f4"),
    ]
    + [
        (x, "<f4", 3)
        for x in (
            "position",
            "read_dir",
            "phase_dir",
            "slice_dir",
            "patient_table_position",
        )
    ]
    + [("idx", counter), ("user_int", "<i4", 8), ("user_float", "<f4", 8)]
)
image = np.dtype(
    [
        ("version", "<u2"),
        ("data_type", "<u2"),
        ("flags", "<u8"),
        ("measurement_uid", "<u4"),
        ("matrix_size", "<u2", 3),
        ("field_of_view", "<f4", 3),
        ("channels", "<u2"),
    ]
    + [
        (x, "<f4", 3)
        for x in (
            "position",
            "read_dir",
            "phase_dir",
            "slice_dir",
            "patient_table_position",
        )
    ]
    + [
        (x, "<u2")
        for x in ("average", "slice", "contrast", "phase", "repetition", "set")
    ]
    + [("acquisition_time_stamp", "<u4"), ("physiology_time_stamp", "<u4", 3)]
    + [(x, "<u2") for x in ("image_type", "image_index", "image_series_index")]
    + [
        ("user_int", "<i4", 8),
        ("user_float", "<f4", 8),
        ("attribute_string_len", "<u4"),
    ]
)
wave = np.dtype(
    [
        ("version", "<u2"),
        ("flags", "<u8"),
        ("measurement_uid", "<u4"),
        ("scan_counter", "<u4"),
        ("time_stamp", "<u4"),
        ("number_of_samples", "<u2"),
        ("channels", "<u2"),
        ("sample_time_us", "<f4"),
        ("waveform_id", "<u2"),
    ],
    align=True,
)
assert (acq.itemsize, image.itemsize, wave.itemsize) == (340, 198, 40)


def make(name, endian="<", variant=None):
    with h5py.File(target / name, "w") as f:
        g = f.create_group("dataset")
        g.create_dataset("xml", (1,), dtype=h5py.string_dtype("utf-8"))[0] = (
            "<ismrmrdHeader>synthetic λ</ismrmrdHeader>"
            if variant != "large-text"
            else "x" * 4096
        )
        g.create_dataset(
            "config_file", data=np.array([b"../never-open-this.xml"], dtype="S32")
        )
        a_dt = acq.newbyteorder(endian)
        w_dt = wave.newbyteorder(endian)
        dtype = np.dtype(
            [
                ("head", a_dt),
                ("traj", h5py.vlen_dtype(np.dtype(endian + "f4"))),
                ("data", h5py.vlen_dtype(np.dtype(endian + "f4"))),
            ]
        )
        entries = np.empty(3, dtype=dtype)
        for i, v in enumerate(
            [v for v in vectors if v["kind"] == "acquisition" and v["little"]]
        ):
            b = base64.b64decode(v["wire"])
            head = np.frombuffer(b[2:342], dtype=acq)[0]
            entries["head"][i] = head
            n = int(head["trajectory_dimensions"]) * int(head["number_of_samples"])
            entries["traj"][i] = np.frombuffer(
                b[342 : 342 + n * 4], dtype="<f4"
            ).astype(endian + "f4")
            entries["data"][i] = np.frombuffer(b[342 + n * 4 :], dtype="<f4").astype(
                endian + "f4"
            )
        if variant == "vlen-large":
            entries["data"][0] = np.arange(4096, dtype=np.float32)
        if variant == "vlen-short":
            entries["data"][0] = np.arange(2, dtype=np.float32)
        if variant == "version":
            entries["head"]["version"][0] = 2
        if variant == "compressed":
            entries["head"]["flags"][0] = 1 << 52
        g.create_dataset("data", data=entries)
        wd = np.empty(
            2,
            dtype=np.dtype(
                [("head", w_dt), ("data", h5py.vlen_dtype(np.dtype(endian + "u4")))]
            ),
        )
        wb = packet("waveform")
        wd["head"][:] = np.frombuffer(wb[2:42], dtype=wave)[0]
        for i in range(2):
            wd["data"][i] = np.frombuffer(wb[42:], dtype="<u4").astype(endian + "u4")
        g.create_dataset("waveforms", data=wd)
        for code in range(1, 9):
            b = packet("image", code)
            head = np.frombuffer(b[2:200], dtype=image)[0]
            length = struct.unpack_from("<Q", b, 200)[0]
            attrs = b[208 : 208 + length]
            pixels = b[208 + length :]
            sg = g.create_group("image_" + str(code))
            headers = np.zeros(2, dtype=image.newbyteorder(endian))
            headers[:] = head
            sg.create_dataset("header", data=headers)
            sg.create_dataset("attributes", (2,), dtype=h5py.string_dtype("utf-8"))[
                :
            ] = [attrs.decode(), attrs.decode()]
            fmt = {
                1: "u2",
                2: "i2",
                3: "u4",
                4: "i4",
                5: "f4",
                6: "f8",
                7: None,
                8: None,
            }[code]
            logical = (
                np.dtype("<" + fmt)
                if fmt
                else np.dtype(
                    [
                        ("real", "<f4" if code == 7 else "<f8"),
                        ("imag", "<f4" if code == 7 else "<f8"),
                    ]
                )
            )
            dtype = logical.newbyteorder(endian)
            row = (
                np.frombuffer(pixels, dtype=logical).reshape((2, 1, 1, 3)).astype(dtype)
            )
            data = np.stack([row, row])
            sg.create_dataset("data", data=data, compression="gzip", shuffle=True)
        g.create_dataset(
            "array_extra",
            data=np.arange(12, dtype=np.float64).reshape(2, 2, 3).astype(endian + "f8"),
        )
        g.create_dataset(
            "array_scalar", data=np.array([3.25, 4.5], dtype=endian + "f4")
        )
        if variant == "ambiguous":
            f.create_group("second")
        if variant == "soft":
            g["linked"] = h5py.SoftLink("/dataset/data")
        if variant == "external":
            g["linked"] = h5py.ExternalLink("never-open-external.h5", "/secret")
        if variant == "raw-external":
            g.create_dataset(
                "external_raw",
                (1,),
                dtype="f4",
                external=[("never-open-external.bin", 0, h5py.h5f.UNLIMITED)],
            )
        if variant == "virtual":
            g.create_virtual_dataset(
                "virtual", h5py.VirtualLayout(shape=(1,), dtype="f4")
            )
        if variant == "image-shape":
            g["image_1/header"][0] = np.frombuffer(
                packet("image", 2)[2:200], dtype=image
            )[0]
        if variant == "large-array":
            g.create_dataset("large_array", shape=(1, 4194304), dtype="f4", fillvalue=0)


for name, endian, var in [("little.h5", "<", None), ("big.h5", ">", None)] + [
    (n + ".h5", "<", n)
    for n in (
        "vlen-large",
        "vlen-short",
        "large-text",
        "version",
        "compressed",
        "ambiguous",
        "soft",
        "external",
        "raw-external",
        "virtual",
        "image-shape",
        "large-array",
    )
]:
    make(name, endian, var)
print(
    json.dumps(
        {
            "files": len(list(target.glob("*.h5"))),
            "h5py": h5py.__version__,
            "hdf5": h5py.version.hdf5_version,
        }
    )
)

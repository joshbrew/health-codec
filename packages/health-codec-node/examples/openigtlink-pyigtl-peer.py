"""Send finite synthetic packets made by pyigtl over IPv4 loopback."""

from importlib.metadata import version
import socket

import numpy as np
from pyigtl import ImageMessage, StringMessage, TransformMessage


def main():
    stamp = 1_760_000_000.25
    image = ImageMessage(
        image=np.arange(12, dtype=np.uint8).reshape(1, 3, 4),
        timestamp=stamp,
        device_name="synthetic-frame",
        world_coordinate_system="ras",
    )
    geometry = np.diag([2, 3, 4, 1])
    geometry[:3, 3] = [10, 20, 30]
    volume = ImageMessage(
        image=(np.arange(24, dtype=np.int16) - 12).reshape(2, 3, 4),
        ijk_to_world_matrix=geometry,
        timestamp=stamp,
        device_name="synthetic-volume",
        world_coordinate_system="lps",
    )
    volume.header_version = 2
    volume.message_id = 42
    volume.metadata = {"source": "synthetic", "label": "voxel volume"}

    pose = np.eye(4)
    pose[:3, 3] = [-2, 3.5, 7]
    transform = TransformMessage(
        matrix=pose, timestamp=stamp, device_name="synthetic-pose"
    )
    opaque = StringMessage(
        string="fixture", timestamp=stamp, device_name="synthetic-note"
    )
    packets = b"".join(packet.pack() for packet in (image, volume, transform, opaque))

    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as server:
        server.bind(("127.0.0.1", 0))
        server.listen(1)
        server.settimeout(10)
        print(f"IGTL_PREFLIGHT {server.getsockname()[1]} {version('pyigtl')}", flush=True)
        connection, _ = server.accept()
        with connection:
            connection.settimeout(5)
            connection.sendall(packets)
            connection.shutdown(socket.SHUT_WR)


if __name__ == "__main__":
    main()

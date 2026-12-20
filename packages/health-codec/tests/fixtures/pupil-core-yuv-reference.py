"""Original planar YCbCr fixtures. Python stdlib/Fraction only;no vendor code,images or runtime.
TurboJPEG source defines plane geometry/alignment. Independent exact BT.601 equations define display reference.
"""
from fractions import Fraction as F
import json
from pathlib import Path

FACTORS = {'444': (1, 1), '422': (2, 1), '420': (2, 2),
           'gray': (1, 1), '440': (1, 2), '411': (4, 1)}
DIMS = [(1, 1), (3, 3), (5, 2), (8, 3), (35, 35), (4, 4), (256, 1)]


def up(n, multiple):
    return ((n + multiple - 1) // multiple) * multiple


def value(channel, x, y):
    return [(x * 29 + y * 13 + 17) % 256,
            (x * 71 + y * 19 + 3) % 256,
            (x * 43 + y * 67 + 251) % 256][channel]


def byte(n):
    return max(0, min(255, (n + F(1, 2)).numerator // (n + F(1, 2)).denominator))


images = []
for subsampling, (sx, sy) in FACTORS.items():
    for width, height in DIMS:
        yw, yh = up(width, sx), up(height, sy)
        geometry = [(yw, yh, width, height)]
        if subsampling != 'gray':
            geometry.extend([(yw // sx, yh // sy, up(width, sx) // sx,
                              up(height, sy) // sy)] * 2)
        data, planes = [], []
        for channel, (cw, ch, vw, vh) in enumerate(geometry):
            stride = up(cw, 4)
            plane = [229] * (stride * ch)  # visible code must never read padding
            for row in range(vh):
                for col in range(vw):
                    plane[row * stride + col] = value(channel, col, row)
            planes.append(dict(channel=['y', 'cb', 'cr'][channel], offset=len(data),
                               stride=stride, width=vw, height=vh, codedWidth=cw, codedHeight=ch))
            data.extend(plane)
        rgba = []
        for row in range(height):
            for col in range(width):
                y = value(0, col, row)
                u = 0 if subsampling == 'gray' else value(1, col // sx, row // sy) - 128
                v = 0 if subsampling == 'gray' else value(2, col // sx, row // sy) - 128
                rgba.extend([byte(y + F(1402, 1000) * v),
                             byte(y - F(202008, 587000) * u - F(419198, 587000) * v),
                             byte(y + F(1772, 1000) * u), 255])
        images.append(dict(name=f'{subsampling}-{width}x{height}', subsampling=subsampling,
                           width=width, height=height, planes=planes, bytes=data, rgba=rgba))

output = dict(schemaVersion=1, generator='Original Python stdlib/Fraction',
              layout='TurboJPEG contiguous Y/Cb/Cr,4-byte row alignment,subsampling-rounded luma',
              reference='Exact full-range JPEG/BT.601 coefficients,nearest chroma,round-half-up and saturate',
              paddingByte=229, images=images)
Path(__file__).with_suffix('.json').write_text(json.dumps(output, separators=(',', ':')) + '\n', encoding='utf8')
print(json.dumps(dict(images=len(images), pixels=sum(i['width'] * i['height'] for i in images))))

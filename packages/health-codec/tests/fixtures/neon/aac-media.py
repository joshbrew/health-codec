"""Explicit development-only AAC reference generator. Install pinned PyAV18.1.0
outside packages,then pass --pyav-path. No SDK/library code is copied into the fixture.
The original signal is synthetic;encoded bytes/decoder metadata are the oracle.
"""
import argparse
import hashlib
import json
import math
import struct
import sys
from fractions import Fraction
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('--pyav-path', required=True)
args = parser.parse_args()
sys.path.insert(0, str(Path(args.pyav_path).resolve()))
import av

assert av.__version__ == '18.1.0'
ctx = av.CodecContext.create('aac', 'w')
ctx.sample_rate = 8000
ctx.layout = 'mono'
ctx.format = 'fltp'
ctx.bit_rate = 32000
ctx.time_base = Fraction(1, 8000)
ctx.open()
encoded = []
for n in range(8):
    frame = av.AudioFrame(format='fltp', layout='mono', samples=1024)
    frame.sample_rate = 8000
    frame.time_base = Fraction(1, 8000)
    frame.pts = n*1024
    samples = [0.25*math.sin(2*math.pi*440*(n*1024+i)/8000) for i in range(1024)]
    frame.planes[0].update(struct.pack('<1024f', *samples))
    encoded += list(ctx.encode(frame))
encoded += list(ctx.encode(None))
description = bytes(ctx.extradata)
assert len(encoded) >= 4
decoder = av.CodecContext.create('aac', 'r')
decoder.extradata = description
decoded = []
for p in encoded:
    decoded += decoder.decode(av.Packet(bytes(p)))
decoded += decoder.decode(None)
pcm = b''.join(bytes(f.planes[0])[:f.samples*4] for f in decoded)
assert all(math.isfinite(v[0]) for v in struct.iter_unpack('<f', pcm))
out = {'provenance': 'Original synthetic440Hz tone;explicit PyAV/FFmpeg AAC-LC encode/decode;not a physical microphone.',
       'pyavVersion': av.__version__, 'libraries': av.library_versions,
       'sampleRate': 8000, 'channels': 1, 'frameSamples': 1024,
       'description': list(description), 'frames': [list(bytes(p)) for p in encoded],
       'encoderTimestamps': [p.pts for p in encoded], 'timeBase': '1/8000',
       'decodedFrames': len(decoded), 'decodedSamples': sum(f.samples for f in decoded),
       'referencePcmSha256': hashlib.sha256(pcm).hexdigest(),
       'referencePcmScope': 'Raw native PyAV float32 planes,not a cross-backend bit-exactness promise',
       'productionDependency': False}
Path(__file__).with_suffix('.json').write_text(json.dumps(out, indent=2)+'\n', encoding='utf-8')
print(json.dumps({'asc': description.hex(), 'encoded': len(encoded),
                  'decoded': len(decoded), 'samples': out['decodedSamples']}))

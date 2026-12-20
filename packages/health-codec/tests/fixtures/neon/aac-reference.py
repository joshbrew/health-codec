"""Original stdlib-only RFC3640/ASC boundary vectors. Payload bytes are synthetic,
not entropy-coded AAC; actual codec acceptance is tested separately in a browser.
"""
import json
import struct
from pathlib import Path


def asc(rate_index=11, channels=1, short=False, explicit=0, object_type=2,
        core=False, extension=False):
    bits = f'{object_type:05b}{rate_index:04b}'
    if rate_index == 15:
        bits += f'{explicit:024b}'
    bits += f'{channels:04b}{int(short):01b}{int(core):01b}{int(extension):01b}'
    bits += '0' * (-len(bits) % 8)
    return [int(bits[i:i+8], 2) for i in range(0, len(bits), 8)]


def payload(frames, declared=None, indices=None):
    sizes = declared or [len(frame) for frame in frames]
    words = b''.join(struct.pack('!H', (size << 3) | index)
                     for size, index in zip(sizes, indices or [0]*len(sizes)))
    return struct.pack('!H', len(words)*8) + words + b''.join(bytes(f) for f in frames)


def packet(payload_bytes, sequence, timestamp=0xfffffc00, marker=True):
    return list(struct.pack('!BBHII', 0x80, 97 | (0x80 if marker else 0),
                            sequence & 0xffff, timestamp, 42) + bytes(payload_bytes))


frames = [[(i*7+3) % 256 for i in range(31)], [0, 7, 255, 24, 0, 128]]
vectors = [{'name': 'single', 'packets': [packet(payload(frames[:1]), 65534)],
            'frames': frames[:1]},
           {'name': 'aggregate', 'packets': [packet(payload(frames), 65534)],
            'frames': frames}]
for cut in range(1, len(frames[0])):
    packets = [packet(payload([frames[0][:cut]], [len(frames[0])]), 65535, marker=False),
               packet(payload([frames[0][cut:]], [len(frames[0])]), 0)]
    vectors.append({'name': f'cut-{cut}', 'packets': packets, 'frames': frames[:1]})
vectors.append({'name': 'one-byte-fragments', 'packets': [
    packet(payload([[v]], [len(frames[0])]), 65534+i, marker=i == len(frames[0])-1)
    for i, v in enumerate(frames[0])], 'frames': frames[:1]})
configs = [{'name': f'rate-{rate}-channels-{channels}',
            'description': asc(index, channels), 'rate': rate,
            'channels': 8 if channels == 7 else channels, 'samples': 1024}
           for index, rate in enumerate([96000, 88200, 64000, 48000, 44100, 32000,
                                          24000, 22050, 16000, 12000, 11025, 8000, 7350])
           for channels in range(1, 8)]
configs += [{'name': 'short-frame', 'description': asc(short=True), 'rate': 8000,
             'channels': 1, 'samples': 960},
            {'name': 'explicit-frequency', 'description': asc(15, explicit=12345),
             'rate': 12345, 'channels': 1, 'samples': 1024}]
out = {'provenance': 'Original stdlib struct/bit writer;RFC3640AAC-hbr and AAC-LC ASC. Not real encoded media.',
       'configs': configs, 'vectors': vectors, 'frames': frames,
       'mono8000': asc(), 'stereo44100': asc(4, 2), 'surround48000': asc(3, 6),
       'short': asc(short=True), 'explicit': asc(15, explicit=12345),
       'unsupported': {'he': asc(object_type=5), 'pce': asc(channels=0),
                       'core': asc(core=True), 'extension': asc(extension=True)},
       'interleavePayload': list(payload(frames, indices=[0, 1]))}
Path(__file__).with_suffix('.json').write_text(json.dumps(out, indent=2)+'\n', encoding='utf-8')

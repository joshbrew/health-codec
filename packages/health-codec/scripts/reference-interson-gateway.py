"""Independent stdlib header-v2 IMAGE/metadata fixtures. Never runs a vendor SDK."""
import array, hashlib, json, re, struct, sys
from pathlib import Path

base = Path(sys.argv[1])
manifest = json.loads(Path(sys.argv[2]).read_text(encoding='utf8'))
for path, pin in manifest['files'].items():
    assert hashlib.sha256((base / path).read_bytes()).hexdigest() == pin['sha256']
server = (base / 'IntersonArraySDKCxx/openigtlink/IntersonArrayServerRF.cxx').read_text()
keys = re.findall(r'SetMetaDataElement\("([^"]+)"', server)
assert len(keys) == 9 and 'Timestamp seconds' in keys and 'Timestamp nseconds' in keys
assert 'SetHeaderVersion(IGTL_HEADER_VERSION_2)' in server
assert 'SetDeviceName("IntersonRF")' in server
assert 'TYPE_INT16' in server

# ECMA-182, network order; original table generation independent of JS codec.
table = []
mask = (1 << 64) - 1
for byte in range(256):
    n = byte << 56
    for _ in range(8):
        n = ((n << 1) ^ (0x42F0E1EBA9EA3693 if n & (1 << 63) else 0)) & mask
    table.append(n)
def crc64(data):
    n = 0
    for byte in data:
        n = ((n << 8) & mask) ^ table[(n >> 56) ^ byte]
    return n
assert crc64(b'123456789') == 0x6c40df5f0b497347

rows = []
for index, (fmt, c) in enumerate(manifest['contracts'].items()):
    count = c['lines'] * c['samplesPerLine']
    seed = 391 + index
    words = array.array('h', (((i * 103 + seed) & 65535) - 32768 for i in range(count)))
    little = index == 0
    if (sys.byteorder == 'little') != little:
        words.byteswap()
    pixels = words.tobytes()
    # Non-unit axes and source coordinates are data, not calibrated geometry.
    matrix = [0.125, 0, 0, 0, -0.5, 0, 0, 0, 1.25, 11, -22, 33]
    content = struct.pack('>HBBBB3H12f3H3H', 1, 1, 4, 2 if little else 1, 2,
                          2048, c['lines'], 1, *matrix, 0, 0, 0, 2048, c['lines'], 1) + pixels
    values = [b'7.500000', b'30.000000', b'0', b'1540.000000', b'20.000000', b'0', b'RF', b'0', b'0']
    entries = [(k.encode('ascii'), 3, v) for k, v in zip(keys, values)]
    entries += [(b'Timestamp seconds', 65000, bytes([255, 0, 128])), (b'Unknown', 65001, b'\0\xff')]
    mh = struct.pack('>H', len(entries)) + b''.join(struct.pack('>HHI', len(k), e, len(v)) for k, e, v in entries)
    md = b''.join(k + v for k, _, v in entries)
    ext = struct.pack('>HHII', 16, len(mh), len(md), 0xffffffff) + bytes([0xde, 0xad, 0xbe, 0xef])
    body = ext + content + mh + md
    clock = 0xffffffffffffffff
    wire = struct.pack('>H12s20sQQQ', 2, b'IMAGE', b'IntersonRF', clock, len(body), crc64(body)) + body
    name = fmt + '.header2.synthetic.bin'
    (base / name).write_bytes(wire)
    rows.append({'format': fmt, 'path': name, 'count': count, 'seed': seed,
                 'endian': 'little' if little else 'big', 'wireSha256': hashlib.sha256(wire).hexdigest(),
                 'pixelSha256': hashlib.sha256(pixels).hexdigest(), 'clock': str(clock),
                 'matrix': matrix, 'metadata': [{'key': k.decode('ascii'), 'encoding': e, 'bytes': list(v)} for k, e, v in entries]})
proof = {'independentStdlib': True, 'sourceHashesChecked': len(manifest['files']),
         'vendorCodeExecuted': False, 'frames': rows}
(base / 'gateway-vectors.json').write_text(json.dumps(proof, indent=2) + '\n', encoding='utf8')
print(json.dumps({'independentStdlib': True, 'sourceHashesChecked': len(manifest['files']), 'frames': len(rows), 'samples': sum(r['count'] for r in rows)}))

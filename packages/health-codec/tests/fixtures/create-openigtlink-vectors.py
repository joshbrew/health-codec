"""Independent builtin-only Python wire fixtures; not a health-codec implementation/runtime dependency."""
import base64, json, struct
from pathlib import Path

def crc64(data):
    value = 0
    for byte in data:
        value ^= byte << 56
        for _ in range(8):
            value = ((value << 1) ^ (0x42F0E1EBA9EA3693 if value & (1 << 63) else 0)) & ((1 << 64) - 1)
    return value

def pack(kind, content, version=1, metadata=None):
    if version == 2:
        entries = metadata if metadata is not None else [(b"image_type", 3, b"BMODE"), (b"image_type", 65000, bytes([255, 0]))]
        mh = struct.pack(">H", len(entries)) + b"".join(struct.pack(">HHI", len(k), encoding, len(v)) for k, encoding, v in entries)
        md = b"".join(k + v for k, _, v in entries)
        content = struct.pack(">HHII", 16, len(mh), len(md), 0x12345678) + bytes([0xde, 0xad, 0xbe, 0xef]) + content + mh + md
    return struct.pack(">H12s20sIIIIQ", version, kind.encode(), b"SyntheticOnly", 1700000000, 0x80000001, 0, len(content), crc64(content)) + content

def image(scalar, endian):
    types = {2:("b",[-128,127,0,-1]),3:("B",[0,255,1,128]),4:("h",[-32768,32767,0,-1]),5:("H",[0,65535,1,32768]),6:("i",[-2147483648,2147483647,0,-1]),7:("I",[0,4294967295,1,2147483648]),10:("f",[1.25,-2.5,0,3.75]),11:("d",[0.123456789012345,-2.5,0,3.75])}
    code, values = types[scalar]
    matrix = [0.5,0,0,0,0.75,0,0,0,1.25,10,20,30]
    header = struct.pack(">HBBBB3H12f3H3H", 1, 1, scalar, endian, 2, 4, 3, 2, *matrix, 1, 1, 0, 2, 2, 1)
    return header + struct.pack((">" if endian == 1 else "<") + code * len(values), *values), values

vectors=[]
for scalar in [2,3,4,5,6,7,10,11]:
    for endian in [1,2]:
        for version in [1,2]:
            content, values = image(scalar,endian)
            vectors.append({"kind":"image","scalar":scalar,"endian":endian,"version":version,"expected":values,"wire":base64.b64encode(pack("IMAGE",content,version)).decode()})
for version in [1,2]:
    matrix=[1,0,0,0,1,0,0,0,1,10,-20,30]
    vectors.append({"kind":"transform","version":version,"expected":matrix,"wire":base64.b64encode(pack("TRANSFORM",struct.pack(">12f",*matrix),version)).decode()})
vectors.append({"kind":"unknown","version":2,"wire":base64.b64encode(pack("CUSTOM",bytes([0,255,1,128]),2)).decode()})
vectors.append({"kind":"empty","version":1,"wire":base64.b64encode(pack("GET_IMAGE",b"",1)).decode()})
vectors.append({"kind":"large-metadata","version":2,"wire":base64.b64encode(pack("CUSTOM",b"",2,[(b"large",65000,bytes((i&255) for i in range(70000)))])).decode()})
random_bytes=bytes(((i*73+11)&255) for i in range(65536))
result={"generator":"Python stdlib struct + independent bit-at-a-time ECMA-182","crcCheck":"6c40df5f0b497347","patternCrc":format(crc64(random_bytes),"016x"),"vectors":vectors}
path=Path(__file__).with_name("openigtlink-vectors.json")
path.write_text(json.dumps(result,indent=2)+"\n",encoding="utf8")
print(json.dumps({"vectors":len(vectors),"crc":format(crc64(b"123456789"),"016x"),"output":str(path)}))

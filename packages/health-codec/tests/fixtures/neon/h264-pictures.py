"""Original stdlib-only ITU H264 header vectors. Slices contain header prefixes,
not entropy-coded images; real encoder/pixel acceptance is a separate browser proof.
No vendor media or specification text is redistributed.
"""
import json
from pathlib import Path


class Writer:
    def __init__(self):
        self.bits = ''

    def u(self, value, size):
        assert 0 <= value < 2**size
        self.bits += format(value, f'0{size}b')

    def ue(self, value):
        text = bin(value + 1)[2:]
        self.bits += '0' * (len(text) - 1) + text

    def se(self, value):
        self.ue(-2 * value if value <= 0 else 2 * value - 1)

    def nal(self, header):
        self.bits += '1'
        self.bits += '0' * (-len(self.bits) % 8)
        body = bytes(int(self.bits[i:i+8], 2) for i in range(0, len(self.bits), 8))
        out = [header]
        zeros = 0
        for byte in body:
            if zeros == 2 and byte <= 3:
                out.append(3)
                zeros = 0
            out.append(byte)
            zeros = zeros + 1 if byte == 0 else 0
        return out


def sps(profile=66, poc=0, sequence_id=0, scaling=False, interlace=False,
        chroma=1, depth=0, crop=(0, 2, 0, 1), always_zero=False):
    w = Writer()
    for v in (profile, 0, 31):
        w.u(v, 8)
    w.ue(sequence_id)
    if profile == 100:
        w.ue(chroma)
        if chroma == 3:
            w.u(0, 1)
        w.ue(depth)
        w.ue(depth)
        w.u(0, 1)
        w.u(int(scaling), 1)
        if scaling:
            for i in range(8):
                w.u(1, 1)
                # One default-list signal, plus explicit16/64-value lists.
                if i == 0:
                    w.se(-8)
                else:
                    for _ in range(16 if i < 6 else 64):
                        w.se(0)
    w.ue(0)  # 4-bit frame_num
    w.ue(poc)
    if poc == 0:
        w.ue(0)  # 4-bit POC lsb
    elif poc == 1:
        w.u(int(always_zero), 1)
        w.se(-2)
        w.se(1)
        w.ue(2)
        w.se(2)
        w.se(-1)
    w.ue(2)
    w.u(0, 1)
    w.ue(3)  # 64x48 coded pixels
    w.ue(2)
    w.u(int(not interlace), 1)
    if interlace:
        w.u(0, 1)
    w.u(1, 1)
    w.u(1, 1)
    for n in crop:
        w.ue(n)
    w.u(0, 1)
    return w.nal(0x67)


def pps(picture_id=0, sequence_id=0, bottom=True, groups=0, redundant=False):
    w = Writer()
    w.ue(picture_id)
    w.ue(sequence_id)
    w.u(0, 1)
    w.u(int(bottom), 1)
    w.ue(groups)
    if groups:
        return w.nal(0x68)
    w.ue(0)
    w.ue(0)
    w.u(0, 1)
    w.u(0, 2)
    for n in (0, 0, -2):
        w.se(n)
    w.u(1, 1)
    w.u(0, 1)
    w.u(int(redundant), 1)
    return w.nal(0x68)


def slice_nal(first=0, frame=0, poc=0, poc_type=0, picture_id=0,
              idr=True, idr_id=0, ref=3, bottom=True,
              delta_bottom=0, delta0=0, delta1=0, always_zero=False):
    w = Writer()
    w.ue(first)
    w.ue(2 if idr else 0)
    w.ue(picture_id)
    w.u(frame, 4)
    if idr:
        w.ue(idr_id)
    if poc_type == 0:
        w.u(poc, 4)
        if bottom:
            w.se(delta_bottom)
    elif poc_type == 1 and not always_zero:
        w.se(delta0)
        if bottom:
            w.se(delta1)
    return w.nal((ref << 5) | (5 if idr else 1))


out = {
    'provenance': 'Original Python stdlib bit writer; ITU H264(08/2021)7.3.2.1.1,7.3.2.2,7.3.3,7.4.1.2.3/4. Slice prefixes are not valid entropy-coded pictures.',
    'sps': sps(), 'pps': pps(), 'idr': slice_nal(),
    'secondSlice': slice_nal(first=4),
    'delta': slice_nal(frame=1, poc=2, idr=False),
    'nextDelta': slice_nal(frame=2, poc=4, idr=False),
    'nextIdr': slice_nal(idr_id=1),
    'pocOnly': slice_nal(poc=3),
    'bottomOnly': slice_nal(delta_bottom=-1),
    'unreferenced': slice_nal(frame=1, poc=2, idr=False, ref=0),
    'refOne': slice_nal(first=4, ref=1),
    'spsPoc1': sps(poc=1), 'spsPoc2': sps(poc=2),
    'slicePoc1': slice_nal(poc_type=1, delta0=-3, delta1=4),
    'slicePoc1Changed': slice_nal(poc_type=1, delta0=-2, delta1=4),
    'sliceLargeOffsets': slice_nal(poc_type=1, delta0=-2147483647, delta1=2147483647),
    'slicePoc2': slice_nal(poc_type=2),
    'spsAlwaysZero': sps(poc=1, always_zero=True),
    'sliceAlwaysZero': slice_nal(poc_type=1, always_zero=True),
    'spsHigh': sps(profile=100, scaling=True),
    'spsMain': sps(profile=77), 'spsExtended': sps(profile=88),
    'spsInterlace': sps(interlace=True),
    'spsChroma': sps(profile=100, chroma=2),
    'spsDepth': sps(profile=100, depth=2),
    'ppsGroups': pps(groups=1), 'ppsRedundant': pps(redundant=True),
    'ppsOther': pps(picture_id=1),
    'deltaOther': slice_nal(picture_id=1, idr=False, frame=2, poc=4),
    'sliceOther': slice_nal(picture_id=1),
    'spsOther': sps(sequence_id=1), 'ppsOtherSequence': pps(sequence_id=1),
    'aud': [9, 0x10], 'sei': [6, 5, 0, 0x80],
    'eos': [10, 0x80], 'endStream': [11, 0x80], 'filler': [12, 0xff, 0x80],
}
Path(__file__).with_suffix('.json').write_text(json.dumps(out, indent=2)+'\n', encoding='utf-8')

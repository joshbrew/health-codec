"""Independent Python struct fixtures; synthetic identifiers only. Run explicitly to regenerate."""
from pathlib import Path
import struct

HERE = Path(__file__).parent
def text(value, width):
    encoded = str(value).encode('ascii')
    assert len(encoded) <= width
    return encoded.ljust(width, b' ')

def edf(bdf=False, plus=False):
    size = 3 if bdf else 2
    lo, hi = (-8388608, 8388607) if bdf else (-32768, 32767)
    channels = [('EEG C3', 'AgAgCl', 'uV', -100, 300, lo, hi, 'HP:0.1Hz', 4, '')]
    if plus:
        channels.append(('BDF Annotations' if bdf else 'EDF Annotations', '', '', -1, 1, lo, hi, '', 64, ''))
    else:
        channels.append(('Status' if bdf else 'Temperature', '', 'bits' if bdf else 'degC', 0, 255 if bdf else 40, lo, hi, '', 1, ''))
    header = (bytes([255])+b'BIOSEMI' if bdf else text(0, 8)) + text('synthetic',80)+text('synthetic recording',80)+text('01.10.26',8)+text('12.00.00',8)+text(256*(len(channels)+1),8)+text(('BDF+D' if bdf else 'EDF+D') if plus else ('24BIT' if bdf else ''),44)+text(-1 if plus else 2,8)+text(1,8)+text(len(channels),4)
    for column, width in enumerate([16,80,8,8,8,8,8,80,8,32]):
        header += b''.join(text(c[column], width) for c in channels)
    records = b''
    for i in range(2):
        for value in [lo,-1,0,hi]:
            records += int(value).to_bytes(size, 'little', signed=True)
        if plus:
            onset = '+0.125' if i == 0 else '+10.125'
            annotation = (onset+'\x14\x14\x00'+onset+'\x151.5\x14sleep é\x14\x00').encode('utf-8')
            records += annotation.ljust(64*size,b'\x00')
        else:
            records += (hi if bdf else 0).to_bytes(size, 'little', signed=True)
    return header+records

for name,bdf,plus in [('reference.edf',False,False),('reference.bdf',True,False),('reference-plus.edf',False,True),('reference-plus.bdf',True,True)]:
    (HERE/name).write_bytes(edf(bdf,plus))

def var(n, width=None):
    width = width or (1 if n < 256 else 4 if n < 2**32 else 8)
    return bytes([width])+n.to_bytes(width,'little')
def chunk(tag, data):
    body=struct.pack('<H',tag)+data
    return var(len(body))+body
data=b'XDF:'+chunk(1,b'<info><version>1.0</version></info>')
formats={'int8':('b',[-128,127]),'int16':('h',[-32768,32767]),'int32':('i',[-2147483648,2147483647]),'int64':('q',[-9223372036854775808,9223372036854775807]),'float32':('f',[0.0,-1.5]),'double64':('d',[0.0,1.234567890123]),'string':(None,['é',''])}
for index,(name,(code,values)) in enumerate(formats.items(),1):
    header=f'<info><name>synthetic {name}</name><type>EEG</type><channel_count>1</channel_count><nominal_srate>100</nominal_srate><channel_format>{name}</channel_format><desc><channels><channel><unit>counts</unit></channel></channels></desc></info>'.encode()
    data+=chunk(2,struct.pack('<I',index)+header)
    samples=struct.pack('<I',index)+var(2,4)
    for sample,value in enumerate(values):
        samples+=(b'\x08'+struct.pack('<d',100.25)) if sample==0 else b'\x00'
        samples+=struct.pack('<'+code,value) if code else var(len(value.encode()))+value.encode()
    data+=chunk(3,samples)
    data+=chunk(4,struct.pack('<Idd',index,100.25,-0.125))
data+=chunk(5,bytes.fromhex('43a546dccbf5410fb30ed5467383cbe4'))
data+=chunk(99,b'future payload')
for index in range(1,8):
    data+=chunk(6,struct.pack('<I',index)+b'<info><sample_count>2</sample_count></info>')
(HERE/'reference.xdf').write_bytes(data)
print('Generated four EDF/BDF and one seven-format XDF fixture.')

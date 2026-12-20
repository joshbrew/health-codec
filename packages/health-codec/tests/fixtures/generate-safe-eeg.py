"""Independent byte fixtures: Python signed integer/IEEE packing, not the JS decoder.
No SDK runtime or physical recording; unknown header/status bytes deliberately vary.
"""
import json, struct
from pathlib import Path

brainalive=[]
electrical=[-8388608,-8388607,-65536,-256,-1,0,1,255,256,65535,8388606,8388607]
motion=[-32768,-32767,-256,-1,0,1,255,256,32766,32767]
for variant in range(8):
    raw=bytearray();eeg=[];acc=[];gyro=[];counters=[];markers=[]
    for sample in range(5):
        raw.extend([(variant+sample)&255,0xA0,0xC0,255-variant])
        for channel in range(8):
            value=electrical[(variant*5+sample*8+channel)%len(electrical)]
            raw.extend(value.to_bytes(3,'big',signed=True));eeg.append(value)
        for axis in range(3):
            value=motion[(variant+sample*3+axis)%len(motion)]
            raw.extend(value.to_bytes(2,'big',signed=True));acc.append(value)
        for axis in range(3):
            value=motion[(variant+sample*3+axis+4)%len(motion)]
            raw.extend(value.to_bytes(2,'big',signed=True));gyro.append(value)
        counter=(254+variant+sample)&255;marker=(variant*31+sample)&255
        raw.extend([0x75,counter,marker,0xB7]);counters.append(counter);markers.append(marker)
    brainalive.append(dict(hex=raw.hex(),counts=eeg,accelerometer=acc,gyroscope=gyro,counters=counters,markers=markers))

bits=[0x00000000,0x80000000,0x3f800000,0xbf800000,0x7f800000,0xff800000,0x7fc12345,0x00000001,0x007fffff,0x7f7fffff,0x00800000,0xc1480000]
def number(value):
    import math
    if math.isnan(value):return 'NaN'
    if math.isinf(value):return '+Infinity' if value>0 else '-Infinity'
    if value==0 and math.copysign(1,value)<0:return '-0'
    return value
aavaa=[]
for order in ['little','big']:
    for tick_order in ['little','big']:
        raw=bytearray();values=[];words=[];counters=[];ticks=[];battery=[];status=[]
        for sample in range(6):
            counter=(254+sample)&255;raw.extend([0xA0,counter]);counters.append(counter)
            for channel in range(8):
                word=bits[(sample*8+channel)%len(bits)]
                raw.extend(word.to_bytes(4,order));values.append(number(struct.unpack('>f',word.to_bytes(4,'big'))[0]))
            for axis in range(3):
                word=motion[(sample*3+axis)%len(motion)];raw.extend(word.to_bytes(2,'big',signed=True));words.append(word)
            bat=(sample*51)&255;sta=(sample*43)&255;tick=[0,1,0x7fffffff,0x80000000,0xffffffff,0][sample]
            raw.extend([bat,sta]);raw.extend(tick.to_bytes(4,tick_order));raw.append(0xC0)
            battery.append(bat);status.append(sta);ticks.append(tick)
        aavaa.append(dict(floatByteOrder=order,tickByteOrder=tick_order,hex=raw.hex(),values=values,rotation=words,counters=counters,ticks=ticks,battery=battery,status=status))
target=Path(__file__).with_name('safe-eeg-vectors.json')
with target.open('w',encoding='utf8',newline='\n') as out:json.dump(dict(brainalive=brainalive,aavaa=aavaa),out,indent=2,allow_nan=False);out.write('\n')
print(f'{len(brainalive)} BrainAlive notifications, {len(aavaa)} AAVAA endian combinations, 24 AAVAA records')

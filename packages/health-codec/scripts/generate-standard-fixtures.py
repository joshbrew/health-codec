"""Independent synthetic wire examples. Uses Python struct, never the JS codecs."""
import json
import struct
from pathlib import Path

def u16(n): return struct.pack('<H', n)
def i16(n): return struct.pack('<h', n)
def u24(n): return n.to_bytes(3, 'little')
def u8(n): return bytes([n])

fixtures = []
for layout in ('current', 'legacy'):
    resistance = u8(7) if layout == 'current' else i16(-75)
    shared = u16(321) + u16(650) + u8(11) + u8(142) + u8(72) + u16(1234) + u16(567)
    rows = [
        ('indoor-bike', u16(0x1ffe) + u16(3456) + u16(3123) + u16(181) + u16(177) + u24(0x123456) + resistance + i16(-234) + i16(210) + shared,
         {'speed': [34.56, 'km/h'], 'averageSpeed': [31.23, 'km/h'], 'cadence': [90.5, 'rpm'], 'averageCadence': [88.5, 'rpm'], 'totalDistance': [0x123456, 'm'], 'resistance': [7 if layout == 'current' else -7.5, 'level'], 'power': [-234, 'W'], 'averagePower': [210, 'W']}),
        ('treadmill', u16(0x1ffe) + u16(1234) + u16(1100) + u24(456789) + i16(-35) + i16(23) + u16(123) + u16(45) + (u16(135) + u16(140) if layout == 'current' else u8(21) + u8(24)) + shared + i16(-120) + i16(345),
         {'speed': [12.34, 'km/h'], 'totalDistance': [456789, 'm'], 'inclination': [-3.5, '%'], 'rampAngle': [2.3, 'deg'], 'positiveElevationGain': [12.3, 'm'], 'negativeElevationGain': [4.5, 'm'], 'pace': [135, 's/500m'] if layout == 'current' else [2.1, 'min/km'], 'averagePace': [140, 's/500m'] if layout == 'current' else [2.4, 'min/km'], 'forceOnBelt': [-120, 'N'], 'power': [345, 'W']}),
        ('cross-trainer', u24(0xfffe) + u16(876) + u16(765) + u24(12345) + u16(123) + u16(120) + u16(456) + u16(78) + u16(12) + i16(-10) + i16(25) + resistance + i16(-15) + i16(150) + shared,
         {'speed': [8.76, 'km/h'], 'stepsPerMinute': [123, 'steps/min'], 'averageStepRate': [120, 'steps/min'], 'strideCount': [45.6, 'strides'], 'positiveElevationGain': [78, 'm'], 'negativeElevationGain': [12, 'm'], 'resistance': [7 if layout == 'current' else -7.5, 'level'], 'power': [-15, 'W']}),
        ('rower', u16(0x1ffe) + u8(65) + u16(1234) + u8(61) + u24(45678) + u16(121) + u16(124) + i16(-321) + i16(220) + resistance + shared,
         {'strokeRate': [32.5, 'strokes/min'], 'strokeCount': [1234, 'strokes'], 'averageStrokeRate': [30.5, 'strokes/min'], 'totalDistance': [45678, 'm'], 'pace': [121, 's/500m'], 'averagePace': [124, 's/500m'], 'resistance': [7 if layout == 'current' else -7.5, 'level'], 'power': [-321, 'W']}),
        ('stair-climber', u16(0x3fe) + u16(15) + u16(100) + u16(90) + u16(45) + u16(120) + shared,
         {'floors': [15, 'floors'], 'stepsPerMinute': [100, 'steps/min'], 'averageStepRate': [90, 'steps/min'], 'positiveElevationGain': [45, 'm'], 'strideCount': [120, 'strides']}),
        ('step-climber', u16(0x1fe) + u16(11) + u16(2345) + u16(100) + u16(90) + u16(33) + shared,
         {'floors': [11, 'floors'], 'stepCount': [2345, 'steps'], 'stepsPerMinute': [100, 'steps/min'], 'positiveElevationGain': [33, 'm']}),
    ]
    for machine, wire, expected in rows:
        expected.update({'totalEnergy': [321, 'kcal'], 'energyPerHour': [650, 'kcal/h'], 'energyPerMinute': [11, 'kcal/min'], 'heartRate': [142, 'bpm'], 'metabolicEquivalent': [72 if machine == 'treadmill' and layout == 'current' else 7.2, 'MET'], 'elapsedTime': [1234, 's'], 'remainingTime': [567, 's']})
        fixtures.append({'machine': machine, 'layout': layout, 'bytes': list(wire), 'expected': expected})

out = Path(__file__).resolve().parents[1] / 'tests' / 'fixtures' / 'standard-fitness.json'
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(fixtures, indent=2) + '\n', encoding='utf-8')
demo = out.parents[2] / 'examples' / 'fixtures' / 'standard-fitness.json'
demo.parent.mkdir(exist_ok=True)
demo.write_text(out.read_text(encoding='utf-8'), encoding='utf-8')
print(f'Wrote {len(fixtures)} independent synthetic packets')

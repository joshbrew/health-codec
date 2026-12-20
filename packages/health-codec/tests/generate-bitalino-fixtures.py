import importlib.util, sys, types, json, pathlib, argparse
parser = argparse.ArgumentParser(description="Independent synthetic vectors; optionally audit against the official BITalino Python source, never open hardware")
parser.add_argument("--reference", required=True, help="Local bitalino.py from audited commit7128b3bab800e1143991679b57a0b4fe74fea0ba; requires its NumPy dependency")
args = parser.parse_args()
sys.modules.setdefault('serial', types.ModuleType('serial'))
spec = importlib.util.spec_from_file_location('reference_bitalino', args.reference)
module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)

def crc_wire(wire):
    remainder = int.from_bytes(wire, 'big')
    while remainder.bit_length() > 4:
        remainder ^= 0x13 << (remainder.bit_length() - 5)
    wire[-1] |= remainder
    return wire

def encode(channels, values, digital, sequence):
    packed = ''.join(str(bit) for bit in digital)
    for position, value in enumerate(values): packed += format(value, '010b' if position < 4 else '06b')
    packed += '0' * ((-len(packed)) % 8)
    prefix = bytes(int(packed[i:i+8], 2) for i in range(0, len(packed), 8))[::-1]
    return crc_wire(bytearray(prefix + bytes([sequence << 4])))

frames = []
for mask in range(1, 64):
    channels = [i for i in range(6) if mask & 1 << i]
    for sequence in range(16):
        values = [(mask * 71 + sequence * 37 + channel * 127) % (1 << (10 if position < 4 else 6)) for position, channel in enumerate(channels)]
        if sequence == 0: values = [0] * len(channels)
        if sequence == 15: values = [(1 << (10 if position < 4 else 6)) - 1 for position in range(len(channels))]
        digital = [(sequence >> bit) & 1 for bit in [3, 2, 1, 0]]
        wire = encode(channels, values, digital, sequence)
        reference = module.BITalino.__new__(module.BITalino)
        reference.started = True; reference.analogChannels = channels
        reference.receive = lambda count: bytes(wire)
        decoded = reference.read(1)[0].tolist()
        assert decoded == [sequence] + digital + values
        frames.append(dict(channels=channels, sequence=sequence, digital=digital, values=values, hex=wire.hex()))

states = []
for model, extra in [('bitalino-2', b''), ('bitalino-52', b'\x9a')]:
    analog = [0, 1, 255, 511, 512, 1023]; battery = 777; threshold = 42; digital = [1, 0, 1, 0]
    wire = crc_wire(bytearray(b''.join(v.to_bytes(2, 'little') for v in analog + [battery]) + bytes([threshold]) + extra + b'\xa0'))
    reference = module.BITalino.__new__(module.BITalino)
    reference.started = False; reference.isBitalino2 = True; reference.isBitalino52 = model == 'bitalino-52'; reference.send = lambda value: None
    reference.receive = lambda count: bytes(wire)
    expected = reference.state()
    assert expected['analogChannels'] == analog and expected['battery'] == battery and expected['batteryThreshold'] == threshold and expected['digitalChannels'] == digital
    states.append(dict(model=model, analog=analog, battery=battery, threshold=threshold, digital=digital, extra=list(extra), hex=wire.hex()))

directory = pathlib.Path(__file__).resolve().parent / 'fixtures'; directory.mkdir(parents=True, exist_ok=True)
(directory / 'bitalino.json').write_text(json.dumps(dict(source='Independent bit-string encoder and polynomial division; cross-checked by executing official Python read/state without opening hardware', commit='7128b3bab800e1143991679b57a0b4fe74fea0ba', frames=frames, states=states), separators=(',', ':')) + '\n')
print(json.dumps(dict(frames=len(frames), states=len(states), officialReference='matched', hardwareOpened=False)))

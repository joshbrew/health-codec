"""Independent stdlib fixture producer, from Nonin 4518-001-10 Rev J pp6-9.

This is synthetic test data, not a hardware recording. It neither imports nor
executes health-codec. Reserved/unused bits intentionally exercise exact retention.
"""
import json
import pathlib

def packet(mode):
    floating = [0xFD, 0x82, 0xE3, 50, 213, 222, 239, 255, 0xE2,
                0xE1, 0xFF, 201, 202, 0xFE, 0xBF, 0xDF, 0xDE,
                187, 188, 0xFF, 0xFF, 0xFC, 0x92, 254, 255]
    statuses = [128 + ((i % 16) * 8) + ((i % 4) * 2) + (i == 0)
                for i in range(25)]
    samples = [((i * 2713) % 65536) if mode == 7 else ((i * 47) % 256)
               for i in range(25)]
    frames = []
    for status, sample, field in zip(statuses, samples, floating):
        head = ([status, sample // 256, sample % 256, field] if mode == 7
                else [1, status, sample, field])
        frames += head + [sum(head) % 256]
    return dict(format=mode, raw=frames, samples=samples, floating=floating,
                statuses=statuses, pulse=[130, 319, 511, 18],
                saturation=[99, 95, 98, 94, 97, 127])

fixture = dict(source='Nonin OEM III 4518-001-10 Rev J, pages 6-9',
               synthetic=True, packets=[dict(format=1, raw=[253, 2, 99],
                   pulse=[130], saturation=[99]), packet(2), packet(7)])
pathlib.Path(__file__).with_name('nonin-reference.json').write_text(
    json.dumps(fixture, indent=2) + '\n', encoding='utf-8')

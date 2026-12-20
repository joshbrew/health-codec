"""Independent original synthetic struct vectors;never reads a customer/vendor database or executes vendor code."""
import json
import struct

rows = []
for endian, prefix in ((0, ">"), (1, "<")):
    row = dict(TestRecID=3, ClientRecID=7, DateCreated=1710000000, LastModified=None,
               Title="Zoë 東京", Comment=None, CoreModuleVersion="reference", SensorVersion=None,
               ChallengeLevel=2, PulseStartTime=None, PulseEndTime=None, IBIStartTime=1710000000,
               IBIEndTime=1710000003, ZoneEPStartTime=None, ZoneEPEndTime=None,
               PulseIntervalTime=None, IBIIntervalTime=2, EntrainmentIntervalTime=500,
               PctMedium=10.5, PctHigh=70, Endian=endian, e2Starttime=None, e2DevID=None, e2FWVer=None)
    values = dict(Pulse=[0, 65535, 42], LiveIBI=[800, 0, -1, -2147483648, 2147483647],
                  SampledIBI=[910, 920], ArtifactFlag=[-1, 0, 3], AccumZoneScore=[0, 5],
                  ZoneScore=[0, 1, 2], EntrainmentParameter=[12345, -2])
    for field, numbers in values.items():
        row[field] = list(struct.pack(prefix + ("H" if field == "Pulse" else "i") * len(numbers), *numbers))
    row.update(Free2=0, Free3=None, Tags="opaque 🙂", PowerSpectrum=[0, 255, 7])
    rows.append(dict(input=dict(databaseVersion=9, row=row), expected=values))
print(json.dumps(rows, ensure_ascii=True, separators=(",", ":")))

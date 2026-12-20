"""Independent stdlib-only synthetic ASTM/Atellica producer.

Wire facts and field positions: Siemens 11312743 Rev12 (2024-11), pp34,44,
56,59-108. No health-codec imports, vendor SDK, analyzer or real patient data.
"""
import json
from pathlib import Path

def record(kind, fields):
    values = [''] * max([1] + list(fields))
    values[0] = kind
    for position, value in fields.items():
        values[position - 1] = value
    return '|'.join(values) + '\r'

def frame(number, data, final=True):
    covered = bytes([48 + number]) + data + bytes([3 if final else 23])
    return bytes([2]) + covered + f'{sum(covered) % 256:02X}'.encode() + b'\r\n'

header = record('H', {2: '\\^&', 5: 'SYNTH_LAB', 10: 'SYNTH_LIS',
                     12: 'P', 13: '1', 14: '20261025010203'})
result = lambda seq, code, value, status, aspect='DOSE', units='ng/mL': record('R', {
    2: str(seq), 3: '^^^' + code + '^^^1^' + aspect + '^123#1',
    4: value, 5: units, 6: '0.1 to 3.5', 7: '<\\L', 9: status,
    11: 'SYNTH_OPERATOR^No Review', 13: '20261025010159',
    14: 'SYNTH_SYSTEM^SYNTH_MODULE'})
order = lambda seq, specimen, action: record('O', {
    2: str(seq), 3: specimen + '^000001^A1', 5: '^^^SYNTH_TEST', 6: 'R',
    7: '20261025010000', 12: action, 16: 'Serum^^1', 26: 'F'})
message = header
message += record('P', {2: '1', 3: 'SYNTH_PATIENT_A', 6: 'Synthetic^Alpha^A',
                        8: '20000101', 9: 'U'})
message += order(1, 'SYNTH_SAMPLE_A', '')
message += result(1, 'SYNTH_TEST', '<0.050', 'P\\Q')
message += record('C', {2: '1', 3: 'I', 4: 'Above Check^', 5: 'I'})
message += result(2, 'SYNTH_TEST', '9007199254740993', 'F\\C', 'RLU', '')
message += record('P', {2: '2', 3: '', 6: '', 9: ''})
message += order(1, 'SYNTH_QC_SAMPLE', 'Q')
message += record('M', {2: '1', 3: 'SHD^CEN:NG^V1^O',
                        4: 'SYNTH_QC', 5: '000123'})
message += result(1, 'SYNTH_TEST', 'Negative', 'F\\R', 'INTR', '')
message += record('C', {2: '1', 3: 'I', 4: 'QCINFO^SYNTH_QC_LOG', 5: 'G'})
message += record('P', {2: '3'})
message += order(1, 'SYNTH_CAL_SAMPLE', 'C')
message += record('M', {2: '1', 3: 'SHD^CEN:NG^V1^O', 4: '000456',
                        5: 'SYNTH_CAL', 6: '000789', 7: 'PACK_001',
                        8: '20261125000000'})
message += result(1, 'SYNTH_TEST', 'Valid', 'F', 'INTR', '')
message += record('L', {2: '1', 3: 'N'})
data = message.encode('latin-1')
chunks = [data[i:i + 61] for i in range(0, len(data), 61)]
frames = [frame((i + 1) % 8, part, i == len(chunks) - 1)
          for i, part in enumerate(chunks)]
single = frame(1, b'Test')
fixture = dict(synthetic=True, source='Siemens Atellica 11312743 Rev12',
               application=message, bytes=list(data),
               frames=[list(f) for f in frames],
               capture=list(bytes([5]) + b''.join(frames) + bytes([4])),
               checksumVector=list(single),
               expected=dict(results=4, patientRecords=[1, 6, 11],
                             orderRecords=[2, 7, 12],
                             values=['<0.050', '9007199254740993', 'Negative', 'Valid']))
Path(__file__).with_name('astm-reference.json').write_text(
    json.dumps(fixture, indent=2) + '\n', encoding='utf-8')

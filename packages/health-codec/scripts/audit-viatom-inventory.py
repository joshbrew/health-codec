"""Optional source audit. Requires caller-supplied pinned files and JDK javap.

Reads public constants/registry class structure; never executes the vendor SDK,
downloads dependencies, extracts private resources, or copies implementation code.
"""
from pathlib import Path
import argparse
import hashlib
import json
import re
import subprocess
import zipfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--readme', required=True)
parser.add_argument('--aar', required=True)
parser.add_argument('--jar', required=True)
parser.add_argument('--javap', required=True)
parser.add_argument('--output', required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
coverage = json.loads((root / 'evidence/coverage/viatom-coverage.json').read_text(encoding='utf-8'))
sha = lambda b: hashlib.sha256(b).hexdigest()
readme = Path(args.readme).read_bytes()
blob = hashlib.sha1(b'blob ' + str(len(readme)).encode() + b'\0' + readme).hexdigest()
assert blob == coverage['supportAudit']['source']['gitBlob'], 'Wrong README Git blob'
archive = Path(args.aar).read_bytes()
jar = Path(args.jar).read_bytes()
pin = coverage['sourcePins']['ventilatorTelemetry']
assert sha(archive) == pin['sdkArchiveSha256'], 'Wrong SDK archive'
assert sha(jar) == pin['classesJarSha256'], 'Wrong SDK classes'
with zipfile.ZipFile(args.aar) as z:
    assert z.read('classes.jar') == jar, 'Archive/classes chain mismatch'

def javap(*flags):
    return subprocess.run([args.javap, '-classpath', str(Path(args.jar).resolve()), *flags],
                          capture_output=True, text=True, check=True).stdout

constants = javap('-public', '-constants', 'com.lepu.blepro.objs.Bluetooth')
ids = {key: int(value) for key, value in
       re.findall(r'public static final int (MODEL_\w+) = (\d+);', constants)}
registry = javap('-public', '-c', 'doa.doac')
switches = re.findall(r'(?:table|lookup)switch\s*\{[\s\S]*?\}', registry)
assert len(switches) == 1, 'Registry requires a fresh audit'
targets = {int(key): int(value) for key, value in
           re.findall(r'^\s*(\d+):\s*(\d+)\s*$', switches[0], re.M)}
handlers = {int(offset): name for offset, name in
            re.findall(r'^\s*(\d+): new\s+#[^\n]*// class ([^\s]+)', registry, re.M)}
headings = re.findall(r'^### (.+?) \(Bluetooth\.(MODEL_\w+)\)\s*$', readme.decode('utf-8'), re.M)
assert len(headings) == 127
rows = []
for ordinal, (label, readme_constant) in enumerate(headings, 1):
    # This is an explicit source correction, not an alias or normalization rule.
    sdk_constant = 'MODEL_PC_68B' if (label, readme_constant) == ('PC-68B', 'MODEL_PC68B') else readme_constant
    mid = ids[sdk_constant]
    target = targets[mid]
    rows.append([ordinal, label, readme_constant, sdk_constant, mid, target, handlers[target]])
stored = [[x['sourceOrdinal'], x['label'], x['modelConstant'], x.get('sdkModelConstant', x['modelConstant']),
           x['sdkModelId'], x['registryTarget'], x['handler']] for x in coverage['supportAudit']['models']]
assert rows == stored, 'Ledger differs from independently extracted source inventory'
extra = coverage['supportAudit']['additionalSdkModelSelections']
for row in extra:
    mid = ids[row['modelConstant']]
    assert mid == row['sdkModelId'] and targets[mid] == row['registryTarget']
    assert handlers[targets[mid]] == row['handler']
names = {'doa/doac.class', 'com/lepu/blepro/objs/Bluetooth.class'}
names.update(row[-1] + '.class' for row in rows)
names.update(row['handler'] + '.class' for row in extra)
with zipfile.ZipFile(args.jar) as z:
    hashes = {name: sha(z.read(name)) for name in sorted(names)}
    assert hashes == coverage['sourcePins']['originalModelInventory']['classSha256'], 'Original model public class hash mismatch'
    # Hash the separately reviewed public BS1 protocol/DTO classes without executing
    # their code or inspecting private bootstrap/resource material.
    bs1_pin = coverage['sourcePins'].get('bs1ReadonlyLive')
    bs1_hashes = ({name: sha(z.read(name)) for name in bs1_pin['classSha256']}
                  if bs1_pin else {})
    if bs1_pin:
        assert bs1_pin['sdkArchiveSha256'] == sha(archive)
        assert bs1_pin['classesJarSha256'] == sha(jar)
        assert bs1_hashes == bs1_pin['classSha256'], 'BS1 public class hash mismatch'
        assert targets[185] == 1187 and handlers[1187] == 'doab/doaj'
    bs1_stored_pin = coverage['sourcePins'].get('bs1StoredRecords')
    bs1_stored_hashes = ({name: sha(z.read(name)) for name in bs1_stored_pin['classSha256']}
                         if bs1_stored_pin else {})
    if bs1_stored_pin:
        assert bs1_stored_pin['sdkArchiveSha256'] == sha(archive)
        assert bs1_stored_pin['classesJarSha256'] == sha(jar)
        assert bs1_stored_hashes == bs1_stored_pin['classSha256'], 'BS1 stored public class hash mismatch'
    bs1_access_pin = coverage['sourcePins'].get('bs1AccessAudit')
    bs1_access_hashes = ({name: sha(z.read(name)) for name in bs1_access_pin['classSha256']}
                         if bs1_access_pin else {})
    if bs1_access_pin:
        assert bs1_access_pin['sdkArchiveSha256'] == sha(archive)
        assert bs1_access_pin['classesJarSha256'] == sha(jar)
        assert bs1_access_hashes == bs1_access_pin['classSha256'], 'BS1 access public class hash mismatch'
encoded = json.dumps(rows, separators=(',', ':'), ensure_ascii=False).encode()
report = {'manufacturerCommit': coverage['supportAudit']['source']['commit'],
          'readmeGitBlob': blob, 'readmeSha256': sha(readme),
          'sdkArchiveSha256': sha(archive), 'classesJarSha256': sha(jar),
          'originalRows': len(rows), 'additionalRows': len(extra),
          'sourceRegistryRowsSha256': sha(encoded), 'classSha256': hashes,
          'bs1ReadonlyLiveClassSha256': bs1_hashes,
          'bs1StoredRecordsClassSha256': bs1_stored_hashes,
          'bs1AccessAuditClassSha256': bs1_access_hashes,
          'inspection': 'JDK javap public constants/registry structure only; vendor SDK not executed; no private resources extracted'}
Path(args.output).write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'originalRows': len(rows), 'additionalRows': len(extra),
                  'sourceClassPins': len(hashes), 'bs1ReadonlyLiveClassPins': len(bs1_hashes),
                  'bs1StoredRecordsClassPins': len(bs1_stored_hashes),
                  'bs1AccessAuditClassPins': len(bs1_access_hashes),
                  'sourceParity': 'passed', 'sdkExecuted': False}))

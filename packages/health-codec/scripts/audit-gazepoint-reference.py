"""Development-only audit of the exact2021 manufacturer-authored public PDF.

Usage: python audit-gazepoint-reference.py <manual.pdf> <report.json>
Requires separately available pypdf; downloads/installs/redistributes nothing.
"""
import hashlib
import json
from pathlib import Path
import re
import sys
from pypdf import PdfReader

source, output = map(Path, sys.argv[1:3])
digest = hashlib.sha256(source.read_bytes()).hexdigest()
assert digest == '75694731bcf1a5b13c4f0f9058d1ae298a57a303a2ba73ce3c8e405bac3f6b1f'
reader = PdfReader(source)
assert len(reader.pages) == 28
text = '\n'.join(page.extract_text() for page in reader.pages)
assert 'Revised February 9, 2021' in text
begin = re.search(r'\n5\.1 Counter\s*\n', text).end()
end = re.search(r'\n6 Multiple Eye-trackers\s*\n', text).start()
body = text[begin:end]
parameters = list(re.finditer(r'Parameter ID:[ \t]+([A-Z][A-Z0-9_]*(?:,[ \t]*[A-Z][A-Z0-9_]*)*)', body))
kinds = {'float':'number','integer':'integer','int':'integer','longlong':'bigint','boolean':'flag','string':'string'}
fields = {}
for index, parameter in enumerate(parameters):
    block = body[parameter.end():parameters[index+1].start() if index+1<len(parameters) else len(body)]
    native = re.search(r'Parameter type:[ \t]+(\w+)', block).group(1)
    for name in parameter.group(1).split(','):
        name = name.strip()
        assert name not in fields
        fields[name] = kinds[native.lower()]
# CNT precedes5.1 heading's end only in its own parameter block and is included above.
assert len(fields) == 66, (len(fields), fields)
commands = [re.sub(r'\s','',m.group(1)) for m in re.finditer(r'^3\.\d+[ \t]+([A-Z_ ]+)[ \t]*$',text,re.MULTILINE)]
commands = list(dict.fromkeys(commands))
assert len(commands) == 43, (len(commands),commands)
result = dict(revision='2021-02-09',sha256=digest,pages=28,fields=fields,commands=commands,pdfRedistributed=False,physicalHardware=False)
output.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
print(json.dumps(dict(fields=len(fields),commands=len(commands),pages=28,sha256=digest)))

"""Development-only independent coordinate check of functional OUS table facts.
Requires caller-installed PyMuPDF;manufacturer PDF is never redistributed.
"""
import hashlib,json,sys
from pathlib import Path
import pymupdf

pdf=Path(sys.argv[1]);schema=json.loads(Path(sys.argv[2]).read_text(encoding='utf8'))
assert hashlib.sha256(pdf.read_bytes()).hexdigest()==schema['sha256']
document=pymupdf.open(pdf);assert len(document)==74
def row(words,y,left,right):
    return ' '.join(w[4] for w in sorted(words,key=lambda w:w[0]) if left<=w[0]<right and abs(w[1]-y)<1)
words=document[64].get_text('words')
for fact in schema['plateletAssays']:
    found=[w for w in words if 300<=w[0]<340 and w[4]==fact['code']]
    assert len(found)==1,fact['code']
    y=found[0][1]
    assert row(words,y,340,450)==fact['parameter'],fact['parameter']
    assert row(words,y,450,490)==fact['unit'],fact['code']
    assert row(words,y,490,550)==fact['format'],fact['code']
words=document[37].get_text('words')
for fact in schema['evaluationParameters']:
    found=[w for w in words if 190<=w[0]<200 and 260<w[1]<400 and w[4]==fact['parameter'].split()[0]]
    found=[w for w in found if row(words,w[1],190,320)==fact['parameter']]
    assert len(found)==1,fact['parameter']
    assert row(words,found[0][1],350,450)==(fact['unit'] or 'None'),fact['parameter']
print(json.dumps({'sha256':schema['sha256'],'pages':74,'coordinateMatchedMaximumRows':len(schema['plateletAssays']),'coordinateMatchedEvaluationUnits':len(schema['evaluationParameters']),'manufacturerPdfRedistributed':False,'vendorRuntimeExecuted':False}))

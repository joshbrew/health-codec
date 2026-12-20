"""Development-only primary-source table coordinate comparison. Caller supplies
PyMuPDF and the pinned manufacturer PDF;neither is a runtime dependency."""
import json,hashlib,re,sys
from pathlib import Path
import pymupdf
raw=Path(sys.argv[1]).read_bytes();facts=json.loads(Path(sys.argv[2]).read_text(encoding='utf8'))
assert hashlib.sha256(raw).hexdigest()==facts['sourceSha256']
pdf=pymupdf.open(stream=raw,filetype='pdf');assert len(pdf)==171
matched=0
for page_no,table_no in [(153,0),(156,1)]:
 page=pdf[page_no-1];table=page.find_tables().tables[table_no]
 for row in table.rows[1:]:
  for start in [0,4]:
   cells=[page.get_textbox(c).strip()for c in row.cells[start:start+4]]
   code=re.search(r'(?:\d{3}|A\d{2})',cells[0]).group()
   item=next(r for r in facts['assays']if r['code']==code)
   assert [item[k]for k in ['parameter','unit','format']]==cells[1:],code
   matched+=1
page=pdf[61];table=page.find_tables().tables[0];units=0
for row in table.rows[1:]:
 name,unit=[page.get_textbox(c).strip()for c in row.cells]
 item=next(r for r in facts['evaluations']if r['parameter']==name)
 assert item['unit']==(''if unit=='None'else unit),name
 units+=1
assert matched==90 and units==20
print(json.dumps({'sourceSha256':facts['sourceSha256'],'pages':171,'coordinateMatchedAssays':matched,'visuallyTranscribedAssays':56,'coordinateMatchedEvaluationUnits':units,'totalDefaultAssays':len(facts['assays']),'manufacturerPdfRedistributed':False,'vendorRuntimeExecuted':False}))

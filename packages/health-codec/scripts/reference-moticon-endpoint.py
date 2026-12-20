"""Independent synthetic framing corpus;stdlib only,no Moticon code/schema/capture."""
from pathlib import Path
import hashlib
import json
import random
import struct
import sys

root=Path(sys.argv[1]);root.mkdir(parents=True,exist_ok=True)
rng=random.Random(3472025)
lengths=[0,1,2,3,127,128,255,256,65535]+[rng.randrange(2049) for _ in range(503)]
wire=b''.join(struct.pack('>H',n)+rng.randbytes(n) for n in lengths)
(root/'synthetic-frames.bin').write_bytes(wire)
expected={'messages':len(lengths),'wireBytes':len(wire),'sha256':hashlib.sha256(wire).hexdigest(),'maxPayloadBytes':max(lengths),'emptyMessages':lengths.count(0),'synthetic':True,'vendorCodeExecuted':False,'physicalHardware':False}
(root/'synthetic-reference.json').write_text(json.dumps(expected),encoding='utf8')

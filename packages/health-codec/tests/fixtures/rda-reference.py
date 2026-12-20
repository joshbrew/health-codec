"""Original independent RDA float32/int16 source vectors. stdlib only; no vendor SDK/code/data."""
import json, struct, pathlib, hashlib
GUID = bytes.fromhex('8e45584396c9864caf4a98bbf6c91450')
def message(kind, body=b''):
    return GUID + struct.pack('<II', 24+len(body), kind) + body
def start(labels, resolutions, interval):
    return message(1, struct.pack('<Id', len(labels), interval) + struct.pack('<'+'d'*len(labels), *resolutions) + b''.join(x+b'\0' for x in labels))
def marker(position, duration, channel, kind, description, extra=b''):
    body = struct.pack('<IIi',position,duration,channel)+kind+b'\0'+description+b'\0'+extra
    return struct.pack('<I',4+len(body))+body
def data(block, rows, markers, format='float32'):
    flat=[v for row in rows for v in row]
    return message(2 if format=='int16' else 4, struct.pack('<III',block,len(rows),len(markers))+struct.pack('<'+('h' if format=='int16' else 'f')*len(flat),*flat)+b''.join(markers))
vectors=[]
for channels in [1,2,3,8,32]:
    labels=[('Ch%d'%i).encode() for i in range(channels)]
    resolutions=[(i+1)/8 for i in range(channels)]
    rows=[[(-1)**(p+c)*(p*channels+c+0.25) for c in range(channels)] for p in range(7)]
    markers=[marker(0,1,-1,b'Stimulus',b'S  1'),marker(6,10,channels-1,b'Response',b'R  2',b'\x11\x22')]
    capture=start(labels,resolutions,2000.0)+data(0xffffffff,rows,markers)+data(0,rows,[])+message(3)
    vectors.append(dict(channels=channels,raw=list(capture),samples=[v for row in rows for v in row],microvolts=[[rows[p][c]*resolutions[c] for p in range(7)] for c in range(channels)],sha256=hashlib.sha256(capture).hexdigest()))
int16_vectors=[]
for channels in [1,2,3,8,32]:
    labels=[('Ch%d'%i).encode() for i in range(channels)]
    resolutions=[(i+1)/8 for i in range(channels)]
    edges=[-32768,32767,-1,0,1,-256,256]
    rows=[[(edges[p]+113*c+32768)%65536-32768 for c in range(channels)] for p in range(7)]
    markers=[marker(0,1,-1,b'Stimulus',b'S  1'),marker(6,10,channels-1,b'Response',b'R  2',b'\x11\x22')]
    capture=start(labels,resolutions,2000.0)+data(0xffffffff,rows,markers,'int16')+data(0,rows,[],'int16')+message(3)
    int16_vectors.append(dict(channels=channels,raw=list(capture),samples=[v for row in rows for v in row],microvolts=[[rows[p][c]*resolutions[c] for p in range(7)] for c in range(channels)],sha256=hashlib.sha256(capture).hexdigest()))
out={'origin':'Original Python struct source vectors; no vendor SDK/code/data','vectors':vectors,'int16Vectors':int16_vectors}
path=pathlib.Path(__file__).with_name('rda-reference.json')
path.write_text(json.dumps(out,indent=2)+'\n',encoding='utf8')
print(json.dumps({'vectors':len(vectors),'int16Vectors':len(int16_vectors),'file':str(path)}))

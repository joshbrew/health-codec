"""Independent stdlib reference; no R/vendor code, conversion, rotations or cell removal."""
import csv, hashlib, json, pathlib, re, struct, sys

root = pathlib.Path(sys.argv[1]).resolve()
results = []
for name, blob in [('fscan.asf','ff3bab620d8c497afeaae99ed007301c61aadadb'),('iscan.csv','fcde5282b5d5ccfe7bc962aa122ae0b132ce41fb')]:
    data = (root / name).read_bytes()
    assert hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest() == blob
    lines = data.decode('utf-8').splitlines()
    delimiter = lines.index('ASCII_DATA @@')
    metadata = dict(line.split(' ',1) for line in lines[:delimiter] if ' ' in line)
    rows, columns = int(metadata['ROWS']), int(metadata['COLS'])
    digest = hashlib.sha256()
    frames = numeric = status = 0
    i = delimiter + 1
    while i < len(lines):
        if not lines[i]: i += 1; continue
        if lines[i] == '@@': break
        assert re.match(r'^Frame \d+(,|$)',lines[i])
        digest.update((lines[i]+'\n').encode())
        i += 1
        for row in range(rows):
            line = lines[i]
            tokens = next(csv.reader([line]))
            assert len(tokens) == columns
            digest.update((line+'\n').encode())
            for token in tokens:
                try: float(token); numeric += 1
                except ValueError: status += 1
            i += 1
        frames += 1
    assert frames == int(metadata['END_FRAME']) - int(metadata['START_FRAME']) + 1
    results.append(dict(file=name,gitBlob=blob,sha256=hashlib.sha256(data).hexdigest(),frames=frames,rows=rows,columns=columns,cells=frames*rows*columns,numericCells=numeric,statusCells=status,nativeRowsSha256=digest.hexdigest()))
print(json.dumps(results))

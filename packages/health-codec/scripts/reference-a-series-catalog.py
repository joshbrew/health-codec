"""Optional source audit only: pypdf is not a health-codec runtime dependency.
Read the host-supplied,pinned manufacturer PDF and emit functional identifiers,
not descriptions or patient data. Runtime catalog is maintained in catalog-data.ts.
"""
import hashlib
import json
import pathlib
import re
import sys
from collections import Counter
from pypdf import PdfReader

source = pathlib.Path(sys.argv[1])
digest = hashlib.sha256(source.read_bytes()).hexdigest()
assert digest == "8b62be1e9707df50c950212a05898e053fe9eb9e5142212879a0c68bebb64990", "Unexpected guide revision"
reader = PdfReader(source)
pattern = re.compile(r"(\d{3,8}(?:[ \t]*\n[ \t]*\d{1,4})?)\s+((?:MDC|MNDRY)_[A-Z0-9_\s]+?)\s+(M\s*D\s*C|99MND\s*R\s*Y)(?=\s)")
rows = []
for i in range(51,85):
    text = reader.pages[i].extract_text()
    for match in pattern.finditer(text):
        code, reference, system = [re.sub(r"\s", "", v) for v in match.groups()]
        assert len(code) <= 8
        page = i + 1
        tail = text[match.end():]
        found = re.match(r"\s*.*?(1\s*\.\s*\d+\s*\.\s*\d+\s*\.\s*" + r"\s*".join(code) + r")(?!\d)",tail,re.S)
        path = re.sub(r"\s", "", found[1]) if found and found.start(1) < 65 else None
        if "DIM_" in reference:
            kind = "unit"
        elif reference.endswith("_SETTING"):
            kind = "setting"
        elif page in [55,56] and not path:
            kind = "ventilation-mode-value"
        elif code == "184352":
            kind = "ventilation-mode"
        elif page == 56:
            kind = "status"
        elif page == 57:
            at = match.start()
            kind = "boolean-value" if at > text.index("Table 19") else "patient-type-value" if at > text.index("Table 18") else "device-mode-value" if at > text.index("Table 17") else "device-status-value"
        elif page <= 60:
            kind = "measurement"
        elif page == 61 and match.start() < text.index("Table 21"):
            kind = "waveform"
        elif page < 65 or page == 65 and match.start() < text.index("Table 22"):
            kind = "threshold-source"
        else:
            kind = "alert-event"
        threshold = None
        if kind == "threshold-source":
            direction = re.search(r"\bP\s+(H|L)\b",tail[:130])
            assert direction
            threshold = "high" if direction[1] == "H" else "low"
        # Page59's final reference ID continues as SOFL_ET on page60.
        pages = [page]
        if reference == "MDC_CONC_AWAY_I":
            assert code == "152100" and page == 59
            assert "SOFL_ET" in reader.pages[59].extract_text()
            reference = "MDC_CONC_AWAY_ISOFL_ET"
            pages.append(60)
        rows.append(dict(kind=kind,identifier=code,referenceId=reference,codingSystem=system,path=path,threshold=threshold,sourcePages=pages))
merged = {}
for row in rows:
    key = tuple(row[k] for k in ["kind","identifier","referenceId","codingSystem","path","threshold"])
    if key not in merged:
        merged[key] = row
    else:
        merged[key]["sourcePages"] = sorted(set(merged[key]["sourcePages"] + row["sourcePages"]))
facts = list(merged.values())
assert len(rows) == 342 and len(facts) == 286
print(json.dumps(dict(sourceSha256=digest,sourceRows=len(rows),terms=facts,kinds=dict(Counter(r["kind"] for r in facts)))))

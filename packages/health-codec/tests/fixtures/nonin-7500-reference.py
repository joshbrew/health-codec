"""Independent synthetic ASCII contract vectors. No vendor code or patient recordings."""
import json
from pathlib import Path

readings=[]
for model in ['7500','7500FO']:
    for spo2,pulse,marker in [('098','072',False),('000','000',True),('127','511',False),('999','999',True),('---','???',True),('98',' 72',False),('   ','---',False)]:
        line=f'SPO2={spo2}  HR={pulse}'+(' *' if marker else '')+'\r\n'
        def quantity(token,lo,hi):
            token=token.strip()
            return dict(token=token,value=int(token),inDocumentedRange=lo<=int(token)<=hi) if token.isascii() and token.isdecimal() else dict(token=token)
        readings.append(dict(model=model,line=line,oxygenSaturation=quantity(spo2,0,100),pulseRate=quantity(pulse,18,321),eventMarker=marker))
result=dict(source='Python stdlib synthetic7500-family ASCII;manual token/framing/marker contract',headers=['NONIN7500 synthetic header\r\n','DATE uncertain/no offset\r\n','\r\n'],readings=readings,sourceHashes={'7500':'5a7278015122124f84c9f0c868b47bffee11915b9dcc61fad5b250de262806e2','7500FO':'5df225b881ce91f3c3abb8abe435ca54763f6b5c41dcff637db64f1a3d6e3ab1'})
Path(__file__).with_suffix('.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')

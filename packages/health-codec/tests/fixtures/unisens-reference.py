"""Independent standard-library vectors from the published Unisens layouts. No vendor runtime."""
import json,struct,math
from pathlib import Path
types={'int8':('b',[-128,-1,0,1,2,127]),'uint8':('B',[0,1,2,127,128,255]),'int16':('h',[-32768,-1,0,1,2,32767]),'uint16':('H',[0,1,2,32767,32768,65535]),'int32':('i',[-2147483648,-1,0,1,2,2147483647]),'uint32':('I',[0,1,2,2147483647,2147483648,4294967295]),'float':('f',[-0.0,1.25,-2.5,math.inf,-math.inf,math.nan]),'double':('d',[-0.0,1.25,-2.5,math.inf,-math.inf,math.nan]),'int64':('q',[-2**63,-2**53-1,0,1,2**53+1,2**63-1]),'uint64':('Q',[0,1,2**53+1,2**63,2**64-2,2**64-1])}
files={};entries=[];expected={};stamps=[0,2**53+1,-1]
for typ,(fmt,values) in types.items():
 for endian,prefix in [('LITTLE','<'),('BIG','>')]:
  for kind in ['signal','values']:
   name=f'{kind}_{typ}_{endian}.bin';data=b''
   for row in range(3):
    if kind=='values':data+=struct.pack(prefix+'q',stamps[row])
    data+=struct.pack(prefix+fmt*2,*values[row*2:row*2+2])
   files[name]=list(data);entries.append(f'<{kind}Entry id="{name}" dataType="{typ}" sampleRate="128.5" baseline="0" lsbValue="0.5" unit="uV"><binFileFormat endianess="{endian}"/><channel name="a"/><channel name="b"/></{kind}Entry>')
   expected[name]={'kind':kind,'type':typ,'values':[[str(v) for v in values[c::2]]for c in [0,1]],'stamps':[str(v)for v in stamps]if kind=='values'else None}
for endian,prefix in [('LITTLE','<'),('BIG','>')]:
 name='events_'+endian+'.bin';files[name]=list(b''.join(struct.pack(prefix+'q',t)+b'R\0\0\0'+b'\x80note\0\0\0'for t in stamps));entries.append(f'<eventEntry id="{name}" sampleRate="1000" typeLength="4" commentLength="8"><binFileFormat endianess="{endian}"/></eventEntry>')
text={
 'signal.csv':('signal','float','1,25;-2,5\r\n3,75;4,5\r\n'),
 'values.csv':('values','int64',' 9007199254740993 ;9223372036854775807;-9223372036854775808\n-1;1;2\n'),
 'events.csv':('event',None,'9007199254740993;R;"quoted; comment"\r\n-1;A;end\r\n'),
 'signal.xml':('signal','double','<signal xmlns="http://www.unisens.org/unisens2.0/signal"><sample><data>INF</data><data>-0</data></sample><sample><data>NaN</data><data>1.5</data></sample></signal>'),
 'values.xml':('values','int16','<values><value sampleStamp="1.25"><data>-2</data><data>3</data></value><value sampleStamp="9007199254740993"><data>4</data><data>5</data></value></values>'),
 'events.xml':('event',None,'<events xmlns="http://www.unisens.org/unisens2.0/events"><event sampleStamp="1.25" type="α" comment="x&amp;y"/><event sampleStamp="9007199254740993" type="R"/></events>')}
for name,(kind,typ,data)in text.items():
 files[name]=list(data.encode());fmt='<csvFileFormat separator=";" decimalSeparator=","/>'if name=='signal.csv'else'<csvFileFormat separator=";"/>'if name.endswith('.csv')else'<xmlFileFormat/>'
 dtype=f' dataType="{typ}"'if typ else'';channels='<channel name="x"/><channel name="y"/>'if kind!='event'else'';entries.append(f'<{kind}Entry id="{name}" sampleRate="1000"{dtype} baseline="1" lsbValue="2" unit="native">{fmt}{channels}</{kind}Entry>')
files['extra.log']=list(b'opaque\x00log');entries.append('<customEntry id="extra.log"><customFileFormat fileFormatName="vendor-log"/></customEntry>')
header='<unisens xmlns="http://www.unisens.org/unisens2.0" xmlns:ext="urn:test" measurementId="fixture" timestampStart="2024-11-03T01:30:00.123456789" version="2.0" ext:flag="retained"><customAttributes><customAttribute key="timeZoneId" value="America/Los_Angeles"/></customAttributes><context schemaUrl="https://invalid.example/never-fetch.xsd"/>'+''.join(entries)+'<group id="primary"><groupEntry ref="signal_int16_LITTLE.bin"/></group></unisens>'
Path(__file__).with_suffix('.json').write_text(json.dumps({'provenance':__doc__,'header':header,'files':files,'expected':expected,'entryCount':len(entries)},indent=2)+'\n')

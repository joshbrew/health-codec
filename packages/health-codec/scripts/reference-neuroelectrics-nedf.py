"""Independent stdlib binary oracle for original synthetic NEDF fixtures;no vendor code/dependencies are imported."""
import sys,json,struct,xml.etree.ElementTree as ET
from pathlib import Path
data=Path(sys.argv[1]).read_bytes();header=data[:10240].split(b'\0',1)[0];root=ET.fromstring(header);version=root.findtext('NEDFversion');eeg=root.find('EEGSettings')if version=='1.4'else root
assert version in ('1.2','1.4')
n=int(eeg.findtext('TotalNumberOfChannels'));count=int(eeg.findtext('NumberOfRecordsOfEEG'));motion=version=='1.4'and root.findtext('AccelerometerData')=='ON';stimulation=root.find('STIMSettings')is not None;offset=10240;rows=[[]for _ in range(n)];stim=[[]for _ in range(n)];acc=[[],[],[]];markers=[]
for i in range(count):
 if motion and i%5==0:
  for j,v in enumerate(struct.unpack_from('>hhh',data,offset)):acc[j].append(v)
  offset+=6
 for j in range(n):rows[j].append(int.from_bytes(data[offset:offset+3],'big',signed=True));offset+=3
 if stimulation:
  for _ in range(2):
   for j in range(n):stim[j].append(int.from_bytes(data[offset:offset+3],'big',signed=True));offset+=3
 markers.append(struct.unpack_from('>I',data,offset)[0]);offset+=4
assert offset==len(data)
result={'version':version,'samples':count,'eeg':rows,'stimulation':stim,'accelerometer':acc,'markers':markers,'bytes':offset,'vendorCodeExecuted':False};text=json.dumps(result)
if len(sys.argv)>2:Path(sys.argv[2]).write_text(text+'\n')
print(text)

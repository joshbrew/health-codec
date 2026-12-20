"""Independent stdlib XML fixture; synthetic values only. No vendor code/package or participant data."""
import json
from pathlib import Path
import xml.etree.ElementTree as ET

attrs = {'CNT':'42','TIME':'1.25000','TIME_TICK':'9223372036854775807'}
for prefix in ['FPOG','LPOG','RPOG','BPOG']:
    attrs.update({prefix+'X':'-0.12500',prefix+'Y':'1.25000',prefix+'V':'0'})
attrs.update({'FPOGS':'0.75','FPOGD':'0.5','FPOGID':'3'})
for eye in ['L','R']:
    attrs.update({eye+'PCX':'0.25',eye+'PCY':'0.75',eye+'PD':'14.5',eye+'PS':'1.1',eye+'PV':'1',eye+'EYEX':'-0.04',eye+'EYEY':'0.002',eye+'EYEZ':'0.6',eye+'PUPILD':'0.0032',eye+'PUPILV':'0'})
attrs.update({'CX':'.5','CY':'.6','CS':'0','USER':'A&B <mark> "tag"\nline','HRV':'1','GSR':'10000'})
xml=ET.tostring(ET.Element('REC',attrs),encoding='unicode',short_empty_elements=True).replace('\n','&#10;')+'\r\n'
assert ET.fromstring(xml).attrib==attrs
result={'source':'Python stdlib ElementTree, independently serialized synthetic protocol values','record':xml,'attributes':attrs,'knownFields':42}
Path(__file__).with_suffix('.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')

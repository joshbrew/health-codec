"""Independent stdlib serializer for all66 documented native fields; synthetic, no vendor code/data."""
import json
from pathlib import Path
import xml.etree.ElementTree as ET

base = Path(__file__).with_name('gazepoint-reference.json')
attrs = json.loads(base.read_text(encoding='utf-8'))['attributes']
attrs.update({
    'APOGX':'-0.25','APOGY':'1.25','APOGV':'0',
    'BKID':'17','BKDUR':'0.125','BKPMIN':'12',
    'LPMM':'3.25','LPMMV':'1','RPMM':'3.5','RPMMV':'0',
    'DIAL':'0.625','DIALV':'1','GSR':'67296','GSRV':'0',
    'HR':'53','HRV':'0','HRP':'-32768','TTL0':'1015','TTL1':'1','TTLV':'0',
    'PIXX':'0.39185','PIXY':'0.49825','PIXS':'0.18972','PIXV':'1',
    'FUTURE_MODE':'unknown & preserved',
})
record = ET.tostring(ET.Element('REC',attrs),encoding='unicode',short_empty_elements=True).replace('\n','&#10;')+'\r\n'
expected = {key: value if key in ['USER','TIME_TICK'] else float(value) for key,value in attrs.items() if key != 'FUTURE_MODE'}
assert len(expected)==66
assert ET.fromstring(record).attrib==attrs
update_attrs={'ACTIVE_ID':'2','MAX_ID':'3','X':'-1920','Y':'0','WIDTH':'1920','HEIGHT':'1080','EXT':'untouched'}
update = ET.tostring(ET.Element('UPDATE',update_attrs),encoding='unicode',short_empty_elements=True)+'\r\n'
Path(__file__).with_suffix('.json').write_text(json.dumps(dict(source='Independent Python stdlib ElementTree;synthetic2021 field values',record=record,attributes=attrs,expected=expected,update=update),indent=2)+'\n',encoding='utf-8')

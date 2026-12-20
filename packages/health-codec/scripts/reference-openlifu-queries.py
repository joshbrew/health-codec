"""DEV only:extract reviewed send_checked pairs from hash-checked upstream AST,
then serialize synthetic empty-payload reads with its pure packet class.
Does not execute component,UART,serial/USB or scientific dependency modules.
"""
import ast,base64,binascii,hashlib,importlib.util,json,sys,types
from pathlib import Path
base=Path(sys.argv[1]);source=json.loads(Path(sys.argv[2]).read_text(encoding='utf8'))
def checked(name):
 data=(base/name).read_bytes()
 assert hashlib.sha256(data).hexdigest()==source['sdk']['files'][name]['localSha256']
 return data.decode('utf8')
constants={}
for n in ast.parse(checked('io/LIFUConfig.py')).body:
 if isinstance(n,ast.Assign) and isinstance(n.value,ast.Constant) and isinstance(n.value.value,int):
  for t in n.targets:
   if isinstance(t,ast.Name):constants[t.id]=n.value.value
trees={n:ast.parse(checked('io/'+n+'.py')) for n in ['component','LIFUTXDevice','LIFUHVController']}
rows=[]
def add(component,name,file,method,command_name,kind):
 matches=[]
 for f in ast.walk(trees[file]):
  if not isinstance(f,ast.FunctionDef) or f.name!=method:continue
  for call in ast.walk(f):
   if not isinstance(call,ast.Call) or not isinstance(call.func,ast.Attribute) or call.func.attr!='send_checked':continue
   kw={k.arg:k.value for k in call.keywords};cmd=kw.get('command',call.args[0] if call.args else None)
   if isinstance(cmd,ast.Name) and cmd.id==command_name:matches.append((call,kw))
 assert len(matches)==1,(component,name,len(matches))
 call,kw=matches[0];pt=kw.get('packet_type',ast.Name(id='OW_CMD'))
 assert isinstance(pt,ast.Name)
 rows.append(dict(component=component,name=name,packetType=constants[pt.id],command=constants[command_name],args=kind,
   sourceFile='io/'+file+'.py',sourceMethod=method,sourceLine=call.lineno,
   nativeAddress=ast.unparse(kw['addr']) if 'addr'in kw else '0',nativeReserved=ast.unparse(kw['reserved']) if 'reserved'in kw else '0'))
for c in ['transmitter','console']:
 add(c,'version','component','get_version','OW_CMD_VERSION','module')
 add(c,'hardwareId','component','get_hardware_id','OW_CMD_HWID','module')
for name,method,cmd,args in [
 ('coreTemperature','get_temperature','OW_CMD_GET_TEMP','module'),('ambientTemperature','get_ambient_temperature','OW_CMD_GET_AMBIENT','module'),
 ('trigger','get_trigger_json','OW_CTRL_GET_SWTRIG','none'),('moduleCount','get_module_count','OW_CTRL_GET_MODULE_COUNT','none'),
 ('legacyModuleCount','get_module_count','OW_TX7332_DEVICE_COUNT','none'),('moduleMode','get_module_mode','OW_CTRL_GET_MODULE_MODE','module'),
 ('delayProfile','get_delay_profile','OW_CTRL_GET_DELAY_PROFILE','module'),('patternProfile','get_pattern_profile','OW_CTRL_GET_PATTERN_PROFILE','module'),
 ('preset','get_preset','OW_PRESET_GET','index'),('presetCapacity','get_preset_capacity','OW_PRESET_CAPACITY','none')]:
 add('transmitter',name,'LIFUTXDevice',method,cmd,args)
for name,method,cmd,args in [
 ('primaryTemperature','get_temperature1','OW_POWER_GET_TEMP1','none'),('secondaryTemperature','get_temperature2','OW_POWER_GET_TEMP2','none'),
 ('voltage','get_voltage','OW_POWER_GET_HV','none'),('fanSpeed','get_fan_speed','OW_POWER_GET_FAN','fan'),
 ('hvStatus','get_hv_status','OW_POWER_GET_HVON','none'),('rail12VStatus','get_12v_status','OW_POWER_GET_12VON','none'),
 ('rgb','get_rgb_led','OW_POWER_GET_RGB','none'),('voltageMonitor','get_vmon_values','OW_POWER_VMON','none'),('preset','get_preset','OW_POWER_PRESET_GET','index')]:
 add('console',name,'LIFUHVController',method,cmd,args)
assert len(rows)==23
pkg=types.ModuleType('health_codec_query_reference');pkg.__path__=[];sys.modules[pkg.__name__]=pkg
cfg=types.ModuleType(pkg.__name__+'.LIFUConfig');cfg.OW_START_BYTE=0xaa;cfg.OW_END_BYTE=0xdd;sys.modules[cfg.__name__]=cfg
checked('io/uart_packet.py')
spec=importlib.util.spec_from_file_location(pkg.__name__+'.uart_packet',base/'io/uart_packet.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
vectors=[]
for row in rows:
 for id in [1,255,256,32768,65534]:
  for selector in [0,1,255] if row['args']in ['module','index'] else [0,1] if row['args']=='fan' else [0]:
   address=selector if row['args']in ['module','fan'] else 0;reserved=selector if row['args']=='index' else 0
   raw=m.OWUartPacket(id=id,packet_type=row['packetType'],command=row['command'],addr=address,reserved=reserved,data=b'').to_bytes()
   assert len(raw)==12 and binascii.crc_hqx(raw[1:-3],65535)==int.from_bytes(raw[-3:-1],'big')
   vectors.append(dict(component=row['component'],name=row['name'],id=id,selector=selector,args=row['args'],raw=base64.b64encode(raw).decode('ascii')))
print(json.dumps(dict(sourceCommit=source['sdk']['commit'],sourceAstPairs=rows,vectors=vectors,pureUpstreamPacketClassExecuted=True,hardwareSdkImported=False)))

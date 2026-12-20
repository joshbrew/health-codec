"""Original Bertec2.57 Windows-x64 ctypes boundary. Vendor library is explicit,
never downloaded. One native thread,canonical health-wire,consumer-driven batches.
"""
import ctypes as C
import os
from pathlib import Path
import queue
import struct
import sys
import threading
import time

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'transports' / 'process' / 'python'))
from health_wire import Typed, read, write

class Failure(Exception):
    def __init__(self, code, native_status=None):
        self.code, self.native_status = code, native_status

def integer(value, low=0, high=2147483647):
    if type(value) is not int or not low <= value <= high: raise Failure('input')
    return value

class Info(C.Structure):
    _pack_ = 8
    _fields_ = [('fwVersion', C.c_ushort), ('prVersionMajor', C.c_ubyte), ('prVersionMinor', C.c_ubyte), ('status', C.c_int), ('samplingFreq', C.c_ushort), ('hwid', C.c_ushort), ('serial', C.c_char*32), ('model', C.c_char*32), ('channelCount', C.c_int), ('has64BitTimestamp', C.c_bool), ('hasAuxSyncPins', C.c_bool), ('dimensionWidth', C.c_float), ('dimensionHeight', C.c_float), ('offsetX', C.c_float), ('offsetY', C.c_float), ('offsetZ', C.c_float), ('channelNames', (C.c_char*16)*32)]

class Channels(C.Structure):
    _pack_ = 8
    _fields_ = [('count', C.c_int), ('data', C.c_float*32)]

class Additional(C.Structure):
    _pack_ = 8
    _fields_ = [('timestamp', C.c_uint64), ('eventCounter', C.c_uint64), ('frameCounter', C.c_uint64), ('auxData', C.c_ubyte), ('syncData', C.c_ubyte)]

class DeviceData(C.Structure):
    _pack_ = 8
    _fields_ = [('channelData', Channels), ('additionalData', Additional)]

class Frame(C.Structure):
    _pack_ = 8
    _fields_ = [('deviceCount', C.c_int), ('device', DeviceData*0)]

class Control(C.Structure):
    _pack_ = 8
    _fields_ = [('size', C.c_int), ('syncPinMode', C.c_int), ('auxPinMode', C.c_int), ('internalClockSource', C.c_int), ('internalClockFrequency', C.c_float), ('deviceFilterBitmask', C.c_uint)]

def check_layout():
    if (C.sizeof(Info), C.sizeof(Channels), C.sizeof(Additional), C.sizeof(DeviceData), C.sizeof(Frame), Frame.device.offset, DeviceData.additionalData.offset, C.sizeof(Control)) != (616,132,32,168,8,8,136,24): raise Failure('backend-version')

def info_bytes(info):
    raw=bytearray(bytes(info))
    raw[82:84]=bytes(2)
    raw[104+info.channelCount*16:616]=bytes(512-info.channelCount*16)
    for at,size in [(12,32),(44,32)]+[(104+i*16,16) for i in range(info.channelCount)]:
        end=raw.find(0,at,at+size)
        if end>=0:raw[end:at+size]=bytes(at+size-end)
    return bytes(raw)

def load(path):
    if sys.platform != 'win32' or C.sizeof(C.c_void_p) != 8: raise Failure('backend-version')
    if not isinstance(path,str) or not os.path.isabs(path) or not os.path.isfile(path): raise Failure('backend-missing')
    directory = os.add_dll_directory(str(Path(path).parent))
    try: return C.CDLL(path), directory
    except Exception:
        directory.close()
        raise Failure('backend-missing')

def bind(lib, name, result, args):
    try: fn = getattr(lib, 'bertec_'+name)
    except Exception: raise Failure('backend-version')
    fn.restype, fn.argtypes = result, args
    return fn

class Session:
    def __init__(self, options, library=None):
        check_layout()
        self.options, self.handle, self.buffer, self.directory = options, None, None, None
        self.started = self.streaming = self.closed = False
        self.serials = options['serialNumbers']
        if not isinstance(self.serials,list) or not 1 <= len(self.serials) <= 32 or len(set(self.serials)) != len(self.serials) or any(not isinstance(s,str) or not 1 <= len(s) <= 31 or '\x00' in s for s in self.serials): raise Failure('input')
        self.batch = integer(options['batchFrames'],1,256)
        self.capacity = integer(options['capacityFrames'],128,8192)
        selected=options.get('streamControl',{})
        if not isinstance(selected,dict) or set(selected)-{'syncPinMode','auxPinMode'}: raise Failure('input')
        sync=integer(selected.get('syncPinMode',0),0,35)
        aux=integer(selected.get('auxPinMode',0),0,35)
        if sync not in (0,1,3,5,6,32,33,34,35) or aux not in (0,32,33,34,35) or (sync==1 and aux!=0) or (sync==5 and aux==0): raise Failure('input')
        for name in ('averaging','lowpassFiltering'):
            if name in options: integer(options[name],1,4096)
        if sync in (3,5,6) and any(options.get(name,1)>1 for name in ('averaging','lowpassFiltering')): raise Failure('input')
        if library is None: library, self.directory = load(options['libraryPath'])
        self.library = library
        self.api = {}
        handle = C.c_void_p
        signatures = {'LibraryVersion':(C.c_uint,[]),'Init':(handle,[]),'Close':(C.c_int,[handle]),'Start':(C.c_int,[handle]),'Stop':(C.c_int,[handle]),'GetStatus':(C.c_int,[handle]),'GetDeviceCount':(C.c_int,[handle]),'GetDeviceInfo':(C.c_int,[handle,C.c_int,C.c_void_p,C.c_size_t]),'ChangeMaxBufferedDataSize':(C.c_int,[handle,C.c_int]),'GetMaxBufferedDataSize':(C.c_int,[handle]),'StartDataStream':(C.c_int,[handle,C.c_void_p]),'StopDataStream':(C.c_int,[handle]),'CanStartDataStream':(C.c_int,[handle,C.c_void_p]),'GetCurrentDataStreamControl':(C.c_int,[handle,C.c_void_p,C.c_size_t]),'AllocateReadBufferedData':(C.c_void_p,[handle,C.c_void_p]),'FreeAllocatedReadBufferedData':(C.c_int,[handle,C.c_void_p]),'ReadBufferedDataStream':(C.c_int,[handle,C.c_void_p,C.c_size_t]),'SetEnableAutozero':(C.c_int,[handle,C.c_int]),'GetEnableAutozero':(C.c_int,[handle]),'GetAutozeroState':(C.c_int,[handle]),'GetAveraging':(C.c_int,[handle]),'GetLowpassFiltering':(C.c_int,[handle]),'GetComputedChannelsFlags':(C.c_int,[handle]),'GetBufferedDataAvailable':(C.c_int,[handle]),'GetLastBufferedFrameCounterValue':(C.c_uint64,[handle]),'ZeroNow':(C.c_int,[handle]),'DeviceDataRate':(C.c_int,[handle,C.c_int,C.c_void_p,C.c_void_p]),'ReadCurrentSyncPulseRate':(C.c_int,[handle,C.c_int,C.c_void_p,C.c_void_p]),'EffectiveDataRate':(C.c_int,[handle,C.c_void_p,C.c_void_p])}
        try:
            for name,(result,args) in signatures.items(): self.api[name] = bind(library,name,result,args)
            if self.api['LibraryVersion']() != 0x257: raise Failure('backend-version')
            self.handle = self.api['Init']()
            if not self.handle: raise Failure('backend')
            self.ok('ChangeMaxBufferedDataSize',self.capacity)
            # No immediate tare is performed. Automatic zeroing is an explicit acquisition policy.
            if type(options['autoZero']) is not bool: raise Failure('input')
            self.ok('SetEnableAutozero',1 if options['autoZero'] else 0)
            self.started = True
            self.ok('Start')
            end = time.monotonic()+integer(options['discoveryTimeoutMs'],1,120000)/1000
            while True:
                status = self.api['GetStatus'](self.handle)
                if status == -50: break
                if status not in (-45,-46,0): raise Failure('device',status)
                if time.monotonic() >= end: raise Failure('deadline')
                time.sleep(0.05)
            self.infos = self.inspect_infos()
            if set(i.serial.decode('utf8','replace') for i in self.infos) != set(self.serials): raise Failure('ownership')
            if (sync not in (0,1) or aux!=0) and any(not i.hasAuxSyncPins for i in self.infos): raise Failure('unsupported')
            # No stream-buffer data is delivered until StartDataStream. Configure
            # requested filters once;live mutation would mix old/new semantics.
            for key,name in [('averaging','SetAveraging'),('lowpassFiltering','SetLowpassFiltering')]:
                if key in options:
                    self.api[name]=bind(library,name,C.c_int,[handle,C.c_int])
                    self.ok(name,options[key])
            control = Control(24,sync,aux,0,0,0)
            self.ok('CanStartDataStream',C.byref(control))
            self.streaming = True
            self.ok('StartDataStream',C.byref(control))
            actual = Control()
            self.ok('GetCurrentDataStreamControl',C.byref(actual),24)
            if actual.size != 24 or actual.syncPinMode != sync or actual.auxPinMode != aux or actual.deviceFilterBitmask not in (0,0xffffffff): raise Failure('backend-version')
            self.size = C.c_size_t()
            self.buffer = self.api['AllocateReadBufferedData'](self.handle,C.byref(self.size))
            if not self.buffer or self.size.value != 8+168*len(self.infos): raise Failure('backend-version')
            self.meta = {'profile':'bertec-2.57-le-pack8','libraryVersion':0x257,'rawDeviceInfos':[info_bytes(i) for i in self.infos],'control':{name:getattr(actual,name) for name,_ in Control._fields_},'settings':{'averaging':self.api['GetAveraging'](self.handle),'lowpassFiltering':self.api['GetLowpassFiltering'](self.handle),'autozeroEnabled':self.api['GetEnableAutozero'](self.handle),'computedChannelsFlags':self.api['GetComputedChannelsFlags'](self.handle),'maxBufferedFrames':self.api['GetMaxBufferedDataSize'](self.handle)},'memorySnapshot':'defined-fields-zero-padding'}
            if self.meta['settings']['autozeroEnabled'] != int(options['autoZero']) or self.meta['settings']['maxBufferedFrames'] != self.capacity: raise Failure('device')
            for key in ('averaging','lowpassFiltering'):
                if key in options:
                    effective=self.meta['settings'][key]
                    if (options[key]>1 and effective!=options[key]) or (options[key]==1 and effective not in (0,1)): raise Failure('device')
        except Exception:
            self.close()
            raise

    def ok(self,name,*args):
        result = self.api[name](self.handle,*args)
        if result != 0: raise Failure('device',result)
        return result

    def inspect_infos(self):
        count = self.api['GetDeviceCount'](self.handle)
        if type(count) is not int or not 1 <= count <= 32:raise Failure('device',count)
        infos=[]
        for index in range(count):
            info=Info()
            self.ok('GetDeviceInfo',index,C.byref(info),616)
            if not 1 <= info.channelCount <= 32 or info.status != 0: raise Failure('device',info.status)
            infos.append(info)
        return infos

    def current_control(self):
        value=Control()
        self.ok('GetCurrentDataStreamControl',C.byref(value),24)
        if value.size!=24: raise Failure('backend-version')
        return {name:getattr(value,name) for name,_ in Control._fields_}

    def settings(self):
        result={key:self.api[name](self.handle) for key,name in [('averaging','GetAveraging'),('lowpassFiltering','GetLowpassFiltering'),('autozeroEnabled','GetEnableAutozero'),('computedChannelsFlags','GetComputedChannelsFlags'),('maxBufferedFrames','GetMaxBufferedDataSize')]}
        for value in result.values():
            if value<0: raise Failure('device',value)
        return result

    def check_contract(self):
        # A snapshot must never label frames collected under different settings.
        if self.current_control()!=self.meta['control'] or self.settings()!=self.meta['settings']: raise Failure('ownership')

    def pull(self):
        self.check_contract()
        status=self.api['GetStatus'](self.handle)
        if status not in (0,-50,-51,-52,-551): raise Failure('device',status)
        infos=self.inspect_infos()
        if len(infos)!=len(self.infos) or any((i.serial,i.channelCount,i.hwid,i.fwVersion,i.has64BitTimestamp,i.hasAuxSyncPins,bytes(i.channelNames))!=(j.serial,j.channelCount,j.hwid,j.fwVersion,j.has64BitTimestamp,j.hasAuxSyncPins,bytes(j.channelNames)) for i,j in zip(infos,self.infos)): raise Failure('ownership')
        result=bytearray()
        for _ in range(self.batch):
            rc=self.api['ReadBufferedDataStream'](self.handle,self.buffer,self.size.value)
            if rc < 0: raise Failure('device',rc)
            if rc == 0: break
            if rc != 1: raise Failure('backend-version')
            raw=bytearray(C.string_at(self.buffer,self.size.value))
            if struct.unpack_from('<i',raw)[0] != len(self.infos): raise Failure('format')
            raw[4:8]=bytes(4)
            for index,info in enumerate(self.infos):
                at=8+168*index
                if struct.unpack_from('<i',raw,at)[0] != info.channelCount: raise Failure('format')
                raw[at+4+4*info.channelCount:at+136]=bytes(132-4*info.channelCount)
                raw[at+162:at+168]=bytes(6)
            result.extend(raw)
        status=self.api['GetStatus'](self.handle)
        if status not in (0,-50,-51,-52,-551): raise Failure('device',status)
        self.check_contract()
        return {'bytes':Typed('u8',result)} if result else None

    def command(self,method,args):
        if not isinstance(args,dict): raise Failure('input')
        if method in ('currentControl','settings'):
            if args: raise Failure('input')
            return self.current_control() if method=='currentControl' else self.settings()
        if method in ('zeroLevelNoise','frequencyGenerationLimits'):
            keys={'deviceIndex','channelIndex'} if method=='zeroLevelNoise' else {'deviceIndex'}
            if set(args)!=keys: raise Failure('input')
            index=integer(args['deviceIndex'],0,len(self.infos)-1)
            if method=='zeroLevelNoise':
                channel=integer(args['channelIndex'],0,self.infos[index].channelCount-1)
                fn=bind(self.library,'GetZeroLevelNoiseValue',C.c_float,[C.c_void_p,C.c_int,C.c_int])
                # Negative native values mean no valid zero/noise result;keep
                # them visible rather than inventing a physical measurement.
                return fn(self.handle,index,channel)
            minimum,maximum=C.c_float(),C.c_float()
            fn=bind(self.library,'GetFrequencyGenerationLimits',C.c_int,[C.c_void_p,C.c_int,C.c_int,C.c_void_p,C.c_void_p])
            rc=fn(self.handle,index,0,C.byref(minimum),C.byref(maximum))
            if rc!=0: raise Failure('device',rc)
            return {'minimumHz':minimum.value,'maximumHz':maximum.value}
        simple={'status':'GetStatus','bufferedFrames':'GetBufferedDataAvailable','autozeroState':'GetAutozeroState'}
        if method in simple:
            if args: raise Failure('input')
            return self.api[simple[method]](self.handle)
        if method=='lastBufferedFrameCounter':
            if args: raise Failure('input')
            return {'value':Typed('u64',struct.pack('<Q',self.api['GetLastBufferedFrameCounterValue'](self.handle)))}
        if method=='zeroNow':
            if args: raise Failure('input')
            self.ok('ZeroNow')
            return {'nativeStatus':0}
        names={'deviceDataRate':'DeviceDataRate','syncPulseRate':'ReadCurrentSyncPulseRate','effectiveDataRate':'EffectiveDataRate'}
        if method not in names: raise Failure('unsupported')
        hz,updated=C.c_float(),C.c_uint64()
        if method=='effectiveDataRate':
            if args: raise Failure('input')
            self.ok(names[method],C.byref(hz),C.byref(updated))
        else:
            if set(args)!=set(['deviceIndex']): raise Failure('input')
            self.ok(names[method],integer(args['deviceIndex'],0,len(self.infos)-1),C.byref(hz),C.byref(updated))
        return {'hz':hz.value,'updatedWhen':Typed('u64',struct.pack('<Q',updated.value))}

    def close(self):
        if self.closed: return self.report
        self.closed=True
        report={'forced':False,'streamStopped':not self.streaming,'acquisitionStopped':not self.started,'handleClosed':self.handle is None}
        if self.handle:
            for name,field,needed,args in [('StopDataStream','streamStopped',self.streaming,()),('Stop','acquisitionStopped',self.started,()),('FreeAllocatedReadBufferedData',None,self.buffer is not None,(self.buffer,)),('Close','handleClosed',True,())]:
                if not needed: continue
                try:
                    rc=self.api[name](self.handle,*args)
                    if field: report[field]=rc==0
                    if rc!=0: report['nativeStatus']=rc;report['forced']=True
                except Exception: report['forced']=True
        if self.directory:
            self.directory.close()
        self.report=report
        return report

def main(session_factory=Session):
    pipe,wire=sys.stdin.buffer,sys.stdout.buffer
    session=None
    try:
        first=read(pipe,65536)
        if not first or first.get('method')!='init': raise Failure('input')
        options=first.get('args',{})
        session=session_factory(options)
        write(wire,{'id':first['id'],'value':session.meta})
        commands=queue.Queue(maxsize=1)
        def reader():
            try:
                while True:
                    value=read(pipe,65536);commands.put(value)
                    if value is None or value.get('method')=='close': return
            except Exception:
                commands.put(None)
        threading.Thread(target=reader,daemon=True).start()
        while True:
            try: request=commands.get(timeout=integer(options['leaseMs'],1000,60000)/1000)
            except queue.Empty: break
            if request is None: break
            method=request.get('method');integer(request['id'],1)
            if method=='close':
                write(wire,{'id':request['id'],'value':session.close()});session=None;break
            value=session.pull() if method=='read' else session.command(method,request.get('args',{}))
            write(wire,{'id':request['id'],'value':value})
    except Exception as error:
        cleanup=None
        if session:
            try: cleanup=session.close()
            except Exception: pass
            session=None
        try: write(wire,{'type':'failed',**({'cleanup':cleanup} if cleanup is not None else {}),'error':{'code':error.code if isinstance(error,Failure) else 'backend',**({'nativeStatus':error.native_status} if isinstance(error,Failure) and error.native_status is not None else {})}})
        except Exception: pass
    finally:
        if session:
            try: session.close()
            except Exception: pass

if __name__=='__main__':main()

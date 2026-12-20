"""One selected manager on the process main thread;callbacks only copy bounded data.
No vendor Python/NumPy/MNE imports. Native pointers never escape their callback.
"""
from collections import deque
import ctypes as C
import os
from pathlib import Path
import stat
import sys
import threading
import time
from abi import ABI, Failure, Version, DeviceInfo, Battery, ChargingSettings, BleDevice, Annotation, CoreConfig, TYPES
from abi import VoidCallback, BoolCallback, ChunkCallback, BatteryCallback, integer, cstring, version
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'transports' / 'process' / 'python'))
from health_wire import Typed, BigInt
QUARANTINED = []
RATES = [16000,8000,4000,2000,1000,500,250]
GAINS = [1,2,4,6,8,12]
IMPEDANCE = ['off','hz7_8','hz31_2','sampleRateDiv4']


def text_bytes(raw, encoding='utf-8'):
    try: value = raw.decode(encoding)
    except UnicodeError: value = None
    return {'bytes': Typed('u8', raw), 'text': value, 'encodingValid': value is not None}


class Session:
    def __init__(self, options, api=None, settle_sleep=time.sleep):
        self.o, self.api = options, api or ABI(options['libraryPath'])
        self.settle_sleep = settle_sleep
        self.lock, self.records, self.first = threading.Lock(), deque(), threading.Event()
        self.initialized = self.closed = self.closing = self.pending = False
        self.manager = None
        self.fatal = self.report = self.meta = None
        self.callbacks = []
        self.future_lock = threading.Lock()
        self.future = None
        self.future_token = 0
        self.void_future = VoidCallback(lambda token:self.complete_future(token,True))
        self.bool_future = BoolCallback(lambda value,token:self.complete_future(token,bool(value)))
        self.callbacks.extend([self.void_future,self.bool_future])
        self.accepting = True
        self.paused = False
        self.episode = 0
        self.grants = options.get('controls',[])
        if not isinstance(self.grants,list) or any(x not in ('annotate','clearAnnotations','charging','stream')for x in self.grants) or len(set(self.grants))!=len(self.grants):raise Failure('input')
        self.kinds = None
        self.wake_fault = None
        self.bytes = self.peak_bytes = self.peak_count = self.received = self.delivered = self.discarded = 0
        self.battery_updates = 0
        self.last_battery = None
        self.start_attempted = self.started = False
        self.timeout = integer(options['transitionTimeoutMs'], 1, 120000)/1000
        self.max_records = integer(options['maxBufferedChunks'], 1, 8192)
        self.max_bytes = integer(options['maxBufferedBytes'], 4096, 67108864)
        self.max_chunk = integer(options['maxChunkBytes'], 1024, 4194304)
        self.max_samples = integer(options['maxSamples'], 1, 65536)
        self.max_values = integer(options['maxValues'], 1, 1048576)
        try:
            if options['operation'] == 'inspect':
                self.result = self.api.runtime(); return
            self.api.checked('core_init'); self.initialized = True
            if options.get('coreConfig') is not None:self.configure_core(options['coreConfig'])
            if options['operation'] == 'discover':
                self.result = self.discover(); return
            self.manager = self.api.call('eeg_manager_new')
            if not self.manager: raise Failure('device')
            self.transition('connect', options['deviceName'].encode('ascii'), boolean=True)
            if not self.api.call('eeg_manager_is_connected', self.manager): raise Failure('device')
            self.info = self.device_info()
            if options['operation']=='init'and self.info['serialNumber'] != options['expectedSerial']: raise Failure('ownership')
            self.features_info=self.native_info
            features_ptr = self.api.call('core_device_features_get', C.byref(self.features_info))
            if not features_ptr: raise Failure('device')
            self.features = {
                'accelerometer': bool(self.api.call('core_device_features_has_accel', features_ptr)),
                'gyroscope': bool(self.api.call('core_device_features_has_gyro', features_ptr)),
                'bipolar': bool(self.api.call('core_device_features_is_bipolar', features_ptr)),
                'electrodeCount': int(self.api.call('core_device_features_electrode_count', features_ptr)),
            }
            if options['operation']=='inspectDevice':
                self.result={'runtime':self.api.runtime(),'deviceName':options['deviceName'],
                             'deviceInfo':self.info,'features':self.features,'coreConfig':self.config()}
                return
            self.configure_capture()
            self.chunk_cb = ChunkCallback(self.accept_chunk)
            self.battery_cb = BatteryCallback(self.accept_battery)
            self.disconnect_cb = VoidCallback(lambda _: self.fault('device'))
            self.callbacks.extend([self.chunk_cb,self.battery_cb,self.disconnect_cb])
            self.api.call('eeg_manager_set_callback_chunk',self.manager,self.chunk_cb,None)
            self.api.call('eeg_manager_set_callback_battery',self.manager,self.battery_cb,None)
            self.api.call('eeg_manager_set_callback_disconnect',self.manager,self.disconnect_cb,None)
            self.start_attempted = True
            self.transition('start_stream')
            self.started = bool(self.api.call('eeg_manager_is_streaming',self.manager))
            if not self.started: raise Failure('device')
            # The pinned wrapper queries row types from inside its callback.
            # Do this only for the first callback;subsequent callbacks make no manager calls.
            if not self.first.wait(self.timeout): raise Failure('deadline')
            with self.lock:
                self.check(); kinds = list(self.kinds)
            channels = self.map_channels(kinds)
            self.rate_code = int(self.api.call('eeg_manager_get_sample_frequency',self.manager))
            if self.rate_code not in range(7):raise Failure('format')
            rate = RATES[self.rate_code]
            if rate != options['sampleRateHz']: raise Failure('format')
            self.meta = {'profile':'brainaccess-python-3.6.1','source':options['source'],
                'deviceName':options['deviceName'],'sdkVersion':'3.6.1','coreVersion':self.api.version,
                'sizeTBits':64,'deviceInfo':self.info,'features':self.features,'sampleRateHz':rate,
                'measurementMode':'voltage'if options.get('impedanceMode','off')=='off'else'impedance-excitation','channels':channels}
            self.result = {'metadata':self.meta,'runtime':self.api.runtime(),'limits':self.limits()}
        except Exception as error:
            report=self.close()
            error.cleanup_report=report
            raise

    def limits(self):
        return {k:self.o[k] for k in ('maxBufferedChunks','maxBufferedBytes','maxChunkBytes','maxSamples','maxValues')}

    def transition(self, method, *args, boolean=False, timeout=None):
        event, result = threading.Event(), []
        with self.future_lock:
            self.future_token=integer(self.future_token+1,1,9007199254740991)
            token=self.future_token
            self.future=(token,event,result)
        callback = self.bool_future if boolean else self.void_future
        self.pending = True
        status = int(self.api.call('eeg_manager_'+method,self.manager,*args,callback,token))
        if status != 0:
            self.pending=False
            with self.future_lock:self.future=None
            raise Failure('device',status)
        if not event.wait(self.timeout if timeout is None else timeout): raise Failure('deadline')
        self.pending = False
        with self.future_lock:self.future=None
        if not result[0]: raise Failure('device')

    def complete_future(self,token,value):
        # Two callbacks for the entire manager lifetime. Stale/duplicate native
        # completions cannot settle a newer operation or grow retained storage.
        with self.future_lock:
            if self.future and self.future[0]==token and not self.future[2]:
                self.future[2].append(value);self.future[1].set()

    def configure_core(self,patch):
        fields={'logBufferSize':'log_buffer_size','logPath':'log_path','logLevel':'log_level',
                'appendLogs':'append_logs','timestampsEnabled':'timestamps_enabled','autoflush':'autoflush',
                'threadIdsEnabled':'thread_ids_enabled','chunkSize':'chunk_size','enableLogs':'enable_logs','adapterIndex':'adapter_index'}
        if not isinstance(patch,dict)or not patch or not set(patch)<=set(fields):raise Failure('input')
        cfg=CoreConfig();self.api.checked('core_get_config',C.byref(cfg))
        expected={}
        for key,value in patch.items():
            if key=='logPath':
                if not isinstance(value,str)or not Path(value).is_absolute()or '\0'in value:raise Failure('input')
                value=value.encode('utf-8')
                if not 1<=len(value)<=199:raise Failure('input')
            elif key in ('appendLogs','timestampsEnabled','autoflush','threadIdsEnabled','enableLogs'):
                if type(value)is not bool:raise Failure('input')
            else:
                bounds={'logBufferSize':(1,16777216),'logLevel':(0,4),'chunkSize':(1,100),'adapterIndex':(0,255)}
                integer(value,*bounds[key])
            setattr(cfg,fields[key],value);expected[fields[key]]=value
        self.api.checked('core_set_config',C.byref(cfg))
        readback=CoreConfig();self.api.checked('core_get_config',C.byref(readback))
        if any(getattr(readback,k)!=v for k,v in expected.items()):raise Failure('format')

    def configure_capture(self):
        rows=self.o['channels'];seen=set();biases=[]
        if not isinstance(rows,list)or not 1<=len(rows)<=256:raise Failure('input')
        for row in rows:
            if not isinstance(row,dict)or not set(row)<={'channelId','label','enabled','gain','bias'}:raise Failure('input')
            channel=integer(row['channelId'],0,65535)
            if channel in seen:raise Failure('input')
            seen.add(channel)
            enabled=row.get('enabled',True)
            if type(enabled)is not bool:raise Failure('input')
            measurement=1<=channel<=self.features['electrodeCount']
            if 'gain'in row and (not measurement or type(row['gain'])is not int or row['gain']not in GAINS):raise Failure('input')
            if 'bias'in row:
                if row['bias']is not True or not measurement or not enabled:raise Failure('input')
                biases.append(channel)
        if len(biases)>1:raise Failure('input')
        impedance=self.o.get('impedanceMode','off')
        if impedance not in IMPEDANCE or(impedance!='off'and not biases):raise Failure('input')
        for row in rows:
            self.api.call('eeg_manager_set_channel_enabled',self.manager,row['channelId'],row.get('enabled',True))
            if 'gain'in row:self.api.call('eeg_manager_set_channel_gain',self.manager,row['channelId'],GAINS.index(row['gain']))
            if row.get('bias'):self.api.call('eeg_manager_set_channel_bias',self.manager,row['channelId'])
        self.api.call('eeg_manager_set_impedance_mode',self.manager,IMPEDANCE.index(impedance))
        if type(self.o['sampleRateHz'])is not int or self.o['sampleRateHz']not in RATES:raise Failure('input')
        self.api.checked('eeg_manager_set_data_stream_rate',self.manager,RATES.index(self.o['sampleRateHz']))
        self.transition('load_config')

    def fault(self, code):
        with self.lock:
            if self.closing or self.closed: return
            self.fatal = self.fatal or code
            self.first.set()
        if self.wake_fault: self.wake_fault()

    def check(self):
        if self.fatal: raise Failure(self.fatal)
        if self.closed or self.closing: raise Failure('device')

    def device_info(self):
        p = self.api.call('eeg_manager_get_device_info',self.manager)
        if not p: raise Failure('device')
        self.native_info = DeviceInfo.from_buffer_copy(C.string_at(p,C.sizeof(DeviceInfo)))
        d = self.native_info
        return {'model':int(d.model),'hardwareVersion':version(d.hardware),'firmwareVersion':version(d.firmware),
                'serialNumber':BigInt(d.serial),'samplesPerPacket':integer(int(d.samples),1,65536)}

    def map_channels(self,kinds):
        n=self.features['electrodeCount']
        labels={r['channelId']:r['label'] for r in self.o['channels']}
        candidates={0,2625,2049,*labels}
        for base in (1,513,1025,1537): candidates.update(base+i for i in range(n))
        if self.features['accelerometer']: candidates.update((2561,2562,2563))
        if self.features['gyroscope']: candidates.update((2497,2498,2499))
        rows={}
        for channel in sorted(candidates):
            index=int(self.api.call('eeg_manager_get_channel_index',self.manager,channel))
            if index == (1<<64)-1: continue
            if not 0<=index<len(kinds) or index in rows: raise Failure('format')
            rows[index]={'channelId':channel,'index':index,'dtype':TYPES[kinds[index]][2],
                         'label':labels.get(channel,'channel-'+str(channel))}
        if len(rows)!=len(kinds) or any(i not in rows for i in range(len(kinds))): raise Failure('format')
        observed={r['channelId']for r in rows.values()}
        if any((r['channelId']in observed)!=r.get('enabled',True)for r in self.o['channels']):raise Failure('format')
        return [rows[i]for i in range(len(kinds))]

    def accept_chunk(self,pointers,count,_):
        try:
            received=time.monotonic_ns()
            with self.lock:
                if self.closed or self.closing or self.fatal or not self.accepting: return
                if not 1<=int(count)<=self.max_samples:raise Failure('capacity')
                if self.kinds is None:
                    ptr, length=C.POINTER(C.c_uint8)(),C.c_size_t()
                    self.api.call('eeg_manager_get_stream_channel_data_types',self.manager,C.byref(ptr),C.byref(length))
                    integer(int(length.value),1,256)
                    if not ptr: raise Failure('format')
                    kinds=[int(ptr[i])for i in range(length.value)]
                    if any(k not in range(4)for k in kinds): raise Failure('format')
                    self.kinds=kinds
                if not pointers or len(self.kinds)*count>self.max_values: raise Failure('capacity')
                size=sum(C.sizeof(TYPES[k][0])*count for k in self.kinds)
                cost=size+512+64*len(self.kinds)
                if size>self.max_chunk or len(self.records)>=self.max_records or cost>self.max_bytes-self.bytes: raise Failure('capacity')
                rows=[]
                for i,k in enumerate(self.kinds):
                    if not pointers[i]: raise Failure('format')
                    rows.append(Typed(TYPES[k][1],C.string_at(pointers[i],C.sizeof(TYPES[k][0])*count)))
                if self.received>=9007199254740991: raise Failure('capacity')
                record={'source':self.o['source'],'sequence':self.received,'sampleCount':int(count),
                        'receivedTimeNs':BigInt(received),'rows':rows}
                self.records.append((record,cost));self.received+=1;self.bytes+=cost
                self.peak_count=max(self.peak_count,len(self.records));self.peak_bytes=max(self.peak_bytes,self.bytes)
                self.first.set()
        except Exception as error: self.fault(error.code if isinstance(error,Failure)else'format')

    def accept_battery(self,pointer,_):
        try:
            with self.lock:
                if self.closed or self.closing: return
                if not pointer: raise Failure('format')
                b=pointer.contents
                copied={'level':int(b.level),'isChargerConnected':bool(b.charger),'isCharging':bool(b.charging),
                        'receivedTimeNs':BigInt(time.monotonic_ns())}
                self.battery_updates+=1;self.last_battery=copied
        except Exception: self.fault('format')

    def queue_stats(self):
        with self.lock:
            return {'queuedChunks':len(self.records),'queuedBytes':self.bytes,'peakQueuedChunks':self.peak_count,
                    'peakQueuedBytes':self.peak_bytes,'admittedChunks':self.received,'deliveredChunks':self.delivered,
                    'discardedChunks':self.discarded,'batteryUpdates':self.battery_updates,'failure':self.fatal}

    def verify(self):
        self.check()
        if not self.api.call('eeg_manager_is_connected',self.manager): raise Failure('device')
        if self.device_info()!=self.info: raise Failure('ownership')

    def pull(self):
        self.verify()
        with self.lock:
            self.check()
            if not self.records: return None
            record,cost=self.records.popleft();self.bytes-=cost;self.delivered+=1
            return record

    def config(self):
        cfg=CoreConfig();self.api.checked('core_get_config',C.byref(cfg))
        raw=lambda field:C.string_at(C.addressof(cfg)+getattr(CoreConfig,field).offset,200)
        return {'logBufferSize':BigInt(cfg.log_buffer_size),'logPath':text_bytes(raw('log_path')),
                'logLevel':int(cfg.log_level),'appendLogs':bool(cfg.append_logs),'timestampsEnabled':bool(cfg.timestamps_enabled),
                'autoflush':bool(cfg.autoflush),'threadIdsEnabled':bool(cfg.thread_ids_enabled),'chunkSize':BigInt(cfg.chunk_size),
                'enableLogs':bool(cfg.enable_logs),'updatePath':text_bytes(raw('update_path')),'adapterIndex':int(cfg.adapter_index)}

    def discover(self):
        ptr,count=C.POINTER(BleDevice)(),C.c_size_t()
        self.api.checked('core_scan',C.byref(ptr),C.byref(count))
        if not 0<=int(count.value)<=integer(self.o['maxDevices'],1,256):raise Failure('capacity')
        if count.value and not ptr: raise Failure('format')
        return {'runtime':self.api.runtime(),'coreConfig':self.config(),'devices':[
            {'name':text_bytes(cstring(ptr[i].name,256)),'macAddress':text_bytes(cstring(ptr[i].mac,256))}for i in range(count.value)]}

    def annotations(self,args):
        offset,limit=integer(args.get('offset',0),0,4096),integer(args.get('limit',256),1,256)
        ptr,count=C.POINTER(Annotation)(),C.c_size_t()
        self.api.call('eeg_manager_get_annotations',self.manager,C.byref(ptr),C.byref(count))
        if not 0<=int(count.value)<=4096:raise Failure('capacity')
        if count.value and not ptr: raise Failure('format')
        records=[];size=0
        for i in range(offset,min(count.value,offset+limit)):
            item=ptr[i];raw=cstring(item.text,1024);size+=len(raw)
            if size>262144: raise Failure('capacity')
            records.append({'sampleNumber':BigInt(item.sample),'annotation':text_bytes(raw,'ascii')})
        return {'total':int(count.value),'offset':offset,'nextOffset':offset+len(records),'records':records,
                'clock':'device-sample-number-no-utc','source':self.o['source']}

    def read_log(self,args):
        expected=self.o.get('logPath')
        if not expected: raise Failure('unsupported')
        offset,maximum=integer(args.get('offset',0),0,9007199254740991),integer(args.get('maxBytes',65536),1,1048576)
        cfg=self.config();raw=cfg['logPath']['bytes'].raw.split(b'\0',1)[0]
        try: actual=raw.decode('utf-8')
        except UnicodeError: raise Failure('format')
        if not actual or Path(actual).resolve()!=Path(expected).resolve() or Path(expected).is_symlink(): raise Failure('ownership')
        try:
            fd=os.open(expected,os.O_RDONLY|getattr(os,'O_NOFOLLOW',0)|getattr(os,'O_BINARY',0))
        except FileNotFoundError: return {'exists':False,'offset':offset,'nextOffset':offset,'bytes':Typed('u8',b''),'sizeAtRead':BigInt(0),'modifiedTimeNs':None,'eof':True}
        with os.fdopen(fd,'rb')as f:
            info=os.fstat(f.fileno())
            if not stat.S_ISREG(info.st_mode): raise Failure('input')
            f.seek(offset);data=f.read(maximum)
            return {'exists':True,'offset':offset,'nextOffset':offset+len(data),'bytes':Typed('u8',data),
                    'sizeAtRead':BigInt(info.st_size),'modifiedTimeNs':BigInt(info.st_mtime_ns),'eof':offset+len(data)>=info.st_size}

    def command(self,method,args):
        if method=='read': return self.pull()
        self.verify()
        if method=='getCoreConfig': return self.config()
        if method=='getChargingSettings':return self.charging()
        grants={'annotate':'annotate','clearAnnotations':'clearAnnotations','setChargingSettings':'charging','pause':'stream','resume':'stream'}
        if method in grants:
            if grants[method]not in self.grants:raise Failure('unsupported')
            if method in ('pause','resume'):return self.stream_control(method)
            if method=='annotate':
                value=args.get('text')
                if not isinstance(value,str)or not 1<=len(value)<=1024 or any(ord(x)<32 or ord(x)>126 for x in value):raise Failure('input')
                status=self.api.checked('eeg_manager_annotate',self.manager,value.encode('ascii'))
                return {'nativeStatus':status,'accepted':True,'clock':'device-sample-number-no-utc'}
            if method=='clearAnnotations':
                self.api.call('eeg_manager_clear_annotations',self.manager)
                return {'invocationCompleted':True,'clearedVerified':False}
            enabled=args.get('enabledOnWhileCharging');minutes=integer(args.get('sleepTimeoutMinutes'),0,255)
            if type(enabled)is not bool:raise Failure('input')
            accepted=bool(self.api.call('eeg_manager_set_charging_settings',self.manager,ChargingSettings(enabled,minutes)))
            if not accepted:raise Failure('device')
            current=self.charging()
            return {'accepted':True,'readback':current,'matchesRequested':current==args}
        if method=='getStatus':
            return {'source':self.o['source'],'connected':bool(self.api.call('eeg_manager_is_connected',self.manager)),
                    'streaming':bool(self.api.call('eeg_manager_is_streaming',self.manager)),'deviceInfo':self.device_info(),
                    'queue':self.queue_stats(),'receivedTimeNs':BigInt(time.monotonic_ns())}
        if method=='getBattery':
            b=self.api.call('eeg_manager_get_battery_info',self.manager)
            with self.lock: last=self.last_battery;updates=self.battery_updates
            return {'level':int(b.level),'isChargerConnected':bool(b.charger),'isCharging':bool(b.charging),
                    'updatesObserved':updates,'lastUpdate':last,'freshness':'callback-observed'if updates else'cached-before-any-update'}
        if method=='getAnnotations': return self.annotations(args)
        if method=='readLog': return self.read_log(args)
        raise Failure('unsupported')

    def charging(self):
        value=self.api.call('eeg_manager_get_charging_settings',self.manager)
        return {'enabledOnWhileCharging':bool(value.enabled),'sleepTimeoutMinutes':int(value.sleep_timeout)}

    def stream_control(self,method):
        desired=method=='pause';changed=self.paused!=desired
        if changed:
            if desired:
                with self.lock:self.accepting=False
                self.transition('stop_stream')
                if self.api.call('eeg_manager_is_streaming',self.manager):raise Failure('device')
                with self.lock:
                    self.discarded+=len(self.records);self.records.clear();self.bytes=0
                self.paused=True
            else:
                self.configure_capture()
                with self.lock:self.kinds=None;self.first.clear();self.accepting=True
                self.transition('start_stream')
                if not self.api.call('eeg_manager_is_streaming',self.manager):raise Failure('device')
                if not self.first.wait(self.timeout):raise Failure('deadline')
                with self.lock:self.check();kinds=list(self.kinds)
                rate=integer(int(self.api.call('eeg_manager_get_sample_frequency',self.manager)),0,6)
                if RATES[rate]!=self.meta['sampleRateHz']or self.map_channels(kinds)!=self.meta['channels']:raise Failure('format')
                self.episode=integer(self.episode+1,0,9007199254740991);self.paused=False
        streaming=bool(self.api.call('eeg_manager_is_streaming',self.manager))
        if streaming==self.paused:raise Failure('device')
        return {'changed':changed,'paused':self.paused,'streaming':streaming,
                'episode':self.episode,'discardedChunks':self.discarded,'deviceRecordingStopped':False}

    def close(self):
        if self.report is not None:return self.report
        with self.lock:
            self.closing=True;self.discarded+=len(self.records);self.records.clear();self.bytes=0
        deadline=time.monotonic()+max(.001,(self.o['closeTimeoutMs']-500)/1000)
        stopped=not self.start_attempted;disconnected=self.manager is None;freed=self.manager is None;core_closed=not self.initialized
        uncertain=self.pending;core_status=None
        try:
            if self.manager and not uncertain:
                if self.api.call('eeg_manager_is_streaming',self.manager):
                    self.transition('stop_stream',timeout=max(.001,min(self.timeout,deadline-time.monotonic())))
                stopped=not self.api.call('eeg_manager_is_streaming',self.manager)
                if not stopped: raise Failure('device')
                self.api.call('eeg_manager_set_callback_chunk',self.manager,ChunkCallback(),None)
                self.api.call('eeg_manager_set_callback_battery',self.manager,BatteryCallback(),None)
                self.api.call('eeg_manager_set_callback_disconnect',self.manager,VoidCallback(),None)
                self.api.call('eeg_manager_disconnect',self.manager)
                settle=5.0 if sys.platform=='win32'else 1.0
                if time.monotonic()+settle>deadline:raise Failure('device')
                self.settle_sleep(settle)
                disconnected=not self.api.call('eeg_manager_is_connected',self.manager)
                if not disconnected:raise Failure('device')
                self.api.call('eeg_manager_free',self.manager);self.manager=None;freed=True
            if self.initialized and freed and not uncertain:
                core_status=int(self.api.call('core_close'));self.initialized=False;core_closed=True
        except Exception:uncertain=True
        forced=uncertain or not(stopped and disconnected and freed and core_closed)or(core_status is not None and core_status!=0)
        self.closed=True
        self.report={'forced':forced,'nativeStreamStopped':bool(stopped),'deviceRecordingStopped':False,
                     'disconnected':bool(disconnected),'managerFreed':bool(freed),'coreCloseCompleted':bool(core_closed),
                     'coreCloseStatus':core_status,'quarantined':bool(forced),
                     'discardedChunks':self.discarded,'queue':self.queue_stats()}
        if forced:QUARANTINED.append(self)
        return self.report

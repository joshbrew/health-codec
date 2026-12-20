"""Idle SAGA settings and bounded native card transfers,owned by the main thread."""
import ctypes as C
import time
from saga_abi import Failure,integer,STRUCTURES as S,snapshot,construct
from health_wire import Typed,BigInt

def fields(value,keys):
    if type(value)is not dict or set(value)!=set(keys):raise Failure('input')
    return value

class Management:
    def __init__(self,owner):
        self.owner=owner;self.api=owner.api;self.transfer=None;self.stop_status=None;self.stop_attempted=False
    def idle(self):
        if self.transfer is not None:raise Failure('busy')
    def recording(self,file_id,start):
        # No returned impedance count exists. Disclose the full allocated buffer
        # and its capacity;zero-filled entries are not declared valid readings.
        metadata=S['TMSiDevRecDetails']();n=sum(c['ImpDivider']>=0 for c in self.owner.descriptor['channels'])
        reports=(S['TMSiDevImpReport']*max(1,n))()
        self.api.checked('TMSiGetRecordingFile',self.owner.handle,file_id,int(start),C.byref(metadata),reports,n)
        if start and (metadata.RecFileID&0xffff)!=file_id:raise Failure('ownership')
        return {'metadata':snapshot(metadata,'TMSiDevRecDetails'),'impedanceBuffer':[snapshot(v,'TMSiDevImpReport')for v in reports[:n]],'impedanceCapacity':n}
    def stop(self):
        if self.transfer is None:return {'nativeStatus':None,'transferWasActive':False}
        if not self.stop_attempted:
            self.stop_attempted=True
            try:self.recording(self.transfer['fileId'],False);self.stop_status=0
            except Failure as error:self.stop_status=error.native_status;raise
        if self.stop_status!=0:raise Failure('device',self.stop_status)
        self.transfer=None
        return {'nativeStatus':0,'transferWasActive':True}
    def close(self):
        if self.transfer is not None and not self.stop_attempted:
            try:self.stop()
            except Exception:pass
        return {'recordingTransferStopStatus':self.stop_status,'recordingTransferStopAttempted':self.stop_attempted,'recordingTransferStopped':self.stop_attempted and self.stop_status==0,'forced':self.stop_attempted and self.stop_status!=0}
    def command(self,method,args):
        if method=='getConfiguration':
            self.idle();self.owner.descriptor=self.owner.describe();return self.owner.descriptor
        if method=='getRecordingTransferStatus':
            fields(args,[])
            if self.transfer is None:return None
            return {k:self.transfer[k]for k in ['fileId','channelIndices','layoutProvenance','batchSamples','maxSampleSets','deliveredSampleSets','sequence']}
        if method=='readRecording':
            fields(args,[])
            if self.transfer is None or self.stop_attempted:raise Failure('device')
            t=self.transfer;remaining=t['maxSampleSets']-t['deliveredSampleSets']
            if remaining==0:return None
            width=len(t['channelIndices']);capacity=min(remaining,t['batchSamples'])*width
            count=C.c_uint32();kind=C.c_int32()
            self.api.checked('TMSiGetDeviceData',self.owner.handle,t['buffer'],capacity,C.byref(count),C.byref(kind))
            if count.value*width>capacity:raise Failure('capacity')
            if not count.value:return None
            if kind.value!=3:raise Failure('format')
            out={'fileId':t['fileId'],'layoutProvenance':t['layoutProvenance'],'channelIndices':t['channelIndices'],'sequence':t['sequence'],'receivedTimeNs':BigInt(time.monotonic_ns()),'sampleCount':int(count.value),'dataType':3,'samples':Typed('f32',C.string_at(t['buffer'],count.value*width*4))}
            t['sequence']+=1;t['deliveredSampleSets']+=count.value
            return out
        if method=='stopRecordingDownload':fields(args,[]);return self.stop()
        self.idle()
        if method=='setConfiguration':
            fields(args,['configuration','channels']);cfg=construct(args['configuration'],'TMSiDevSetConfig');rows=args['channels'];n=len(self.owner.descriptor['channels'])
            if cfg.DRSerialNumber!=self.owner.o['expectedSerial']:raise Failure('ownership')
            if type(rows)is not list or len(rows)!=n or cfg.NrOfChannels!=n:raise Failure('input')
            channels=(S['TMSiDevSetChCfg']*n)(*[construct(c,'TMSiDevSetChCfg')for c in rows])
            if {c.ChanNr for c in channels}!=set(range(n))or any(not -1<=c.ChanDivider<=31 for c in channels):raise Failure('input')
            self.api.checked('TMSiSetDeviceConfig',self.owner.handle,C.byref(cfg),channels,n)
            return {'nativeStatus':0,'requested':args}
        if method=='setClock':
            fields(args,['clock']);clock=construct(args['clock'],'TMSiTime');self.api.checked('TMSiSetDeviceRTC',self.owner.handle,C.byref(clock));return {'nativeStatus':0,'requested':snapshot(clock,'TMSiTime')}
        if method=='getRecordingConfiguration':
            fields(args,[]);cfg=S['TMSiDevRecCfg']();self.api.checked('TMSiGetDeviceAmbConfig',self.owner.handle,C.byref(cfg));return snapshot(cfg,'TMSiDevRecCfg')
        if method=='setRecordingConfiguration':
            fields(args,['configuration']);cfg=construct(args['configuration'],'TMSiDevRecCfg');self.api.checked('TMSiSetDeviceAmbConfig',self.owner.handle,C.byref(cfg));return {'nativeStatus':0,'requested':snapshot(cfg,'TMSiDevRecCfg')}
        if method=='getRecordings':
            fields(args,['capacity']);capacity=integer(args['capacity'],1,2000);rows=(S['TMSiDevRecList']*capacity)();count=C.c_uint32()
            self.api.checked('TMSiGetDeviceStorageList',self.owner.handle,rows,capacity,C.byref(count))
            if count.value>capacity:raise Failure('capacity')
            return {'packedRecordings':Typed('u8',C.string_at(rows,count.value*C.sizeof(S['TMSiDevRecList']))),'recordingCount':int(count.value),'capacity':capacity,'atCapacity':count.value==capacity}
        if method in ('inspectRecording','startRecordingDownload'):
            fields(args,['fileId']if method=='inspectRecording'else['fileId','channelIndices','layoutProvenance','batchSamples','maxSampleSets'])
            file_id=integer(args['fileId'],0,65535)
            # Refresh only to size the native impedance output. This is never
            # proof of the stored file's signal layout.
            self.owner.descriptor=self.owner.describe();t={'fileId':file_id}
            if method=='startRecordingDownload':
                ids=args['channelIndices']
                if type(ids)is not list or not 1<=len(ids)<=256 or len(set(ids))!=len(ids)or args['layoutProvenance']!='host-declared-recording-layout':raise Failure('input')
                for v in ids:integer(v,0,65535)
                batch=integer(args['batchSamples'],1,4096);maximum=integer(args['maxSampleSets'],1,2147483647)
                if batch*len(ids)>1048576:raise Failure('capacity')
                t.update(channelIndices=ids,layoutProvenance=args['layoutProvenance'],batchSamples=batch,maxSampleSets=maximum,deliveredSampleSets=0,sequence=0,buffer=(C.c_float*(batch*len(ids)))())
                self.api.checked('TMSiResetDeviceDataBuffer',self.owner.handle)
            self.transfer=t;self.stop_attempted=False;self.stop_status=None;result=self.recording(file_id,True)
            if method=='inspectRecording':result['transferStop']=self.stop()
            else:result['layout']={k:t[k]for k in ['fileId','channelIndices','layoutProvenance','batchSamples','maxSampleSets']}
            return result
        raise Failure('unsupported')

"""Idle APEX settings,driver events and file-metadata-driven stored transfers."""
import ctypes as C
import time
from apex_abi import Failure,integer,STRUCTURES as S,snapshot,construct
from health_wire import Typed,BigInt

def fields(value,keys):
    if type(value)is not dict or set(value)!=set(keys):raise Failure('input')
    return value

class Management:
    def __init__(self,owner):
        self.owner=owner;self.api=owner.api;self.transfer=None;self.stop_attempted=False;self.stop_status=None
    def idle(self):
        if self.transfer is not None:raise Failure('busy')
    def rows(self,values,kind):
        if type(values)is not list or not 1<=len(values)<=256:raise Failure('input')
        rows=(S[kind]*len(values))(*[construct(v,kind)for v in values])
        ids=[v.ChanIdx for v in rows];known={v['ChanIdx']for v in self.owner.descriptor['channels']}
        if len(set(ids))!=len(ids)or any(v not in known for v in ids):raise Failure('input')
        return rows
    def recording(self,file_id):
        header=S['TMSiFileMetadataHeader']();self.api.checked('TMSiGetDeviceCardFileMetadataHeader',self.owner.handle,file_id,C.byref(header))
        if not 1<=header.NrOfChannels<=256 or header.NrOfCyclingStates>256 or header.NrOfImpReportChannels>256 or not header.BaseFS:raise Failure('capacity')
        details=S['TMSiDevCardFileDetails']();channels=(S['TMSiChannelMetadata']*256)();cycling=(S['TMSiCyclingStateMetadata']*256)();imp_meta=S['TMSiDevImpReportMetadata']();reports=(S['TMSiDevImpReport']*256)();n=C.c_uint32();k=C.c_uint32();m=C.c_uint32()
        self.api.checked('TMSiGetDeviceCardFileMetadata',self.owner.handle,file_id,C.byref(details),channels,256,C.byref(n),cycling,256,C.byref(k),C.byref(imp_meta),reports,256,C.byref(m))
        if any(v>256 for v in (n.value,k.value,m.value)):raise Failure('capacity')
        if details.RecFileID!=file_id:raise Failure('ownership')
        if n.value!=header.NrOfChannels or k.value!=header.NrOfCyclingStates or m.value!=header.NrOfImpReportChannels or m.value!=imp_meta.NrOfImpReportChannels:raise Failure('format')
        if len({v.ChanIdx for v in channels[:n.value]})!=n.value or len({v.CyclingIdx for v in cycling[:k.value]})!=k.value:raise Failure('format')
        if any(not -1<=v.ChanDivider<=31 or not -1<=v.ImpDivider<=31 for v in channels[:n.value]):raise Failure('format')
        return {'header':snapshot(header,'TMSiFileMetadataHeader'),'details':snapshot(details,'TMSiDevCardFileDetails'),'channels':[snapshot(v,'TMSiChannelMetadata')for v in channels[:n.value]],'cyclingStates':[snapshot(v,'TMSiCyclingStateMetadata')for v in cycling[:k.value]],'impedanceMetadata':snapshot(imp_meta,'TMSiDevImpReportMetadata'),'impedanceReports':[snapshot(v,'TMSiDevImpReport')for v in reports[:m.value]]}
    def stop(self):
        if self.transfer is None:return {'nativeStatus':None,'transferWasActive':False}
        if not self.stop_attempted:
            self.stop_attempted=True;t=self.transfer
            request=S['TMSiDevSetCardFileReq'](0,t['fileId'],0,0)
            try:self.api.checked('TMSiSetDeviceCardFileRequest',self.owner.handle,C.byref(request));self.stop_status=0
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
        if method=='getEvent':
            fields(args,[]);event=S['TMSiEvent']();status=int(self.api.lib.TMSiGetEvent(C.byref(event)))&0xffffffff
            # Enum and wrapper prose disagree on the empty-queue code. Preserve
            # either documented status rather than pretending it was success0.
            if status not in (0,0x03001009,0x03001012):raise Failure('device',status)
            return {'scope':'driver-global','nativeStatus':status,'event':snapshot(event,'TMSiEvent')if status==0 else None}
        if method=='getEventCount':
            fields(args,[]);count=C.c_uint16();self.api.checked('TMSiGetEventBuffered',C.byref(count));return {'scope':'driver-global','count':int(count.value)}
        if method=='resetEvents':
            fields(args,[]);self.api.checked('TMSiResetEventBuffer');return {'scope':'driver-global','nativeStatus':0}
        if method=='getRecordingTransferStatus':
            fields(args,[])
            if self.transfer is None:return None
            t=self.transfer
            return {k:t[k]for k in ['fileId','startCounter','numberOfSamples','batchSamples','channelIndices','layoutProvenance','deliveredSampleSets','sequence']}
        if method=='readRecording':
            fields(args,[])
            if self.transfer is None or self.stop_attempted:raise Failure('device')
            t=self.transfer;remaining=t['numberOfSamples']-t['deliveredSampleSets']
            if remaining==0:return None
            capacity=min(remaining,t['batchSamples'])*len(t['channelIndices']);count=C.c_uint32();kind=C.c_int32()
            self.api.checked('TMSiGetDeviceData',self.owner.handle,t['buffer'],capacity,C.byref(count),C.byref(kind))
            if count.value*len(t['channelIndices'])>capacity:raise Failure('capacity')
            if not count.value:return None
            if kind.value!=3:raise Failure('format')
            result={'fileId':t['fileId'],'layoutProvenance':'native-file-metadata','channelIndices':t['channelIndices'],'sequence':t['sequence'],'receivedTimeNs':BigInt(time.monotonic_ns()),'sampleCount':int(count.value),'dataType':3,'samples':Typed('f32',C.string_at(t['buffer'],count.value*len(t['channelIndices'])*4))}
            t['sequence']+=1;t['deliveredSampleSets']+=count.value;return result
        if method=='stopRecordingDownload':fields(args,[]);return self.stop()
        self.idle()
        if method=='getConfiguration':fields(args,[]);self.owner.descriptor=self.owner.describe();return self.owner.descriptor
        kinds={'setConfiguration':('TMSiSetDeviceSamplingConfig','TMSiDevSamplingCfg','configuration'),'setClock':('TMSiSetDeviceRTC','TMSiTime','clock'),'setRecordingConfiguration':('TMSiSetDeviceCardRecordingConfig','TMSiDevCardRecCfg','configuration')}
        if method in kinds:
            function,kind,key=kinds[method];fields(args,[key]);value=construct(args[key],kind);self.api.checked(function,self.owner.handle,C.byref(value));return {'nativeStatus':0,'requested':snapshot(value,kind)}
        if method=='getRecordingConfiguration':
            fields(args,[]);value=S['TMSiDevCardRecCfg']();self.api.checked('TMSiGetDeviceCardRecordingConfig',self.owner.handle,C.byref(value));return snapshot(value,'TMSiDevCardRecCfg')
        if method=='getChannelConfiguration':
            fields(args,[]);names=(S['TMSiDevChName']*256)();alternate=(S['TMSiDevAltChName']*256)();n=C.c_uint32()
            self.api.checked('TMSiGetDeviceChannelConfig',self.owner.handle,names,alternate,256,C.byref(n))
            if n.value>256:raise Failure('capacity')
            return {'names':[snapshot(v,'TMSiDevChName')for v in names[:n.value]],'alternateNames':[snapshot(v,'TMSiDevAltChName')for v in alternate[:n.value]],'returnedCount':int(n.value)}
        if method=='getReferenceConfiguration':
            fields(args,[]);rows=(S['TMSiDevChanRef']*256)();n=C.c_uint32();self.api.checked('TMSiGetDeviceReferenceConfig',self.owner.handle,rows,256,C.byref(n))
            if n.value>256:raise Failure('capacity')
            return [snapshot(v,'TMSiDevChanRef')for v in rows[:n.value]]
        if method in ('setChannelConfiguration','setReferenceConfiguration'):
            fields(args,['channels']);kind='TMSiDevAltChName'if method=='setChannelConfiguration'else'TMSiDevChanRef';rows=self.rows(args['channels'],kind)
            if kind=='TMSiDevChanRef'and any(v.ChanRefStatus not in (-1,0,1)for v in rows):raise Failure('input')
            self.api.checked('TMSiSetDeviceChannelConfig'if kind=='TMSiDevAltChName'else'TMSiSetDeviceReferenceConfig',self.owner.handle,rows,len(rows));return {'nativeStatus':0,'requested':[snapshot(v,kind)for v in rows]}
        if method=='setInterfaceConfiguration':
            fields(args,['interface','control']);interface=integer(args['interface'],1,6);control=integer(args['control'],0,1)
            if interface not in (1,6):raise Failure('unsupported')
            self.api.checked('TMSiSetDeviceInterfaceConfig',self.owner.handle,interface,control);return {'nativeStatus':0,'requested':args}
        if method in ('resetCard','resetToFactoryDefaults'):
            fields(args,[]);self.api.checked('TMSiResetDeviceCard'if method=='resetCard'else'TMSiSetDeviceFactoryDefaults',self.owner.handle);return {'nativeStatus':0,'requested':{}}
        if method=='getRecordings':
            fields(args,['capacity']);capacity=integer(args['capacity'],1,2000);rows=(S['TMSiDevCardFileInfo']*capacity)();n=C.c_uint32();self.api.checked('TMSiGetDeviceCardFileList',self.owner.handle,rows,capacity,C.byref(n))
            if n.value>capacity:raise Failure('capacity')
            return {'packedRecordings':Typed('u8',C.string_at(rows,n.value*C.sizeof(S['TMSiDevCardFileInfo']))),'recordingCount':int(n.value),'capacity':capacity,'atCapacity':n.value==capacity}
        if method in ('inspectRecording','startRecordingDownload'):
            fields(args,['fileId']if method=='inspectRecording'else['fileId','startCounter','numberOfSamples','batchSamples']);file_id=integer(args['fileId'],0,65535)
            if method=='startRecordingDownload':
                start=integer(args['startCounter'],0,0xffffffff);number=integer(args['numberOfSamples'],1,0xffffffff);batch=integer(args['batchSamples'],1,4096)
            descriptor=self.recording(file_id)
            if method=='inspectRecording':return descriptor
            indices=[v['ChanIdx']for v in descriptor['channels']];values=batch*len(indices)
            if values>1048576:raise Failure('capacity')
            t={'fileId':file_id,'startCounter':start,'numberOfSamples':number,'batchSamples':batch,'channelIndices':indices,'layoutProvenance':'native-file-metadata','deliveredSampleSets':0,'sequence':0,'buffer':(C.c_float*values)()}
            self.api.checked('TMSiResetDeviceDataBuffer',self.owner.handle);self.transfer=t;self.stop_attempted=False;self.stop_status=None
            request=S['TMSiDevSetCardFileReq'](1,file_id,start,number);self.api.checked('TMSiSetDeviceCardFileRequest',self.owner.handle,C.byref(request))
            return {'descriptor':descriptor,'request':snapshot(request,'TMSiDevSetCardFileReq'),'batchSamples':batch}
        raise Failure('unsupported')

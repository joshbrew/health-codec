"""Finite owned scalar/recording/playback calls;no arbitrary SDK command dispatcher."""
import math


class Rejected(Exception):
    def __init__(self,code):self.code=code


def kind(item,sdk):
    return next((k for k,n in [('bool','OB_BOOL_PROPERTY'),('int','OB_INT_PROPERTY'),('float','OB_FLOAT_PROPERTY')] if item.type==getattr(sdk.OBPropertyType,n)),None)


def properties(s,Failure):
    count=s.device.get_support_property_count()
    if type(count) is not int or not 0<=count<=4096:raise Failure('capacity')
    rows=[s.device.get_supported_property(i) for i in range(count)]
    if len(set(int(p.id) for p in rows))!=len(rows):raise Failure('format')
    return rows


def describe(item,sdk,enum,text):
    return {'id':int(item.id),'name':text(item.name,8192),'nativeType':enum(item.type),'permission':enum(item.permission),'kind':kind(item,sdk)}


def playback_status(s,enum):
    p=s.playback
    return {'status':enum(p.get_playback_status()),'positionMs':p.get_position(),'durationMs':p.get_duration()}


def control(s,method,value,Failure,enum,text):
    if s.fatal:raise Failure(s.fatal)
    if type(value) is not dict:raise Rejected('input')
    if method=='getDeviceState':
        if value:raise Rejected('input')
        return {'state':s.device.get_device_state()}
    if method in ('recordingPause','recordingResume'):
        if value:raise Rejected('input')
        if s.recorder is None:raise Rejected('unsupported')
        paused=method=='recordingPause'
        if paused:s.recorder.pause()
        else:s.recorder.resume()
        return {'paused':paused}
    if method in ('playbackStatus','playbackPause','playbackResume','playbackSetRate'):
        if s.playback is None:raise Rejected('unsupported')
        if method=='playbackSetRate':
            if set(value)!={'rate'} or type(value['rate']) not in (float,int) or not math.isfinite(value['rate']) or not .01<=value['rate']<=16:raise Rejected('input')
            s.playback.set_playback_rate(value['rate'])
        else:
            if value:raise Rejected('input')
            if method=='playbackPause':s.playback.pause()
            elif method=='playbackResume':s.playback.resume()
        return playback_status(s,enum)
    if method=='listProperties':
        if set(value)!={'offset','limit'} or type(value['offset']) is not int or not 0<=value['offset']<=4096 or type(value['limit']) is not int or not 1<=value['limit']<=128:raise Rejected('input')
        rows=properties(s,Failure)
        return {'offset':value['offset'],'total':len(rows),'properties':[describe(p,s.sdk,enum,text) for p in rows[value['offset']:value['offset']+value['limit']]]}
    if method not in ('getProperty','setProperty') or set(value)!=({'propertyId'} if method=='getProperty' else {'propertyId','kind','value'}):raise Rejected('input')
    if type(value['propertyId']) is not int:raise Rejected('input')
    rows=properties(s,Failure);item=next((p for p in rows if int(p.id)==value['propertyId']),None)
    if item is None:raise Rejected('unsupported')
    k=kind(item,s.sdk)
    if k is None or not s.device.is_property_supported(item.id,s.sdk.OBPermissionType.PERMISSION_READ):raise Rejected('unsupported')
    bounds=None if k=='bool' and not s.backend.bool_range else getattr(s.device,'get_'+k+'_property_range')(item.id)
    if method=='setProperty':
        if s.playback is not None or {'propertyId':value['propertyId'],'kind':k} not in s.o.get('writableProperties',[]) or value['kind']!=k:raise Rejected('ownership')
        if not s.device.is_property_supported(item.id,s.sdk.OBPermissionType.PERMISSION_WRITE):raise Rejected('unsupported')
        number=value['value']
        if k=='bool':
            if type(number) is not bool:raise Rejected('input')
        elif k=='int':
            if type(number) is not int or not -2147483648<=number<=2147483647:raise Rejected('input')
        elif type(number) not in (float,int) or not math.isfinite(number):raise Rejected('input')
        if k!='bool' and (not math.isfinite(bounds.min) or not math.isfinite(bounds.max)):raise Rejected('unsupported')
        if bounds is not None and not bounds.min<=number<=bounds.max:raise Rejected('input')
        getattr(s.device,'set_'+k+'_property')(item.id,number)
        bounds=None if k=='bool' and not s.backend.bool_range else getattr(s.device,'get_'+k+'_property_range')(item.id)
    current=getattr(s.device,'get_'+k+'_property')(item.id)
    return {'property':describe(item,s.sdk,enum,text),'value':current,'range':None if bounds is None else {'current':bounds.cur if k=='bool' else bounds.current,'min':bounds.min,'max':bounds.max,'step':bounds.step,'default':bounds.default_value}}

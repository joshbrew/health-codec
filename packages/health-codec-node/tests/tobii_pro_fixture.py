"""Original fake SDK exposing documented public dictionaries;uses the real production helper/queues/wire.
Never imports Tobii binaries or contacts hardware.
"""
from pathlib import Path
import importlib.util
import sys
import time
from types import SimpleNamespace as N
import tempfile
import threading

path=Path(__file__).resolve().parent.parent/'src/integrations/tobii-pro/bridge.py'
if not path.is_file():path=Path(__file__).resolve().parent/'node_modules/health-codec-node/src/integrations/tobii-pro/bridge.py'
spec=importlib.util.spec_from_file_location('tobii_bridge',path)
bridge=importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)

def gaze():
    d={'device_time_stamp':2**63-1,'system_time_stamp':123456789,'extension':{'native':True}}
    for eye in ['left','right']:
        d[eye+'_gaze_point_on_display_area']=(-0.0,1.5) if eye=='left' else (float('nan'),float('inf'))
        d[eye+'_gaze_point_in_user_coordinate_system']=(1.,2.,3.)
        d[eye+'_gaze_origin_in_user_coordinate_system']=(4.,5.,6.)
        for k in ['gaze_point_validity','gaze_origin_validity','pupil_validity']:d[eye+'_'+k]=eye=='left'
        d[eye+'_pupil_diameter']=3.5 if eye=='left' else float('nan')
    return d

class SDK:
    __version__='2.1.0.3'
    def __init__(self,options):
        self.o=options
        self.mode=options.get('address','tet-tcp://fixture/discovery').split('/')[-1]
        self.log_path=Path(tempfile.gettempdir())/('health-codec-tobii-'+options.get('serial','discovery')+'.log')
        self.log_path.write_text('')
        for names in bridge.STREAMS.values():
            for n in names:setattr(self,n,n.lower())
        self.tracker=None
    def get_system_time_stamp(self):return 2**63-1
    def find_all_eyetrackers(self):
        a=self.EyeTracker('tet-tcp://fixture/a');a.serial_number='DISC-A'
        b=self.EyeTracker('tet-tcp://fixture/b');b.serial_number='DISC-B'
        return (a,b,a)
    def call(self,name):
        with self.log_path.open('a') as out:out.write(name+'\n')
    def DisplayArea(self,data):
        return N(**data,bottom_right=(4.,5.,6.),width=500.,height=300.)
    def LicenseKey(self,data):return N(key_string=data)
    def ScreenBasedCalibration(self,tracker):return Calibration(self,False)
    def ScreenBasedMonocularCalibration(self,tracker):return Calibration(self,True)
    def EyeTracker(self,address):
        if self.mode=='hang':time.sleep(120)
        self.tracker=Tracker(self,address)
        return self.tracker

class Tracker:
    def __init__(self,sdk,address):
        self.sdk,self.callbacks=sdk,{}
        self.address=address
        self.serial_number=sdk.o.get('serial','FIX-discovery') if sdk.mode!='wrong-serial' else 'OTHER'
        self.device_name=''
        self.model='synthetic'
        self.firmware_version=self.runtime_version='fixture'
        self.device_capabilities=list(bridge.CAPABILITIES.values())+['capability_can_set_display_area','capability_can_do_screen_based_calibration','capability_can_do_monocular_calibration'] if sdk.mode!='unsupported' else []
        if sdk.mode=='mono-no-screen':self.device_capabilities.remove('capability_can_do_screen_based_calibration')
        self.frequency=120.;self.eye_mode='native-default';self.cal_data=None if sdk.mode=='empty-calibration' else b'\x00\xffcalibration';self.area=sdk.DisplayArea({'bottom_left':(1.,2.,3.),'top_left':(4.,5.,6.),'top_right':(7.,8.,9.)})
    def get_all_gaze_output_frequencies(self):self.sdk.call('frequencies');return (120.,60.,120.)
    def get_gaze_output_frequency(self):return float('inf') if self.sdk.mode=='bad-control-result' else self.frequency
    def set_gaze_output_frequency(self,value):self.sdk.call('set-frequency');self.frequency=value
    def get_all_eye_tracking_modes(self):return ('native-default','monocular-right')
    def get_eye_tracking_mode(self):return self.eye_mode
    def set_eye_tracking_mode(self,value):self.sdk.call('set-mode');self.eye_mode=value
    def get_display_area(self):return self.area
    def set_display_area(self,value):self.sdk.call('set-area');self.area=value
    def set_device_name(self,value):
        self.sdk.call('set-name')
        if self.sdk.mode=='control-hang':time.sleep(120)
        self.device_name=value
        if self.sdk.mode=='identity-change':self.serial_number='FOREIGN'
    def retrieve_calibration_data(self):return self.cal_data
    def apply_calibration_data(self,value):self.sdk.call('apply-calibration');self.cal_data=value
    def apply_licenses(self,values):
        self.sdk.call('apply-licenses')
        return [N(license_key=values[-1],validation_result='license_expired')]
    def clear_applied_licenses(self):self.sdk.call('clear-licenses')
    def subscribe_to(self,kind,callback,as_dictionary=False):
        assert as_dictionary
        self.callbacks[kind]=callback
        if self.sdk.mode=='subscribe-fail' and kind==self.sdk.EYETRACKER_GAZE_DATA:raise ValueError('synthetic secret must not surface')
        if kind==self.sdk.EYETRACKER_GAZE_DATA:
            if self.sdk.mode in ('threaded','threaded-overflow'):
                self.producer_stop=threading.Event()
                def produce():
                    while not self.producer_stop.wait(.001):
                        for _ in range(16 if self.sdk.mode=='threaded-overflow' else 1):callback(gaze())
                self.producer=threading.Thread(target=produce,daemon=True)
                self.producer.start()
            else:
                for _ in range(3 if self.sdk.mode=='overflow' else 1):callback(gaze())
        elif kind==self.sdk.EYETRACKER_EYE_OPENNESS_DATA:callback({'device_time_stamp':1,'system_time_stamp':2,'left_eye_openness_value':3.,'right_eye_openness_value':float('nan'),'left_eye_validity':1,'right_eye_validity':0})
        elif kind==self.sdk.EYETRACKER_EXTERNAL_SIGNAL:callback({'device_time_stamp':1,'system_time_stamp':2,'value':255,'change_type':'external_signal_change_type_value_changed'})
        elif kind==self.sdk.EYETRACKER_TIME_SYNCHRONIZATION_DATA:callback({'device_time_stamp':2**63-1,'system_request_time_stamp':1,'system_response_time_stamp':3})
        elif kind==self.sdk.EYETRACKER_USER_POSITION_GUIDE:callback({'left_user_position':(.1,.2,.3),'right_user_position':(.4,.5,.6),'left_user_position_validity':1,'right_user_position_validity':0})
        elif kind==self.sdk.EYETRACKER_EYE_IMAGES:callback({'device_time_stamp':1,'system_time_stamp':2,'camera_id':0,'top':4,'left':5,'region_id':7,'image_type':'eye_image_type_cropped','image_data':b'GIF89a\x00\xff'})
        elif kind==self.sdk.EYETRACKER_NOTIFICATION_DEVICE_WARNINGS:callback({'system_time_stamp':3,'warnings':'fixture-warning','native_extension':42})
    def unsubscribe_from(self,kind,callback=None):
        assert self.callbacks[kind] is callback
        if kind==self.sdk.EYETRACKER_GAZE_DATA and hasattr(self,'producer_stop'):
            self.producer_stop.set();self.producer.join(timeout=1)
            assert not self.producer.is_alive()
        if self.sdk.mode=='close-fail':raise ValueError('cleanup failed')
        del self.callbacks[kind]

class Calibration:
    def __init__(self,sdk,mono):self.sdk,self.mono,self.points=sdk,mono,[]
    def enter_calibration_mode(self):
        self.sdk.call('enter-monocular' if self.mono else 'enter-screen')
        if self.sdk.mode=='enter-fail':raise ValueError('partial-entry')
    def leave_calibration_mode(self):
        self.sdk.call('leave-calibration')
        if self.sdk.mode=='leave-fail':raise ValueError('leave failure')
    def collect_data(self,x,y,*eye):
        self.sdk.call('collect')
        assert len(eye)==(1 if self.mono else 0)
        self.points.append((x,y))
        return 'calibration_status_failure' if x==.1 else 'calibration_status_success_right_eye' if self.mono else 'calibration_status_success'
    def discard_data(self,x,y,*eye):self.sdk.call('discard');self.points=[p for p in self.points if p!=(x,y)]
    def compute_and_apply(self):
        self.sdk.call('compute-and-apply')
        eye=lambda valid:N(position_on_display_area=(float('nan'),float('inf')) if not valid else (-0.,.5),validity='validity_invalid_and_not_used' if not valid else 'validity_valid_and_used')
        sample=N(left_eye=eye(True),right_eye=eye(False))
        return N(status='calibration_status_success_right_eye' if self.mono else 'calibration_status_failure' if not self.points else 'calibration_status_success',calibration_points=tuple(N(position_on_display_area=p,calibration_samples=tuple(sample for _ in range(513 if self.sdk.mode=='huge-calibration' else 1))) for p in self.points))

class Session(bridge.Session):
    def __init__(self,options):
        self.fake=SDK(options)
        super().__init__(options,self.fake)
    def pull(self,stream):
        if self.fake.mode in ['fault','disconnect','sdk-overflow']:
            kind={'fault':'EYETRACKER_STREAM_ERRORS','disconnect':'EYETRACKER_NOTIFICATION_CONNECTION_LOST','sdk-overflow':'EYETRACKER_NOTIFICATION_STREAM_BUFFER_OVERFLOW'}[self.fake.mode]
            name=getattr(self.fake,kind)
            d={'system_time_stamp':123,'source':'stream_error_source_stream_pump','error':'stream_error_internal_error','message':'synthetic-stream-error'} if kind=='EYETRACKER_STREAM_ERRORS' else {'system_time_stamp':123,'notification_source_stream':'gaze'}
            self.fake.tracker.callbacks[name](d)
        if self.fake.mode=='read-hang':time.sleep(120)
        return super().pull(stream)

if __name__=='__main__':bridge.main(Session,lambda options:bridge.Discovery(options,SDK(options)))

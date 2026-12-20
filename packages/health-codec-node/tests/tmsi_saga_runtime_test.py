import ctypes as C,struct,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src/integrations/tmsi/saga'))
from saga_abi import ABI,Failure,STRUCTURES as S
from saga_runtime import Session
from tmsi_saga_fake import FakeLibrary
def options():return {'operation':'init','libraryPath':'test.dll','librarySha256':'a'*64,'source':{'targetUserId':'owner','connectionId':'saga','deviceId':'selected','transport':'native'},'deviceId':17,'expectedSerial':7,'expectedDockSerial':9,'dockInterface':1,'recorderInterface':4,'maxDevices':16,'mode':'signal','disableAutoswitch':True,'disableRepairLogging':True,'disableAverageReference':True,'batchSamples':128,'maxValues':262144,'maxRetainedBytes':8388608,'firstDataTimeoutMs':10,'leaseMs':30000}
class SagaLifetime(unittest.TestCase):
    def session(self,scenario='normal',patch=None):
        lib=FakeLibrary(scenario);o=options();o.update(patch or{});s=Session(o,api=ABI('test','a'*64,library=lib));self.addCleanup(s.close);return s,lib
    def test_explicit_argtypes_pack2_and_32bit_native_status(self):
        s,lib=self.session();self.assertEqual(S['TMSiDevChDesc']._pack_,2);self.assertEqual(C.sizeof(S['TMSiDevList']),12);self.assertEqual(S['TMSiDevChDesc'].Exp.offset,12)
        self.assertEqual(lib.TMSiGetDeviceList.argtypes[1],C.c_int32);self.assertEqual(lib.TMSiGetDeviceData.restype,C.c_uint32)
    def test_raw_buffers_are_copied_and_configuration_not_polled_per_chunk(self):
        s,lib=self.session();before=list(lib.calls);a=s.read();self.assertEqual(before,lib.calls);b=s.read();self.assertEqual(lib.calls[len(before):],['TMSiGetDeviceData'])
        self.assertEqual(struct.unpack('<8I',a['samples'].raw),(0x80000000,0x7fc12345,0x800000ff,0xffffffff,0x3fa00000,1,0,0x01000001));self.assertEqual(a['sequence'],0);self.assertEqual(b['sequence'],1)
    def test_first_data_and_mode_are_verified_before_ready(self):
        for scenario in ['no-data','wrong-kind','count-overflow']:
            lib=FakeLibrary(scenario)
            with self.assertRaises(Failure):Session(options(),api=ABI('test','a'*64,library=lib))
            self.assertIn('TMSiCloseDevice',lib.calls)
    def test_busy_does_not_close_or_reopen_an_unowned_handle(self):
        lib=FakeLibrary('busy')
        with self.assertRaises(Failure)as failed:Session(options(),api=ABI('test','a'*64,library=lib))
        self.assertEqual(failed.exception.native_status,0x0201000d);self.assertNotIn('TMSiCloseDevice',lib.calls);self.assertEqual(lib.calls.count('TMSiOpenDevice'),1)
    def test_wrong_identity_never_opens_and_excess_config_never_starts(self):
        for patch,scenario in [({'expectedSerial':8},'normal'),({},'channels-overflow')]:
            lib=FakeLibrary(scenario);o=options();o.update(patch)
            with self.assertRaises(Failure):Session(o,api=ABI('test','a'*64,library=lib))
            self.assertNotIn('TMSiSetDeviceSampling',lib.calls)
    def test_inspection_never_resets_starts_or_changes_configuration(self):
        s,lib=self.session(patch={'operation':'inspectDevice'});self.assertEqual(s.result['descriptor']['configuration']['BaseSampleRateHz'],4000)
        self.assertNotIn('TMSiResetDeviceDataBuffer',lib.calls);self.assertNotIn('TMSiSetDeviceSampling',lib.calls)
    def test_full_status_and_sensor_bytes_keep_original_signed_values_and_civil_clock(self):
        s,lib=self.session();r=s.command('getFullStatus');self.assertEqual(r['batteries'][0]['BatAverageCurrent'],-30);self.assertEqual(r['clock']['Month'],0);self.assertEqual(r['clock']['Year'],126)
        self.assertEqual(len(s.command('getSensors')[0]['SensorMetaData']),128)
    def test_impedance_uses_impdivider_subset_and_distinct_start_stop(self):
        s,lib=self.session(patch={'mode':'impedance'});self.assertEqual(s.active,[0,2,3]);self.assertEqual(s.read()['dataType'],2);s.close();self.assertEqual(lib.calls.count('TMSiSetDeviceImpedance'),2);self.assertNotIn('TMSiSetDeviceSampling',lib.calls)
    def test_cleanup_idempotent_and_reports_failed_stop_without_false_standalone_claim(self):
        for scenario in ['normal','stop-error','close-error']:
            s,lib=self.session(scenario);r=s.close();calls=list(lib.calls);self.assertIs(s.close(),r);self.assertEqual(lib.calls,calls);self.assertFalse(r['standaloneRecordingStopped']);self.assertEqual(r['forced'],scenario!='normal')
    def test_sensor_counts_bound_before_pointer_following(self):
        s,lib=self.session('sensor-overflow')
        with self.assertRaises(Failure):s.command('getSensors')
if __name__=='__main__':unittest.main()

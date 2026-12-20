import ctypes as C,struct,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src/integrations/tmsi/apex'))
from apex_abi import ABI,Failure,STRUCTURES as S
from apex_runtime import Session
from tmsi_apex_fake import FakeLibrary
def options():return {'operation':'init','libraryPath':'test.dll','librarySha256':'a'*64,'source':{'targetUserId':'owner','connectionId':'apex','deviceId':'selected','transport':'native'},'deviceId':17,'expectedSerial':7,'interface':1,'maxDevices':16,'mode':'signal','disableLiveImpedance':True,'disableAverageReference':True,'batchSamples':128,'maxValues':262144,'maxRetainedBytes':8388608,'firstDataTimeoutMs':10,'leaseMs':30000}
class ApexLifetime(unittest.TestCase):
    def session(self,scenario='normal',patch=None):
        lib=FakeLibrary(scenario);o=options();o.update(patch or{});s=Session(o,api=ABI('test','a'*64,library=lib));self.addCleanup(s.close);return s,lib
    def test_pack1_effective_signatures_and_corrected_power_pointer(self):
        s,lib=self.session();self.assertEqual(S['TMSiImpedanceSample']._pack_,1);self.assertEqual(C.sizeof(S['TMSiImpedanceSample']),6);self.assertEqual(C.sizeof(S['TMSiDevPowerStatus']),22)
        self.assertEqual(S['TMSiImpedanceSample'].ImpedanceIm.offset,4);self.assertEqual(lib.TMSiGetDevicePowerStatus.argtypes[1],C.POINTER(S['TMSiDevPowerStatus']));self.assertEqual(len(lib.TMSiCloseInterface.argtypes),1)
    def test_full_raw_width_and_original_words_without_polling_configuration(self):
        s,lib=self.session();before=list(lib.calls);r=s.read();self.assertEqual(before,lib.calls);self.assertEqual(s.width,4);self.assertEqual(s.descriptor['channels'][1]['ChanDivider'],-1)
        self.assertEqual(struct.unpack('<8I',r['samples'].raw),(0x80000000,0x7fc12345,0xffffffff,0xffffffff,0x3fa00000,1,0,0x1000001));s.read();self.assertEqual(lib.calls[len(before):],['TMSiGetDeviceData'])
    def test_tagged_complex_impedance_not_python_position_aliases(self):
        s,lib=self.session(patch={'mode':'impedance'});r=s.read();self.assertEqual(r['recordsPerSet'],2);self.assertEqual(struct.unpack('<HhhHhhHhhHhh',r['packedRecords'].raw),(3,-32768,32767,8,-2,3,65535,7,-9,3,1,-1));self.assertNotIn('dataType',r)
        s.close();self.assertEqual(lib.calls.count('TMSiSetDeviceImpedanceRequest'),2);self.assertNotIn('TMSiSetDeviceSamplingRequest',lib.calls)
    def test_bluetooth_requires_exact_paired_identity_and_never_pairs(self):
        s,lib=self.session(patch={'interface':6,'dongleId':19,'expectedDongleSerial':9});self.assertEqual(s.descriptor['header']['Interface'],6)
        for scenario,patch in [('unpaired',{}),('normal',{'expectedDongleSerial':8})]:
            lib=FakeLibrary(scenario);o=options();o.update({'interface':6,'dongleId':19,'expectedDongleSerial':9,**patch})
            with self.assertRaises(Failure):Session(o,api=ABI('test','a'*64,library=lib))
            self.assertNotIn('TMSiOpenInterface',lib.calls)
    def test_busy_does_not_take_over_or_close_unowned_handle(self):
        lib=FakeLibrary('busy')
        with self.assertRaises(Failure)as f:Session(options(),api=ABI('test','a'*64,library=lib))
        self.assertEqual(f.exception.native_status,0x01010004);self.assertEqual(lib.calls.count('TMSiOpenInterface'),1);self.assertNotIn('TMSiCloseInterface',lib.calls)
    def test_bad_counts_and_first_data_fail_before_readiness(self):
        for scenario in ['count-overflow','metadata-overflow','wrong-kind','no-data']:
            lib=FakeLibrary(scenario)
            with self.assertRaises(Failure):Session(options(),api=ABI('test','a'*64,library=lib))
            if scenario!='count-overflow':self.assertIn('TMSiCloseInterface',lib.calls)
    def test_read_only_inspection_never_resets_or_starts(self):
        s,lib=self.session(patch={'operation':'inspectDevice'});self.assertEqual(s.result['descriptor']['channels'][0]['ChanIdx'],8);self.assertNotIn('TMSiResetDeviceDataBuffer',lib.calls);self.assertNotIn('TMSiSetDeviceSamplingRequest',lib.calls)
    def test_native_version_coefficients_and_signed_diagnostics(self):
        s,lib=self.session();self.assertEqual(s.runtime()['libraryVersion']['DllVersion'],0x200);self.assertEqual(s.descriptor['channels'][0]['Unitconva'],1.25)
        p=s.command('getPowerStatus');self.assertEqual(p['BatAverageCurrent'],-30);self.assertEqual(s.command('getClock')['Month'],0);self.assertEqual(s.command('getClock')['Year'],126);self.assertEqual(s.command('getInterfaceStatus')['InterfaceControl'],-1);self.assertEqual(s.command('getCardStatus')['NrOfRecordings'],3)
    def test_cleanup_reports_stop_and_close_independently_and_is_idempotent(self):
        for scenario in ['normal','stop-error','close-error']:
            s,lib=self.session(scenario);r=s.close();calls=list(lib.calls);self.assertIs(s.close(),r);self.assertEqual(calls,lib.calls);self.assertFalse(r['standaloneRecordingStopped']);self.assertEqual(r['forced'],scenario!='normal')
    def test_impedance_total_array_budget_includes_tagged_decoding(self):
        lib=FakeLibrary();o=options();o.update(mode='impedance',batchSamples=100,maxRetainedBytes=2400)
        with self.assertRaises(Failure)as f:Session(o,api=ABI('test','a'*64,library=lib))
        self.assertEqual(f.exception.code,'capacity');self.assertNotIn('TMSiSetDeviceImpedanceRequest',lib.calls)
if __name__=='__main__':unittest.main()


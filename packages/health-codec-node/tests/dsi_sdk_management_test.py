import ctypes as C,sys,unittest
from pathlib import Path
r=Path(__file__).resolve().parents[1];sys.path.insert(0,str(r/'src/integrations/dsi/sdk'));sys.path.insert(0,str(Path(__file__).parent))
from acquisition import Session,SCHEMA
from declaration_abi import Failure
from dsi_sdk_management_fake import FakeLibrary
def options(**kw):return {'operation':'manage','libraryPath':str(r/'missing.dll'),'librarySha256':'a'*64,'expectedApiVersion':'1.13.1','leaseMs':30000,'source':{'targetUserId':'fixture-owner','connectionId':'idle','deviceId':'board7','transport':'serial'},'port':'COM_TEST','expectedSerial':7,'maxLogRecords':128,'maxLogBytes':262144,**kw}
class ManagementTests(unittest.TestCase):
 def test_ninety_exact_bound_signatures_and_no_startup_hardware_settings(self):
  lib=FakeLibrary();s=Session(options(),lib);self.assertEqual(len(s.api.bound),90)
  for n in ['DSI_Headset_ChooseChannels','DSI_Headset_FlushBuffers','DSI_Headset_ReallocateBuffers','DSI_Headset_StartDataAcquisition','DSI_Headset_StartImpedanceDriver','DSI_Headset_StartAnalogReset']:self.assertNotIn(n,lib.calls)
  self.assertIs(lib.DSI_Headset_GetBatteryLevel.restype,C.c_double);self.assertIsNone(lib.DSI_Headset_SetMessageCallback.restype);self.assertEqual(s.close()['messageCallbackDetached'],True)
 def test_acquisition_does_not_require_management_only_symbols(self):
  from dsi_sdk_acquisition_test import options as acquisition_options
  s=Session(acquisition_options(),FakeLibrary('missing-management'));self.assertEqual(len(s.api.bound),52);self.assertGreater(s.read()['sampleCount'],0);s.close()
 def test_impedance_stop_cleanup_and_failed_explicit_stop_never_retries(self):
  for scenario in ['normal','failed-impedance-stop']:
   lib=FakeLibrary(scenario);s=Session(options(),lib);s.command('startImpedance')
   if scenario!='normal':
    with self.assertRaises(Failure):s.command('stopImpedance')
   result=s.close();self.assertEqual(lib.calls.count('DSI_Headset_StopImpedanceDriver'),1);self.assertEqual(result['impedanceStopAcknowledged'],scenario=='normal')
 def test_late_message_callback_after_close_does_not_access_sdk_or_retain_records(self):
  lib=FakeLibrary();s=Session(options(),lib);cb=s.management.callback;s.close();before=len(lib.calls);cb(lib.string(b'late'),4);self.assertEqual(len(lib.calls),before);self.assertEqual(s.management.logs(256)['records'],[])
 def test_original_log_bytes_and_bounded_whole_record_loss(self):
  s=Session(options(maxLogRecords=2),FakeLibrary('log-flood'));m=s.command('readMessages',{'maxRecords':2});self.assertEqual(m['observedMessages'],302);self.assertEqual(m['droppedMessages'],300);self.assertEqual(m['records'][1]['message']['bytes'],b'original\xfflog');s.close()
 def test_message_byte_budget_and_oversize_rejection_do_not_call_other_sdk_functions(self):
  lib=FakeLibrary();s=Session(options(maxLogBytes=4096),lib);s.command('readMessages',{'maxRecords':256});before=len(lib.calls);lib.emit(b'x'*4096);lib.emit(b'y');m=s.command('readMessages',{'maxRecords':256});self.assertEqual(m['droppedMessages'],1);self.assertEqual(len(m['records']),1);self.assertEqual(len(lib.calls),before);lib.emit(b'z'*4097);self.assertEqual(s.command('readMessages',{'maxRecords':256})['oversizedMessages'],1);s.close()
 def test_destructive_native_channel_fifo_keeps_doubles_and_no_invented_time(self):
  s=Session(options(),FakeLibrary());r=s.command('readBufferedChannel',{'channelIndex':0,'maxSamples':3});values=(C.c_double*3).from_buffer_copy(r['samples'].raw);self.assertEqual(values[2],16777217);self.assertIsNone(r['clock']);self.assertEqual(r['countAfter'],0);s.close()
 def test_metadata_refresh_accepts_an_explicit_empty_idle_montage(self):
  s=Session(options(),FakeLibrary());s.command('forgetMontage');self.assertEqual(s.metadata['channels'],[]);s.command('setMontage',{'montage':'C3','reference':'','autoswap':False});self.assertEqual(len(s.metadata['channels']),3);s.close()
 def test_reset_release_is_owned_and_explicit_release_failure_is_not_retried(self):
  lib=FakeLibrary('failed-reset-release');s=Session(options(),lib);s.command('startAnalogReset')
  with self.assertRaises(Failure):s.command('releaseAnalogReset')
  report=s.close();self.assertFalse(report['analogResetReleased']);self.assertEqual(lib.calls.count('DSI_Headset_ReleaseAnalogReset'),1)
 def test_wrong_identity_and_missing_management_symbols_do_not_modify_montage(self):
  for scenario in ['wrong-serial','missing-management']:
   lib=FakeLibrary(scenario)
   with self.assertRaises(Failure):Session(options(),lib)
   self.assertNotIn('DSI_Headset_ChooseChannels',lib.calls);self.assertNotIn('DSI_Headset_StartImpedanceDriver',lib.calls)
 def test_owned_source_readings_and_scalar_sentinels_remain_raw(self):
  s=Session(options(),FakeLibrary());s.command('startImpedance');r=s.command('getImpedance',{'sourceIndices':[1,0]});self.assertEqual([v['value']for v in r['sources']],[-1,1000001.25]);self.assertEqual(r['commonModeFault']['value'],-2.5);self.assertEqual(s.command('getBattery',{'batteryIndices':[-1]})['levels'][0]['value'],-1);s.close()
if __name__=='__main__':unittest.main()

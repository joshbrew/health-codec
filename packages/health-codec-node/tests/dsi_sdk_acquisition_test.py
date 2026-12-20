import ctypes as C,sys,unittest
from pathlib import Path
root=Path(__file__).resolve().parents[1];sys.path.insert(0,str(root/'src/integrations/dsi/sdk'));sys.path.insert(0,str(Path(__file__).parent))
from acquisition import Session,Failure,SCHEMA,CALLBACK
from dsi_sdk_acquisition_fake import FakeLibrary
def options(**kw):return {'operation':'init','libraryPath':str(root/'missing.dll'),'librarySha256':'a'*64,'expectedApiVersion':'1.13.1','leaseMs':30000,'source':{'targetUserId':'fixture-owner','connectionId':'direct','deviceId':'board7','transport':'serial'},'port':'COM_TEST','expectedSerial':7,'expectedSampleRateHz':300,'expectedFilterMode':2,'montage':'C3-A2,EMG,TRG','reference':'A2','autoswap':False,'signalBufferSeconds':1,'impedanceBufferSeconds':1,'queueSamples':4,'batchSamples':2,'firstDataTimeoutMs':20,'maxValues':262144,'maxRetainedBytes':8388608,**kw}
class AcquisitionTests(unittest.TestCase):
 def test_effective_void_pointer_double_size_t_callback_signatures(self):
  lib=FakeLibrary();s=Session(options(),lib)
  self.assertIs(lib.DSI_Headset_New.restype,C.c_void_p);self.assertIsNone(lib.DSI_Headset_Idle.restype);self.assertIs(lib.DSI_Channel_GetSignal.restype,C.c_double)
  self.assertIs(lib.DSI_Channel_GetBufferCapacity.restype,C.c_size_t);self.assertIs(lib.DSI_Headset_SetSampleCallback.argtypes[1],CALLBACK)
  self.assertEqual(len(s.api.bound),52);self.assertEqual(s.metadata['sources'][1]['name'],{'bytes':b'\xffsource','utf8':None});s.close()
  repeated=Session(options(),FakeLibrary('repeated-source-handle'));self.assertEqual([c['sourceIndex']for c in repeated.metadata['sources']],[0,1]);repeated.close()
 def test_original_values_packet_times_and_wrapped_fifo(self):
  s=Session(options(),FakeLibrary());first=s.read();self.assertEqual(first['sampleCount'],2)
  a=(C.c_double*12).from_buffer_copy(first['samples'].raw);self.assertEqual(a[1],16777218);self.assertEqual(a[4],4294967295);self.assertEqual(a[5],2.999)
  s.read();third=s.read();b=(C.c_double*12).from_buffer_copy(third['samples'].raw);self.assertEqual(b[1],16777221);self.assertEqual(b[7],16777222);s.close()
 def test_sample_callback_does_not_repeat_metadata_or_handle_discovery(self):
  lib=FakeLibrary();s=Session(options(),lib);before=lib.calls.count('DSI_Headset_GetChannelByIndex');s.read();s.read();s.read()
  self.assertEqual(lib.calls.count('DSI_Headset_GetChannelByIndex'),before);self.assertNotIn('DSI_Headset_StartBackgroundAcquisition',lib.calls);self.assertNotIn('DSI_Headset_WaitForBatch',lib.calls);s.close()
 def test_serial_pin_precedes_montage_buffer_or_start_writes(self):
  lib=FakeLibrary('wrong-serial')
  with self.assertRaises(Failure)as e:Session(options(),lib)
  self.assertEqual(e.exception.code,'ownership');self.assertNotIn('DSI_Headset_ChooseChannels',lib.calls);self.assertEqual(lib.calls.count('DSI_Headset_Delete'),1)
 def test_overflow_and_foreign_callbacks_fail_without_unwinding_across_c(self):
  for scenario,code in [('overflow','capacity'),('foreign-thread','ownership')]:
   lib=FakeLibrary(scenario,4)
   with self.assertRaises(Failure)as e:Session(options(),lib)
   self.assertEqual(e.exception.code,code);self.assertTrue(e.exception.cleanup_report['handleClosed'])
 def test_failed_stop_receipt_is_raw_and_never_retried(self):
  lib=FakeLibrary('failed-stop');s=Session(options(),lib);r=s.close();self.assertFalse(r['acquisitionStopAcknowledged']);self.assertTrue(r['handleClosed']);self.assertEqual(r['errors'][0]['bytes'],b'stop rejected');self.assertIs(s.close(),r);self.assertEqual(lib.calls.count('DSI_Headset_StopDataAcquisition'),1)
 def test_closed_owner_ignores_late_callback_and_refuses_native_reads(self):
  lib=FakeLibrary();s=Session(options(),lib);callback=s.callback;s.close();n=len(lib.calls);callback(17,1.0,None);self.assertEqual(len(lib.calls),n)
  with self.assertRaises(Failure):s.read()
 def test_empty_start_deadline_and_explicit_bounds_leave_no_live_handle(self):
  lib=FakeLibrary('empty')
  with self.assertRaises(Failure)as e:Session(options(firstDataTimeoutMs=1),lib)
  self.assertEqual(e.exception.code,'deadline');self.assertTrue(e.exception.cleanup_report['acquisitionStopAcknowledged'])
  lib=FakeLibrary()
  with self.assertRaises(Failure):Session(options(queueSamples=4096,maxRetainedBytes=1024,batchSamples=4096),lib)
  self.assertNotIn('DSI_Headset_StartDataAcquisition',lib.calls)
  lib=FakeLibrary('high-rate')
  with self.assertRaises(Failure)as e:Session(options(expectedSampleRateHz=1000000),lib)
  self.assertEqual(e.exception.code,'capacity');self.assertNotIn('DSI_Headset_ReallocateBuffers',lib.calls)
if __name__=='__main__':unittest.main()

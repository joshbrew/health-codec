import ctypes as C,struct,sys,unittest
from unittest.mock import patch
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src/integrations/tmsi/apex'))
from apex_abi import ABI,Failure,STRUCTURES as S,snapshot
from apex_runtime import Session
from tmsi_apex_fake import FakeLibrary
from tmsi_apex_runtime_test import options
def zero(name):return snapshot(S[name](),name)
def download():return {'fileId':65535,'startCounter':0xfffffffe,'numberOfSamples':4,'batchSamples':128}
class ApexManagementLifetime(unittest.TestCase):
    def session(self,scenario='normal',patch=None):
        lib=FakeLibrary(scenario);o=options();o.update(operation='manage');o.update(patch or{});s=Session(o,api=ABI('test','a'*64,library=lib));self.addCleanup(s.close);return s,lib
    def test_idle_open_lazy_controls_and_no_automatic_stream_write_pair_reset(self):
        s,lib=self.session();self.assertEqual(len(s.result['runtime']['symbols']),38);self.assertEqual(len(s.result['runtime']['structSizes']),27);self.assertEqual(lib.writes,[]);self.assertNotIn('TMSiSetDeviceSamplingRequest',lib.calls);self.assertNotIn('TMSiResetDeviceDataBuffer',lib.calls)
    def test_explicit_pairing_exact_dongle_without_open_or_inferred_state(self):
        s,lib=self.session('unpaired',{'operation':'pair','interface':6,'dongleId':19,'expectedDongleSerial':9});self.assertEqual(s.result['nativeStatus'],0);self.assertEqual(len(s.result['runtime']['symbols']),21);self.assertNotIn('TMSiOpenInterface',lib.calls);self.assertEqual(lib.calls.count('TMSiGetDeviceList'),1);self.assertEqual(lib.writes,[('TMSiPairDevice',19,17)])
        with self.assertRaises(Failure):self.session('unpaired',{'operation':'pair','interface':6,'dongleId':19,'expectedDongleSerial':8})
    def test_sampling_clock_schedule_writes_keep_complete_nested_original_fields(self):
        s,lib=self.session();before=len(lib.calls);cfg={'BaseSampleRate':1024,'ImpedanceLimit':-1,'LiveImpedance':0};self.assertEqual(s.command('setConfiguration',{'configuration':cfg})['requested'],cfg);self.assertEqual(lib.calls[before:],['TMSiSetDeviceSamplingConfig']);self.assertEqual(s.command('getConfiguration')['header']['BaseFS'],1024)
        clock=zero('TMSiTime');clock.update(Year=126,Month=0);self.assertEqual(s.command('setClock',{'clock':clock})['requested'],clock);schedule=s.command('getRecordingConfiguration');self.assertEqual(schedule['StartTime']['Year'],126);self.assertEqual(s.command('setRecordingConfiguration',{'configuration':schedule})['requested'],schedule)
    def test_native_channel_ids_reference_states_and_exact_fixed_byte_names(self):
        s,lib=self.session();r=s.command('getChannelConfiguration');self.assertEqual(r['names'][0]['ChanIdx'],8);self.assertEqual(r['returnedCount'],4);self.assertEqual(s.command('getReferenceConfiguration')[1]['ChanRefStatus'],-1)
        name={'ChanIdx':8,'AltChanName':bytes([255,0,1,2,3,4,5,6,7,8])};s.command('setChannelConfiguration',{'channels':[name]});self.assertEqual(lib.writes[-1][1][2:],name['AltChanName']);s.command('setReferenceConfiguration',{'channels':[{'ChanIdx':8,'ChanRefStatus':-1}]})
        with self.assertRaises(Failure):s.command('setChannelConfiguration',{'channels':[{'ChanIdx':1,'AltChanName':bytes(10)}]})
    def test_interface_card_and_factory_resets_only_when_explicitly_requested(self):
        s,lib=self.session();self.assertEqual(s.command('getInterfaceStatus',{'interface':6})['InterfaceControl'],-1)
        s,lib=self.session();s.command('setInterfaceConfiguration',{'interface':6,'control':0});s.command('resetCard');s.command('resetToFactoryDefaults');self.assertEqual([w[0]for w in lib.writes],['TMSiSetDeviceInterfaceConfig','TMSiResetDeviceCard','TMSiSetDeviceFactoryDefaults']);self.assertNotIn('TMSiPairDevice',lib.calls)
    def test_recording_metadata_is_passive_and_independent_from_current_layout(self):
        s,lib=self.session();listing=s.command('getRecordings',{'capacity':1});self.assertTrue(listing['atCapacity']);self.assertEqual(S['TMSiDevCardFileInfo'].from_buffer_copy(listing['packedRecordings'].raw).RecFileID,65535)
        r=s.command('inspectRecording',{'fileId':65535});self.assertEqual(r['header']['Interface'],6);self.assertEqual([c['ChanIdx']for c in r['channels']],[51,52,99]);self.assertEqual(r['details']['NumberOfSamples'],0xffffffff);self.assertEqual(r['impedanceReports'][1]['ChanIdx'],65535);self.assertEqual(r['impedanceReports'][0]['ImpedanceRe'],-32768);self.assertEqual(r['impedanceMetadata']['ImpedanceImUnit'][:2],b'nF');self.assertNotIn('TMSiSetDeviceCardFileRequest',lib.calls)
    def test_download_uses_file_width_all_rows_counters_tag3_and_bounded_cursor(self):
        s,lib=self.session();r=s.command('startRecordingDownload',download());self.assertEqual(r['request']['StartCounter'],0xfffffffe);before=len(lib.calls);a=s.command('readRecording');self.assertEqual(lib.calls[before:],['TMSiGetDeviceData']);self.assertEqual(a['channelIndices'],[51,52,99]);self.assertEqual(a['dataType'],3);self.assertEqual(struct.unpack('<6I',a['samples'].raw),(0x80000000,0xffffffff,0x1000001,0x7fc12345,0,1));s.command('readRecording');self.assertIsNone(s.command('readRecording'));self.assertEqual(s.command('getRecordingTransferStatus')['deliveredSampleSets'],4);self.assertTrue(s.close()['recordingTransferStopped']);self.assertFalse(s.close()['standaloneRecordingStopped'])
    def test_empty_stored_buffer_is_not_eof_and_wrong_tags_or_counts_fail(self):
        s,lib=self.session('no-data');s.command('startRecordingDownload',download());self.assertIsNone(s.command('readRecording'));self.assertEqual(s.command('getRecordingTransferStatus')['deliveredSampleSets'],0)
        for scenario in ['stored-wrong-kind','stored-count-overflow']:
            s,lib=self.session(scenario);s.command('startRecordingDownload',download())
            with self.assertRaises(Failure):s.command('readRecording')
    def test_file_native_counts_header_identity_fail_before_start_and_allocation(self):
        for scenario in ['file-header-overflow','file-metadata-overflow','file-header-mismatch','file-wrong-id']:
            s,lib=self.session(scenario)
            with self.assertRaises(Failure):s.command('startRecordingDownload',download())
            self.assertNotIn('TMSiSetDeviceCardFileRequest',lib.calls);self.assertNotIn('TMSiResetDeviceDataBuffer',lib.calls)
    def test_no_configuration_or_reset_during_transfer_and_failed_stop_once(self):
        s,lib=self.session();s.command('startRecordingDownload',download())
        with self.assertRaises(Failure)as f:s.command('resetCard')
        self.assertEqual(f.exception.code,'busy');self.assertNotIn('TMSiResetDeviceCard',lib.calls)
        s,lib=self.session('transfer-stop-error');s.command('startRecordingDownload',download())
        with self.assertRaises(Failure):s.command('stopRecordingDownload')
        r=s.close();self.assertTrue(r['forced']);self.assertEqual(r['recordingTransferStopStatus'],0x03001005);self.assertEqual(lib.calls.count('TMSiSetDeviceCardFileRequest'),2);self.assertEqual(lib.calls.count('TMSiCloseInterface'),1)
    def test_driver_global_events_keep_foreign_ids_and_exact_ambiguous_empty_status(self):
        s,lib=self.session();self.assertEqual(s.command('getEventCount')['count'],1);e=s.command('getEvent');self.assertEqual(e['scope'],'driver-global');self.assertEqual(e['event']['TMSiDeviceID'],99);self.assertEqual(s.command('getEvent')['nativeStatus'],0x03001012);self.assertEqual(s.command('resetEvents')['nativeStatus'],0)
        s,lib=self.session('event-buffer-code');e=s.command('getEvent');self.assertEqual(e['nativeStatus'],0x03001009);self.assertIsNone(e['event'])
    def test_missing_control_exports_are_optional_for_base_and_full_widths_apply_to_writes(self):
        with patch('declaration_abi.sys.version_info',(3,10,0)):
            with self.assertRaises(Failure)as failed:ABI('test','a'*64,library=FakeLibrary())
            self.assertEqual(failed.exception.code,'backend-version')
        lib=FakeLibrary('control-missing');api=ABI('test','a'*64,library=lib);self.assertEqual(len(api.info()['symbols']),20)
        with self.assertRaises(Failure):api.enable_controls()
        s,lib=self.session();cfg=zero('TMSiTime');cfg['Year']=32768
        with self.assertRaises(Failure):s.command('setClock',{'clock':cfg})
        self.assertEqual(lib.writes,[])
if __name__=='__main__':unittest.main()

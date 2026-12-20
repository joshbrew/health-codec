import ctypes as C,struct,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src/integrations/tmsi/saga'))
from saga_abi import ABI,Failure,STRUCTURES as S,snapshot,construct
from saga_runtime import Session
from tmsi_saga_fake import FakeLibrary
from tmsi_saga_runtime_test import options
def zero(name):
    return snapshot(S[name](),name)
def config():return {'configuration':{**zero('TMSiDevSetConfig'),'DRSerialNumber':7,'NrOfChannels':5,'SetBaseSampleRateHz':4096,'PinKey':bytes([255,0,1,2])},'channels':[{**zero('TMSiDevSetChCfg'),'ChanNr':i,'ChanDivider':0}for i in range(5)]}
def download():return {'fileId':65535,'channelIndices':[0,1,2,3],'layoutProvenance':'host-declared-recording-layout','batchSamples':128,'maxSampleSets':4}
class ManagementLifetime(unittest.TestCase):
    def session(self,scenario='normal'):
        lib=FakeLibrary(scenario);o=options();o['operation']='manage';s=Session(o,api=ABI('test','a'*64,library=lib));self.addCleanup(s.close);return s,lib
    def test_open_idle_never_resets_starts_live_or_writes(self):
        s,lib=self.session();self.assertEqual(len(s.result['runtime']['symbols']),17);self.assertNotIn('TMSiSetDeviceSampling',lib.calls);self.assertNotIn('TMSiResetDeviceDataBuffer',lib.calls);self.assertEqual(lib.writes,[])
    def test_full_config_preserves_pin_and_explicit_flags_no_auto_readback(self):
        s,lib=self.session();value=config();before=len(lib.calls);r=s.command('setConfiguration',value);self.assertEqual(r['requested'],value);self.assertEqual(lib.calls[before:],['TMSiSetDeviceConfig']);self.assertEqual(lib.writes[0][1][-4:],bytes([255,0,1,2]));self.assertEqual(s.command('getConfiguration')['configuration']['BaseSampleRateHz'],4096)
    def test_native_nested_clock_and_scheduled_fields_roundtrip(self):
        s,lib=self.session();cfg=s.command('getRecordingConfiguration');self.assertEqual(cfg['StartTime']['Year'],126);self.assertEqual(cfg['PatientID'][0],255);self.assertEqual(s.command('setRecordingConfiguration',{'configuration':cfg})['requested'],cfg);clock=zero('TMSiTime');clock.update(Year=126,Month=0);self.assertEqual(s.command('setClock',{'clock':clock})['requested'],clock)
    def test_wrong_identity_missing_fields_and_duplicate_rows_never_write(self):
        for patch in ['serial','rows','missing']:
            s,lib=self.session();value=config()
            if patch=='serial':value['configuration']['DRSerialNumber']=8
            elif patch=='rows':value['channels'][1]['ChanNr']=0
            else:del value['configuration']['StoreAsDefault']
            with self.assertRaises(Failure):s.command('setConfiguration',value)
            self.assertEqual(lib.writes,[])
    def test_card_list_keeps_unsigned_id_nested_time_and_capacity(self):
        s,lib=self.session();r=s.command('getRecordings',{'capacity':1});row=S['TMSiDevRecList'].from_buffer_copy(r['packedRecordings'].raw);self.assertEqual(row.RecFileID,65535);self.assertEqual(row.StartTime.Month,0);self.assertTrue(r['atCapacity'])
        s,lib=self.session('storage-overflow')
        with self.assertRaises(Failure):s.command('getRecordings',{'capacity':1})
    def test_inspect_starts_and_stops_no_data_or_invented_impedance_count(self):
        s,lib=self.session();r=s.command('inspectRecording',{'fileId':65535});self.assertEqual(r['metadata']['RecFileID'],-1);self.assertEqual(r['impedanceCapacity'],3);self.assertEqual(r['transferStop']['nativeStatus'],0);self.assertEqual(lib.calls.count('TMSiGetRecordingFile'),2);self.assertNotIn('TMSiGetDeviceData',lib.calls)
    def test_download_raw_tag_host_declared_layout_budget_and_matching_stop(self):
        s,lib=self.session();s.command('startRecordingDownload',download());a=s.command('readRecording');b=s.command('readRecording');self.assertEqual(a['dataType'],3);self.assertEqual(struct.unpack('<8I',a['samples'].raw)[1],0x7fc12345);self.assertEqual(b['sequence'],1);calls=len(lib.calls);self.assertIsNone(s.command('readRecording'));self.assertEqual(len(lib.calls),calls);self.assertEqual(s.command('getRecordingTransferStatus')['deliveredSampleSets'],4);r=s.close();self.assertTrue(r['recordingTransferStopped']);self.assertFalse(r['standaloneRecordingStopped']);self.assertNotIn('TMSiSetDeviceSampling',lib.calls)
    def test_settings_refused_during_transfer_and_stored_tag_never_live(self):
        s,lib=self.session();s.command('startRecordingDownload',download())
        with self.assertRaises(Failure)as f:s.command('setClock',{'clock':zero('TMSiTime')})
        self.assertEqual(f.exception.code,'busy');self.assertEqual(lib.writes,[])
        s,lib=self.session('stored-wrong-kind');s.command('startRecordingDownload',download())
        with self.assertRaises(Failure):s.command('readRecording')
        s,lib=self.session('count-overflow');s.command('startRecordingDownload',download())
        with self.assertRaises(Failure)as f:s.command('readRecording')
        self.assertEqual(f.exception.code,'capacity')
        s,lib=self.session('no-data');s.command('startRecordingDownload',download());self.assertIsNone(s.command('readRecording'));self.assertEqual(s.command('getRecordingTransferStatus')['deliveredSampleSets'],0)
    def test_failed_stop_once_and_exact_status_survives_cleanup(self):
        s,lib=self.session('transfer-stop-error');s.command('startRecordingDownload',download())
        with self.assertRaises(Failure):s.command('stopRecordingDownload')
        r=s.close();self.assertTrue(r['forced']);self.assertEqual(r['recordingTransferStopStatus'],0x03001005);self.assertEqual(lib.calls.count('TMSiGetRecordingFile'),2);self.assertEqual(lib.calls.count('TMSiCloseDevice'),1)
    def test_optional_controls_bind_lazily_and_nested_bytes_have_exact_width(self):
        lib=FakeLibrary('control-missing');api=ABI('test','a'*64,library=lib);self.assertEqual(len(api.info()['symbols']),11)
        with self.assertRaises(Failure):api.enable_controls()
        cfg=zero('TMSiDevRecCfg');cfg['PatientID']=b'bad'
        with self.assertRaises(Failure):construct(cfg,'TMSiDevRecCfg')
if __name__=='__main__':unittest.main()

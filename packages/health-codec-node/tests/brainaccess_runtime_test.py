"""Focused native lifetime checks;real ctypes buffers/callbacks,no SDK/device."""
from pathlib import Path
import ctypes as C
import struct
import sys
import threading
import unittest
root=Path(__file__).resolve().parent.parent/'src/integrations/brainaccess'
sys.path.insert(0,str(root))
from abi import ABI,Failure,CoreConfig,ChargingSettings
from runtime import Session,QUARANTINED
from brainaccess_fake import FakeLibrary


def options():
    return {'operation':'init','libraryPath':str(root/'test.dll'),'source':{'targetUserId':'owner','connectionId':'session','deviceId':'device','transport':'native'},
            'deviceName':'BA TEST 007','expectedSerial':7,'channels':[{'channelId':1,'label':'C3'},{'channelId':2,'label':'C4'},{'channelId':65535,'label':'raw'}],
            'sampleRateHz':250,'transitionTimeoutMs':30,'closeTimeoutMs':15000,'leaseMs':30000,'maxBufferedChunks':256,
            'maxBufferedBytes':8388608,'maxChunkBytes':1048576,'maxSamples':4096,'maxValues':262144,'maxDevices':64}


class NativeLifecycle(unittest.TestCase):
    def session(self,scenario='normal',patch=None):
        lib=FakeLibrary(scenario);o=options();o.update(patch or{});s=Session(o,api=ABI('test',library=lib),settle_sleep=lambda _:None)
        self.addCleanup(s.close);return s,lib

    def test_pointer_copy_and_no_per_sample_messages(self):
        s,lib=self.session();r=s.pull()
        self.assertEqual(struct.unpack('<4Q',r['rows'][0].raw),(2**64-1,0,0,2))
        self.assertEqual(len(r['rows']),13);self.assertEqual(s.queue_stats()['admittedChunks'],1)
        self.assertEqual(struct.unpack('<f',r['rows'][1].raw[:4])[0],-0.0)

    def test_start_load_connect_barriers_precede_following_manager_operations(self):
        s,lib=self.session();names=lib.calls
        self.assertLess(names.index('eeg_manager_connect'),names.index('eeg_manager_get_device_info'))
        self.assertLess(names.index('eeg_manager_load_config'),names.index('eeg_manager_start_stream'))
        self.assertLess(names.index('eeg_manager_start_stream'),names.index('eeg_manager_get_channel_index'))

    def test_callbacks_after_first_make_no_manager_calls(self):
        s,lib=self.session();before=list(lib.calls)
        t=threading.Thread(target=lib.emit);t.start();t.join(1)
        self.assertFalse(t.is_alive());self.assertEqual(before,lib.calls)
        self.assertEqual(s.queue_stats()['admittedChunks'],2)

    def test_clean_stop_unregistration_disconnect_free_core_order_and_idempotence(self):
        s,lib=self.session();r=s.close();again=list(lib.calls)
        self.assertIs(r,s.close());self.assertEqual(again,lib.calls)
        self.assertFalse(r['forced']);self.assertTrue(r['nativeStreamStopped'])
        self.assertLess(again.index('eeg_manager_stop_stream'),again.index('eeg_manager_disconnect'))
        self.assertLess(again.index('eeg_manager_disconnect'),again.index('eeg_manager_free'))
        self.assertLess(again.index('eeg_manager_free'),again.index('core_close'))

    def test_uncompleted_connect_keeps_callbacks_and_manager_quarantined(self):
        lib=FakeLibrary('connect-timeout')
        with self.assertRaises(Failure)as failed:Session(options(),api=ABI('test',library=lib),settle_sleep=lambda _:None)
        self.assertEqual(failed.exception.code,'deadline');self.assertTrue(failed.exception.cleanup_report['quarantined'])
        self.assertTrue(QUARANTINED[-1].callbacks)
        self.assertNotIn('eeg_manager_disconnect',lib.calls);self.assertNotIn('eeg_manager_free',lib.calls);self.assertNotIn('core_close',lib.calls)

    def test_failed_stop_never_frees_a_possibly_running_manager(self):
        s,lib=self.session('stop-timeout');r=s.close()
        self.assertTrue(r['forced']);self.assertFalse(r['managerFreed']);self.assertNotIn('eeg_manager_free',lib.calls)

    def test_overflow_retains_first_packet_without_overwrite_and_stops_copying(self):
        s,lib=self.session(patch={'maxBufferedChunks':1});original=s.records[0][0]['rows'][0].raw
        lib.emit();self.assertEqual(s.fatal,'capacity');self.assertEqual(len(s.records),1);self.assertEqual(original,s.records[0][0]['rows'][0].raw)
        self.assertEqual(s.queue_stats()['admittedChunks'],1);lib.emit();self.assertEqual(len(s.records),1)

    def test_exact_struct_sizes_and_config_offsets_are_64bit_source_abi(self):
        self.assertEqual(C.sizeof(CoreConfig),432);self.assertEqual(CoreConfig.log_path.offset,8)
        self.assertEqual(CoreConfig.chunk_size.offset,216);self.assertEqual(CoreConfig.adapter_index.offset,425)
        self.assertEqual(CoreConfig.log_level.offset,208);self.assertEqual(CoreConfig.append_logs.offset,209)
        self.assertEqual(CoreConfig.thread_ids_enabled.offset,212)
        self.assertEqual(C.sizeof(ChargingSettings),2);self.assertEqual(ChargingSettings.sleep_timeout.offset,1)

    def test_fixed_callbacks_survive_repeated_cycles_and_ignore_stale_tokens(self):
        s,lib=self.session(patch={'controls':['stream']});callbacks=list(s.callbacks)
        for i in range(100):
            first=s.command('pause',{});self.assertTrue(first['changed'])
            self.assertFalse(s.command('pause',{})['changed']);self.assertIsNone(s.pull())
            lib.emit();self.assertEqual(s.queue_stats()['queuedChunks'],0)
            s.void_future(1);s.bool_future(False,1)
            resumed=s.command('resume',{});self.assertEqual(resumed['episode'],i+1)
            self.assertFalse(s.command('resume',{})['changed']);self.assertEqual(s.pull()['sequence'],i+1)
        self.assertEqual(callbacks,s.callbacks);self.assertEqual(len(s.callbacks),5);self.assertIsNone(s.future)

    def test_capture_gain_bias_impedance_reapplied_and_core_patch_precedes_manager(self):
        patch={'channels':[{'channelId':1,'label':'C3','gain':12,'bias':True},{'channelId':2,'label':'C4','gain':4},{'channelId':65535,'label':'raw'}],
               'impedanceMode':'hz7_8','controls':['stream'],'sampleRateHz':500,
               'coreConfig':{'chunkSize':50,'appendLogs':False,'logLevel':4,'threadIdsEnabled':True}}
        s,lib=self.session(patch=patch)
        self.assertLess(lib.calls.index('core_set_config'),lib.calls.index('eeg_manager_new'))
        self.assertEqual(s.meta['sampleRateHz'],500);self.assertEqual(s.meta['measurementMode'],'impedance-excitation')
        self.assertEqual(lib.gains,{1:5,2:2});self.assertEqual(lib.bias,1);self.assertEqual(lib.impedance,1)
        self.assertEqual(s.config()['logLevel'],4);self.assertFalse(s.config()['appendLogs'])
        s.command('pause',{});lib.gains={};lib.bias=None;lib.impedance=0
        s.command('resume',{});self.assertEqual(lib.gains,{1:5,2:2});self.assertEqual(lib.bias,1);self.assertEqual(lib.impedance,1)

    def test_backend_grants_checked_before_native_mutations(self):
        s,lib=self.session();before=list(lib.calls)
        for method,args in [('pause',{}),('resume',{}),('annotate',{'text':'hello'}),('clearAnnotations',{}),('setChargingSettings',{'enabledOnWhileCharging':True,'sleepTimeoutMinutes':20})]:
            with self.assertRaises(Failure)as failed:s.command(method,args)
            self.assertEqual(failed.exception.code,'unsupported')
        # Identity verification is allowed;no setter/stream/annotation mutation.
        self.assertTrue(all(n in ('eeg_manager_is_connected','eeg_manager_get_device_info')for n in lib.calls[len(before):]))

    def test_shutdown_preserves_nonzero_c_status_without_clean_claim(self):
        s,lib=self.session('close-error');result=s.close()
        self.assertEqual(result['coreCloseStatus'],8);self.assertTrue(result['coreCloseCompleted']);self.assertTrue(result['forced'])

    def test_uint8_rate_code_converts_to_hz_for_all_declared_rates(self):
        for rate in [250,500,1000,2000,4000,8000,16000]:
            s,lib=self.session(patch={'sampleRateHz':rate});self.assertEqual(s.meta['sampleRateHz'],rate);s.close()

    def test_controls_preserve_ascii_unsigned_timeout_and_native_return_contracts(self):
        s,lib=self.session(patch={'controls':['annotate','clearAnnotations','charging']})
        self.assertEqual(s.command('getChargingSettings',{})['sleepTimeoutMinutes'],200)
        self.assertTrue(s.command('setChargingSettings',{'enabledOnWhileCharging':True,'sleepTimeoutMinutes':255})['matchesRequested'])
        self.assertTrue(s.command('annotate',{'text':'a sample note'})['accepted']);self.assertEqual(lib.annotation_writes,[b'a sample note'])
        self.assertFalse(s.command('clearAnnotations',{})['clearedVerified']);self.assertEqual(s.annotations({})['total'],0)
        for bad in ['','\0','é','a'*1025]:
            with self.assertRaises(Failure):s.command('annotate',{'text':bad})

    def test_core_readback_mismatch_and_invalid_electrode_fail_closed(self):
        for scenario,patch in [('config-drift',{'coreConfig':{'chunkSize':50}}),('normal',{'channels':[{'channelId':65535,'label':'invalid-gain','gain':2}]})]:
            lib=FakeLibrary(scenario);o=options();o.update(patch)
            with self.assertRaises(Failure):Session(o,api=ABI('test',library=lib),settle_sleep=lambda _:None)
            self.assertNotIn('eeg_manager_start_stream',lib.calls)

    def test_resume_rejects_changed_row_dtypes_before_read_release(self):
        s,lib=self.session('resume-drift',{'controls':['stream']});s.command('pause',{})
        with self.assertRaises(Failure)as failed:s.command('resume',{})
        self.assertEqual(failed.exception.code,'format')


if __name__=='__main__':unittest.main()

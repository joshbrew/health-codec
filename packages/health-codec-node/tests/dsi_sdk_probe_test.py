import ctypes as C,hashlib,json,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'src/integrations/dsi/sdk'));sys.path.insert(0,str(Path(__file__).parent))
from probe import Session,SCHEMA,DECLARATIONS,cbytes,Failure
from declaration_abi import DeclarationABI
from dsi_sdk_fake import FakeLibrary
def options(**kw):return {'operation':'inspect','libraryPath':str(root/'missing.dll'),'librarySha256':'a'*64,'expectedApiVersion':'1.13.1','leaseMs':30000,**kw}
class ProbeTests(unittest.TestCase):
    def test_actual_pointer_width_version_and_only_two_called_exports(self):
        lib=FakeLibrary();s=Session(options(),lib);r=s.result
        self.assertEqual(lib.calls,['DSI_Error','DSI_GetAPIVersion','DSI_Error'])
        self.assertEqual(r['apiVersionBytes'].raw,b'1.13.1');self.assertEqual(r['cLongBits'],C.sizeof(C.c_long)*8)
        self.assertEqual(len(r['availableExports'])+len(r['missingExports']),115)
        self.assertEqual(lib.DSI_GetAPIVersion.restype,C.c_void_p);self.assertEqual(lib.DSI_GetAPIVersion.argtypes,[])
        self.assertEqual(s.close(),{'deviceOpened':False})
    def test_no_handle_or_control_is_called_for_symbol_inventory(self):
        lib=FakeLibrary();Session(options(),lib)
        self.assertNotIn('DSI_Headset_GetSerialNumber',lib.calls)
        self.assertEqual(SCHEMA['declaredExports']['DSI_Headset_WaitForBatch']['returns'],'void')
    def test_mismatched_null_nonascii_and_overlong_versions_fail(self):
        for scenario,code in [('wrong-version','backend-version'),('null-version','backend-version'),('nonascii-version','backend-version'),('long-version','capacity')]:
            with self.subTest(scenario=scenario),self.assertRaises(Failure)as e:Session(options(),FakeLibrary(scenario))
            self.assertEqual(e.exception.code,code)
    def test_missing_export_and_native_error_fail_without_version_or_device_call(self):
        for scenario,code in [('missing-version','backend-version'),('native-error','device')]:
            lib=FakeLibrary(scenario)
            with self.assertRaises(Failure)as e:Session(options(),lib)
            self.assertEqual(e.exception.code,code);self.assertNotIn('DSI_GetAPIVersion',lib.calls)
    def test_hash_rejected_before_native_loader(self):
        with tempfile.TemporaryDirectory()as stage:
            p=Path(stage)/'not-a-library.dll';p.write_bytes(b'original test bytes')
            with patch('declaration_abi.C.CDLL')as load,self.assertRaises(Failure)as e:DeclarationABI(str(p),'a'*64,DECLARATIONS)
            self.assertEqual(e.exception.code,'ownership');load.assert_not_called()
    def test_matching_hash_still_uses_only_explicit_path_and_declared_signatures(self):
        with tempfile.TemporaryDirectory()as stage:
            p=Path(stage)/'test.dll';p.write_bytes(b'fixture');lib=FakeLibrary()
            with patch('declaration_abi.C.CDLL',return_value=lib)as load:
                s=Session(options(libraryPath=str(p),librarySha256=hashlib.sha256(b'fixture').hexdigest()))
            load.assert_called_once_with(str(p));self.assertFalse(s.result['installedBinaryAbiAccepted'])
    def test_bad_option_shapes_fail_before_library_load(self):
        for change in [{'expectedApiVersion':''},{'expectedApiVersion':'\x00'},{'librarySha256':'A'*64},{'operation':'init'},{'unknown':1}]:
            with self.subTest(change=change),patch('declaration_abi.C.CDLL')as load,self.assertRaises(Failure):Session(options(**change))
            load.assert_not_called()
    def test_bounded_cstring_reads_exact_bytes_without_decoding_or_unbounded_copy(self):
        b=C.create_string_buffer(b'\xff\x80');self.assertEqual(cbytes(C.addressof(b),2),b'\xff\x80');self.assertIsNone(cbytes(0,2))
        with self.assertRaises(Failure)as e:cbytes(C.addressof(b),1)
        self.assertEqual(e.exception.code,'capacity')
if __name__=='__main__':unittest.main()

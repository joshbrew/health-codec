"""Public runtime/model/distribution audit from saved metadata/docs;never load a vendor backend.
Usage: python audit-orbbec-runtime.py <final-audit-input-dir> <legacy-input-dir> <output.json>
"""
import hashlib,json,re,sys
from pathlib import Path

def table(text,heading,columns):
    section=text.split(heading,1)[1].split('\n## ',1)[0]
    rows=[]
    for line in section.splitlines():
        if not line.startswith('|'):continue
        cells=[x.strip().replace('**','') for x in line.strip('|').split('|')]
        if len(cells)!=columns or all(re.fullmatch(r'[-: ]+',x) for x in cells) or cells[0]=='Products List':continue
        rows.append(cells)
    return rows

def audit(current,legacy):
    current,legacy=Path(current),Path(legacy)
    docs={name:(current/name).read_bytes() for name in ['wrapper-README.md','SDK-README.md','distribution.json','introduction.html']}
    dist=json.loads(docs['distribution.json']);assert dist['info']['version']=='2.1.3'
    products=table(docs['SDK-README.md'].decode('utf-8'),'### 1.4 Supported Devices',3)
    assert len(products)==27
    legacy_text=(legacy/'SDK-README.md').read_text(encoding='utf-8')
    files=[{'fileName':f['filename'],'sha256':f['digests']['sha256'],'size':f['size'],'uploadTime':f['upload_time_iso_8601']} for f in dist['urls']]
    rows=[{'model':name,'sourceMinimumFirmware':minimum,'sourceRecommendedFirmware':recommended,'adapterAdmission':'outside fixed RGB-D/IMU grammar' if name.startswith('Pulsar') else 'candidate:actual exact fixed-format profile inspection required','acceptance':'priority1,last'} for name,minimum,recommended in products]
    return {'schemaVersion':1,'id':'orbbec','reviewedAt':'2026-10-31','status':'selected-baseline-implemented','scope':'Explicit v1/v2 direct exact-profile fixed-layout RGB-D/IR/IMU,metadata/state/calibration/property controls/network;v2 owned recording and paused playback. Dynamic profile admission,not per-model certification.',
      'sourceFacts':'evidence/coverage/orbbec-coverage.json#sdkSourceFacts','legacySourceFacts':'evidence/coverage/orbbec-coverage.json#legacySdkSourceFacts',
      'documentHashes':{name:hashlib.sha256(raw).hexdigest() for name,raw in docs.items()},
      'publicSources':[
        {'url':'https://github.com/orbbec/OrbbecSDK_v2/blob/575347ca742d219ef61b1e214e97043f17f48d23/README.md','purpose':'Pinned SDK2.10.6 model/firmware/platform table,OpenNI/UVC migration scope and Windows timestamp/Linux permissions setup.'},
        {'url':'https://github.com/orbbec/pyorbbecsdk/blob/4d01233f1ac6a3dc03ac702cc976c8886ed670cf/README.md','purpose':'Pinned wrapper2.1.3 source/runtime/distribution guidance;its broad network examples do not override the SDK family support table.'},
        {'url':'https://pypi.org/pypi/pyorbbecsdk2/2.1.3/json','purpose':'28public wheel filename/hash/size/ABI descriptors and declared dependencies,not SDK installation or platform acceptance.'},
        {'url':'https://orbbec.github.io/pyorbbecsdk/source/1_overview/Introduction.html','purpose':'Current family comparison snapshot;not a substitute for the pinned SDK contract.'},
        {'url':'https://github.com/orbbec/OrbbecSDK/blob/v1.10.16/README.md','purpose':'Historical SDK-v1 model/platform/driver scope;legacy source hashes and route specifics remain in coverage.'}],
      'pythonDistribution':{'name':dist['info']['name'],'version':dist['info']['version'],'requiresPython':dist['info']['requires_python'],'declaredDependencies':dist['info']['requires_dist'],'files':files},
      'runtimePolicy':{'javascript':'Node22+;core snapshots/types/common injection remain browser-safe','cpython':['3.11','3.12','3.13','3.14'],'standardGilRequired':True,'runtimeGateBeforeBackendImportAndContext':True,'exercised':'Windows x64 CPython3.11 with original simulated SDK only','v2ExactDistribution':'pyorbbecsdk2==2.1.3,import pyorbbecsdk,native SDK2.10.6','v1SourceContract':'tag1.3.4/commit7c8328700110b17ede015ea84b464997a9968744,native1.10.16;host extension path/hash,observed wrapperVersion:null','v1ReleaseWheelAssets':0,'sourceBuildAndDependentLibraries':'Host-owned matching ABI/SDK;binary hash is not proof of source/build or dependent-library integrity','windowsX64WheelsWithinAdapterAbi':['3.11','3.12','3.13','3.14'],'linuxX64AndAarch64WheelTag':'manylinux_2_27 for CP311–314;host libc/platform checks required','macosWheelTagsWithinAdapterAbi':{'3.11':'macosx_11_0_universal2','3.12':'macosx_11_0_universal2','3.13':'macosx_11_0_universal2','3.14':'macosx_26_0_arm64'},'notProvidedByThisRoute':['Windows32/ARM64 wheel','LinuxARM32 wheel','CPython<3.11','PyPy','free-threaded CPython','Android/iOS native SDK wrapper'],'vendorNativeAcceptance':'priority1,last'},
      'sdkV2AdvertisedModels':rows,
      'sdkV1AdvertisedModels':[{'model':name,'sourceFirmware':firmware,'adapterAdmission':'candidate:SDK/platform/device inspection required;historical table is not firmware installation guidance','acceptance':'priority1,last'} for name,firmware in table(legacy_text,'## Product support',2)],
      'capabilityPolicy':{'v1V2Identity':'Explicit incompatible families,no automatic fallback/firmware migration','v1Exceptions':'docs/motion/ORBBEC-V1.md#same-handlesexplicit-binding-differences','imaging':'Exact offered Y16/Z16 depth,fixed Y8/Y16/Z16/RGB/BGR/RGBA/BGRA video;unknown stride/full SDK padding retained','motion':'Exact native enum profile IDs,XYZ/temperature/sdk-native units/full SDK bytes;not raw ADC or universally SI-scaled','nativeTools':'read,metadata,stats,lastFailure,closed,close,listProperties,getProperty,setProperty,getDeviceState;v2 recordingPause/Resume and playbackStatus/Pause/Resume/SetRate','outsideSelectedScope':['Pulsar LiDAR/range/point-cloud grammar','packed/compressed/H26x/MJPG/raw phase/confidence/perception formats','SDK alignment/point-cloud/filter pipeline','structured/write-only/string/preset/firmware/network reconfiguration controls','standalone OpenNI2/Astra SDK','SDK-v1 historical recorder/playback constructor route'],'missingFields':'Typed nulls,original enums/units/clocks/raw buffers;no inferred validity/stride/profile fallback','deviceAccess':'V2 requests exclusive SDK mode where supported;v1 has no selector. Shared JS-runtime lease lasts through actual exit;not an OS/cross-worker lock.'},
      'resourcePolicy':{'canonicalLimits':'evidence/coverage/orbbec-coverage.json#limits','queue':'O(1) count/estimated-byte deque;fail closed,not silent latest overwrite','copy':'One native capsule snapshot,canonical byte transport;common borrows owned bytes','canonicalWire':'Version1 unchanged;bulk host Buffer or native Uint8Array base64 when available,portable browser fallback;exact owned subranges','fullHdExample':{'width':1920,'height':1080,'preservedFrameBytes':4216320,'paddingBytesPerRowInSimulator':64,'default16MiBFrameCapacityIgnoringOtherRecords':3,'payloadMiBPerSecondFor30Fps':round(4216320*30/1048576,3)},'httpEncodedReplyLimitBytes':8388608,'httpLimitIndependentOfNativeFrameLimit':True,'allMemoryBound':False,'extraMemory':'SDK/driver queues,base64/JSON/IPC transient allocations and host application retention outside callback budget','recording':'Opt-in native cloning and65535-frame per-sensor queues;size admission after exit,not disk quota;zero timestamps/six-hour policy/_error recovery documented','playback':'Native ten-frame queues;paused admission does not purge queued data or guarantee non-real-time lossless playback'},
      'evidence':{'focusedRuntimeResourceTests':'packages/health-codec-node/tests/orbbec-resources.test.mjs','workerHttp':'packages/health-codec-node/tests/orbbec-resources-server.test.mjs','offlineInstalledPackages':'packages/health-codec-node/scripts/check-orbbec-package.mjs','benchmark':'evidence/reports/orbbec-benchmark.json','sourceAudit':'packages/health-codec/scripts/audit-orbbec-runtime.py','actualVendorSdkExecuted':False,'hardwareAcceptance':'priority1,last'}}

if __name__=='__main__':Path(sys.argv[3]).write_text(json.dumps(audit(sys.argv[1],sys.argv[2]),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

"""Synthetic callback/resource proof. No SDK,radio,device or vendor Python imports.
Run with -B;results describe this host's Python copy path,not device throughput.
"""
import ctypes as C
import gc
import json
from pathlib import Path
import platform
import sys
import time
import tracemalloc

package=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(package/'src/integrations/brainaccess'))
sys.path.insert(0,str(package/'tests'))
from abi import ABI,TYPES
from runtime import Session
from brainaccess_fake import FakeLibrary
from brainaccess_runtime_test import options

class Counter:
    def __init__(self):self.count=0
    def append(self,_):self.count+=1

lib=FakeLibrary();o=options();o['controls']=['stream']
session=Session(o,api=ABI('synthetic-only',library=lib),settle_sleep=lambda _:None)
session.pull();lib.calls=Counter()
samples=64;chunks=10000
arrays=[(TYPES[k][0]*samples)()for k in lib.typecodes]
pointers=(C.c_void_p*len(arrays))(*(C.addressof(row)for row in arrays))
raw_bytes=sum(C.sizeof(row)for row in arrays)

def copy_chunks(count):
    for _ in range(count):
        before=lib.calls.count
        session.accept_chunk(pointers,samples,None)
        assert lib.calls.count==before, 'Steady-state callback called a manager function'
        chunk=session.pull()
        assert chunk['sampleCount']==samples and len(chunk['rows'])==len(arrays)
        assert not session.records

copy_chunks(100)
started=time.perf_counter();copy_chunks(chunks);seconds=time.perf_counter()-started
gc.collect();tracemalloc.start();baseline=tracemalloc.get_traced_memory()[0]
copy_chunks(1000);gc.collect();after_copy,peak_copy=tracemalloc.get_traced_memory()
callbacks=tuple(session.callbacks)
for _ in range(1000):
    session.command('pause',{});session.command('resume',{});session.pull()
gc.collect();after_cycles,peak_cycles=tracemalloc.get_traced_memory();tracemalloc.stop()
assert tuple(session.callbacks)==callbacks and len(callbacks)==5 and session.future is None
assert session.queue_stats()['queuedChunks']==0 and session.queue_stats()['queuedBytes']==0
assert after_cycles-baseline<262144, 'Unexpected retained growth in bounded synthetic path'
closed=session.close();assert closed['forced']is False
report={'schemaVersion':1,'integration':'brainaccess','reviewedAt':'2026-10-31','kind':'synthetic-copy-and-lifetime-only',
        'pythonVersion':platform.python_version(),'platform':sys.platform,
        'throughput':{'chunks':chunks,'rows':len(arrays),'samplesPerChunk':samples,'rawBytesPerChunk':raw_bytes,
                      'elapsedSeconds':seconds,'chunksPerSecond':chunks/seconds,'rawMiBPerSecond':chunks*raw_bytes/seconds/1048576,
                      'includes':['synchronous C-pointer owned copies','bounded deque admission','identity verification','queue consumption'],
                      'excludes':['real native SDK','Bluetooth/driver timing','pipe serialization','Node/common projection','network consumers','signal processing']},
        'resources':{'copyIterationsWithTracing':1000,'pauseResumeCyclesWithTracing':1000,'fixedLifetimeCallbackObjects':len(callbacks),
                     'activeFutureRecordsAfterTransitions':0,'queueChunksAtEnd':0,'queueBytesAtEnd':0,
                     'pythonTracedRetainedGrowthBytes':after_cycles-baseline,'pythonTracedPeakBytes':max(peak_copy,peak_cycles),
                     'nativeSdkHeapBoundClaimed':False,'processRssBoundClaimed':False,'managerCallsInSteadyStateCallback':0,
                     'perSampleMessages':0,'cleanShutdown':True},'physicalHardware':False,'vendorSdkLoaded':False}
destination=Path(sys.argv[1])if len(sys.argv)>1 else package.parent/'health-codec/evidence/reports/brainaccess-native-benchmark.json'
destination.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'syntheticCopyMiBPerSecond':round(report['throughput']['rawMiBPerSecond'],2),'fixedCallbacks':len(callbacks),
                  'retainedGrowthBytes':report['resources']['pythonTracedRetainedGrowthBytes'],'physicalHardware':False}))

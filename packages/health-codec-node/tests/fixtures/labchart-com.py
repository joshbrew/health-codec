"""Synthetic read-only COM contract;actual bridge/STA/pipe code still runs. Not a vendor simulator/capture."""
import atexit
import importlib.metadata
import math
import os
import runpy
import sys
import threading
import time
import types

mode = os.environ.get("HEALTH_CODEC_LABCHART_FIXTURE", "normal")
owner = None
sink = None
calls = []
class ComError(Exception):
    hresult = -2147467259
def touch(name):
    assert threading.get_ident() == owner, "COM accessed outside its STA"
    calls.append(name)
def initialize(flags):
    global owner
    owner = threading.get_ident()
    calls.append("STA-initialize")
def uninitialize(): touch("STA-release")
class Document:
    def __init__(self): self.reads = 0
    @property
    def FullName(self):
        touch("FullName")
        return r"C:\fixture\other.adicht" if mode == "rename" and self.reads else r"C:\fixture\capture.adicht"
    @property
    def Name(self): touch("Name");return "capture.adicht"
    @property
    def NumberOfChannels(self): touch("NumberOfChannels");return 2
    @property
    def NumberOfRecords(self): touch("NumberOfRecords");return 1
    @property
    def IsSampling(self): touch("IsSampling");return mode == "live"
    def GetRecordLength(self, record):
        touch("GetRecordLength")
        assert record == 1
        return 2 if mode == "shrink" and self.reads else 6
    def GetRecordSecsPerTick(self, record):
        touch("GetRecordSecsPerTick")
        assert record == 0
        return 0.001
    def GetChannelData(self, flag, channel, record, start, count):
        touch("GetChannelData")
        assert flag == 0 and 1 <= channel <= 2 and record == 1 and start >= 1 and 1 <= count <= 4096
        self.reads += 1
        if mode == "hang": time.sleep(30)
        if mode == "private-error": raise ComError("private participant or path")
        if mode == "bad-scalar": return [None]
        count = max(0, count - 1) if mode == "short-return" else count
        return tuple([-0.0, math.nan, math.inf][i-1] if channel == 1 and i <= 3 else channel*100+i for i in range(start,start+count))
    def __getattr__(self,name):
        calls.append("FORBIDDEN:"+name)
        raise AssertionError("Undocumented/source-writing COM call")
class Application:
    def __init__(self): self.document = Document()
    @property
    def ActiveDocument(self): touch("ActiveDocument");return self.document
app = Application()
def active(progid):
    touch("GetActiveObject")
    assert progid == "ADIChart.Application"
    return app
class Sink:
    def __init__(self, document, handler): self.handler=handler();self.sent=False
    def close(self): touch("event-sink-close")
def events(document, handler):
    global sink
    touch("WithEvents")
    sink = Sink(document,handler)
    return sink
def pump():
    touch("PumpWaitingMessages")
    if sink and not sink.sent:
        sink.sent=True
        sink.handler.OnStartSampling()
        sink.handler.OnStartSamplingBlock()
        sink.handler.OnNewSamples(6)
        sink.handler.OnCommentAdded("fixture note",0,0,3)
        sink.handler.OnSelectionChange()
        sink.handler.OnFinishSamplingBlock()
        sink.handler.OnFinishSampling()
        if mode == "event-overflow":
            for i in range(10): sink.handler.OnNewSamples(i)
com = types.ModuleType("pythoncom")
com.COINIT_APARTMENTTHREADED=2
com.CoInitializeEx=initialize
com.CoUninitialize=uninitialize
com.PumpWaitingMessages=pump
client = types.ModuleType("win32com.client")
client.GetActiveObject=active
client.WithEvents=events
package = types.ModuleType("win32com")
package.__path__=[]
package.client=client
sys.modules.update({"pythoncom":com,"win32com":package,"win32com.client":client})
original_version=importlib.metadata.version
importlib.metadata.version=lambda name: ("311" if mode=="old-version" else "312") if name=="pywin32" else original_version(name)
def save_log():
    path=os.environ.get("HEALTH_CODEC_LABCHART_LOG")
    if path:
        import json
        with open(path,"w",encoding="utf8") as f: json.dump(calls,f)
atexit.register(save_log)
# The fixture substitutes COM entirely;allow protocol-only tests on other hosts.
sys.platform = "win32"
runpy.run_path(sys.argv[-1],run_name="__main__")

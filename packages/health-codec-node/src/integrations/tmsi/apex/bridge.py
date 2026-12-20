"""Explicit APEX methods over canonical health-wire framing."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'transports'/'process'/'python'))
from apex_runtime import Session
from native_bridge import serve_native
def main(factory=Session):
    parameters=['setConfiguration','setClock','setRecordingConfiguration','setChannelConfiguration','setReferenceConfiguration','setInterfaceConfiguration','getInterfaceStatus','getRecordings','inspectRecording','startRecordingDownload']
    serve_native(factory,['read','getStatus','getConfiguration','getPowerStatus','getInterfaceStatus','getClock','getCardStatus','getRecordingConfiguration','getChannelConfiguration','getReferenceConfiguration','resetCard','resetToFactoryDefaults','getEvent','getEventCount','resetEvents','readRecording','getRecordingTransferStatus','stopRecordingDownload']+parameters,parameters,pairing=True)
if __name__=='__main__':main()

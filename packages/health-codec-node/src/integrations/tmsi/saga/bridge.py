"""Explicit SAGA methods over canonical health-wire framing."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'transports'/'process'/'python'))
from saga_runtime import Session
from native_bridge import serve_native
def main(factory=Session):
    parameters=['setConfiguration','setClock','getRecordings','inspectRecording','setRecordingConfiguration','startRecordingDownload']
    serve_native(factory,['read','getStatus','getConfiguration','getFullStatus','getSensors','getRecordingConfiguration','readRecording','stopRecordingDownload','getRecordingTransferStatus']+parameters,parameters)
if __name__=='__main__':main()

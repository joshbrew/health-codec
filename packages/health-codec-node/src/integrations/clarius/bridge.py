"""Cast's opt-in child host uses the existing canonical health-wire transport."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'transports'/'process'/'python'))
from cast_runtime import Session
from native_bridge import serve_native
if __name__=='__main__':serve_native(Session,['read','status','probeInfo'],maximum=50331648)

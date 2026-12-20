"""No library/device:wait after receiving init,to exercise bounded parent cancellation."""
import os,sys,time
from pathlib import Path
root=Path(__file__).resolve().parents[2]/'src/transports/process/python'
sys.path.insert(0,str(root))
from health_wire import read
read(sys.stdin.buffer,8388608)
while True:time.sleep(.05)

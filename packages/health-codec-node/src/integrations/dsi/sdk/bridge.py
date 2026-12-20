import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from acquisition import Session
from management import METHODS
from native_bridge import serve_native
def main(factory=Session):serve_native(factory,['read','getStatus']+METHODS,METHODS)
if __name__=='__main__':main()

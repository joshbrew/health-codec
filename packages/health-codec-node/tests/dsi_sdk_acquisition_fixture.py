import sys
from pathlib import Path
root=Path(__file__).resolve().parent;candidate=root.parent/'src/integrations/dsi/sdk'
if not candidate.exists():candidate=root/'node_modules/health-codec-node/src/integrations/dsi/sdk'
sys.path.insert(0,str(candidate));sys.path.insert(0,str(root))
from acquisition import Session
from dsi_sdk_acquisition_fake import FakeLibrary
from bridge import main
main(lambda o:Session(o,FakeLibrary(Path(o['libraryPath']).stem,o['queueSamples'])))

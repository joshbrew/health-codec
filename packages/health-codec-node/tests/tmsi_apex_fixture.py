import sys
from pathlib import Path
root=Path(__file__).resolve().parent;candidate=root.parent/'src/integrations/tmsi/apex'
if not candidate.exists():candidate=root/'node_modules/health-codec-node/src/integrations/tmsi/apex'
sys.path.insert(0,str(candidate));sys.path.insert(0,str(root))
from apex_abi import ABI
class FixtureABI(ABI):
    def info(self):
        value=super().info();scenario=self.lib.scenario
        if scenario=='runtime-layout-mismatch':value['structSizes']['TMSiTime']+=1
        if scenario=='runtime-symbol-mismatch':value['symbols'][0]='unexpected-export'
        return value
from apex_runtime import Session
from tmsi_apex_fake import FakeLibrary
from bridge import main
main(lambda o:Session(o,api=FixtureABI(o['libraryPath'],o['librarySha256'],library=FakeLibrary(Path(o['libraryPath']).stem))))

import sys
from pathlib import Path
root=Path(__file__).resolve().parent
candidate=root.parent/'src/integrations/tmsi/saga'
if not candidate.exists():candidate=root/'node_modules/health-codec-node/src/integrations/tmsi/saga'
sys.path.insert(0,str(candidate))
sys.path.insert(0,str(root))
from saga_abi import ABI
class FixtureABI(ABI):
    def info(self):
        value=super().info();scenario=self.lib.scenario
        if scenario=='runtime-layout-mismatch':value['structSizes']['TMSiTime']+=1
        if scenario=='runtime-symbol-mismatch':value['symbols'][0]='unexpected-export'
        return value
from saga_runtime import Session
from tmsi_saga_fake import FakeLibrary
from bridge import main
def factory(options):return Session(options,api=FixtureABI(options['libraryPath'],options['librarySha256'],library=FakeLibrary(Path(options['libraryPath']).stem)))
main(factory)

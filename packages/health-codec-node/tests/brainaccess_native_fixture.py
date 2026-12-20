from pathlib import Path
import sys
root=Path(__file__).resolve().parent.parent/'src/integrations/brainaccess'
if not root.is_dir():root=Path(__file__).resolve().parent/'node_modules/health-codec-node/src/integrations/brainaccess'
sys.path.insert(0,str(root))
from abi import ABI
from runtime import Session
from bridge import main
from brainaccess_fake import FakeLibrary


def factory(options):
    path=Path(options['libraryPath']);scenario=path.stem
    return Session(options,api=ABI(str(path),library=FakeLibrary(scenario,path.parent)),settle_sleep=lambda _:None)


if __name__=='__main__':main(factory)

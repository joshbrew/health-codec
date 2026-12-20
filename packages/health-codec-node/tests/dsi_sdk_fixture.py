import sys
from pathlib import Path
root=Path(__file__).resolve().parent;candidate=root.parent/'src/integrations/dsi/sdk'
if not candidate.exists():candidate=root/'node_modules/health-codec-node/src/integrations/dsi/sdk'
sys.path.insert(0,str(candidate));sys.path.insert(0,str(root))
from probe import Session
from dsi_sdk_fake import FakeLibrary
from native_bridge import serve_native
def factory(options):
    scenario=Path(options['libraryPath']).stem
    session=Session(options,library=FakeLibrary(scenario))
    if scenario=='duplicate-export':session.result['missingExports'][0]=session.result['availableExports'][0]
    if scenario=='wrong-header':session.result['declarationHeaderVersion']='future'
    if scenario=='invented-device':session.result['deviceOpened']=True
    return session
serve_native(factory,[])

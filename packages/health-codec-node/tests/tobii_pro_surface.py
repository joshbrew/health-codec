"""Check the real bridge and original fake against pinned public API facts without loading an SDK."""
import ast
import importlib.util
import json
from pathlib import Path
import sys

base=Path(__file__).resolve().parent
surface=json.loads((base.parents[1]/'health-codec/tests/fixtures/tobii-pro-sdk-surface.json').read_text())
spec=importlib.util.spec_from_file_location('fixture',base/'tobii_pro_fixture.py')
fixture=importlib.util.module_from_spec(spec)
spec.loader.exec_module(fixture)
sdk=fixture.SDK({'address':'tet-tcp://fixture/surface','serial':'SURFACE'})
root=base.parent/'src/integrations/tobii-pro'
public=set(surface['moduleFunctions'])|set(surface['moduleAttributes'])|set(surface['classes'])|set(surface['subscriptionConstants'])|set(surface['capabilityConstants'])
used=set()
for file in ['bridge.py','controls.py']:
    tree=ast.parse((root/file).read_text())
    for n in ast.walk(tree):
        if isinstance(n,ast.Attribute) and ((isinstance(n.value,ast.Name) and n.value.id=='sdk') or (isinstance(n.value,ast.Attribute) and n.value.attr=='sdk')):used.add(n.attr)
assert used<=public,sorted(used-public)
assert not hasattr(sdk,'get_sdk_version')
assert sdk.__version__=='2.1.0.3'
methods=surface['classes']['EyeTracker']['methods']
control=fixture.bridge.ControlOwner
module=__import__('controls')
called=set(module.READS.values())|{x[1]for x in module.WRITES.values()}|{'subscribe_to','unsubscribe_from'}
assert called==set(methods),(called,set(methods))
calibration={'enter_calibration_mode','leave_calibration_mode','collect_data','discard_data','compute_and_apply'}
assert set(surface['classes']['ScreenBasedCalibration']['methods'])==calibration
assert set(surface['classes']['ScreenBasedMonocularCalibration']['methods'])==calibration
for method,args in methods.items():
    fn=getattr(fixture.Tracker,method)
    import inspect
    actual=list(inspect.signature(fn).parameters)
    assert len(actual)-1==len(args),(method,actual,args)
for name,value in surface['subscriptionConstants'].items():assert getattr(sdk,name)==value,(name,value)
print(json.dumps({'usedModuleSymbols':sorted(used),'coveredDeviceMethods':sorted(called),'subscriptions':len(surface['subscriptionConstants']),'vendorCodeExecuted':False}))

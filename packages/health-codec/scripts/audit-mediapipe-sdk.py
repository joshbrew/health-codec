"""Static facts from a host-provisioned public SDK1.2.0 package/types and model metadata.
Usage: python audit-mediapipe-sdk.py <test-assets-root> <output.json>
No vendor code is imported or executed by this audit.
"""
import hashlib,json,re,sys
from pathlib import Path

def audit(root):
 root=Path(root);p=json.loads((root/'package.json').read_text(encoding='utf-8'));assert p['name']=='@mediapipe/tasks-vision' and p['version']=='1.2.0'
 raw=(root/'vision.d.ts').read_bytes();assert raw==(root/'runtime/vision.d.ts').read_bytes();types=raw.decode('utf-8');tasks={}
 for task,name in [('pose','PoseLandmarker'),('hand','HandLandmarker'),('face','FaceLandmarker'),('holistic','HolisticLandmarker'),('gesture','GestureRecognizer')]:
  body=re.search(r'export declare (?:interface|class) '+name+r'Result\s*(?:\{)(.*?)(?=\n\})',types,re.S).group(1)
  fields=re.findall(r'^\s*(?:readonly\s+)?(\w+)\??:\s*[^\n]+;',body,re.M);tasks[task]={'sdkClass':name,'nativeResultFields':list(dict.fromkeys(fields)),'imageMethod':'recognize' if task=='gesture' else 'detect','videoMethod':'recognizeForVideo' if task=='gesture' else 'detectForVideo','callbackSnapshot':task in ('pose','holistic')}
 return {'schemaVersion':1,'sdkContract':'@mediapipe/tasks-vision@1.2.0','package':{'name':p['name'],'version':p['version'],'integrity':p['dist']['integrity'],'tarball':p['dist']['tarball'],'unpackedBytes':p['dist']['unpackedSize'],'runtimeDependencies':p.get('dependencies',{})},'typesSha256':hashlib.sha256(raw).hexdigest(),'runtimeModuleSha256':hashlib.sha256((root/'runtime/vision_bundle.mjs').read_bytes()).hexdigest(),'tasks':tasks,'moduleWorkerFileset':{'forVisionTasksHasModuleFlag':'forVisionTasks(basePath?: string, useModule?: boolean)' in types,'simdAssumedForModuleLoader':'For ES6 Modules, SIMD is assumed to be always supported' in types},'maskContract':{'declaredPublicInterpolateValues':'readonly interpolateValues: boolean;' in types,'observedPublicInterpolateValues':'undefined on the actual1.2.0 masks exercised;typed snapshot emits null,no private-field inspection','callbackLifetimeDocumented':'only valid for the duration of the callback' in types,'ownership':'Copy native getAsFloat32Array inside the synchronous callback;transfer that owned buffer. Borrowed MPMask objects are never returned or retained.'},'modelAndImageTestAssets':[a for a in json.loads((root/'assets.json').read_text(encoding='utf-8')) if 'sha256'in a],'sources':[{'url':'https://registry.npmjs.org/@mediapipe/tasks-vision/1.2.0','purpose':'Exact public package/API/type contract;no dependency in health-codec.'},{'url':'https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js','purpose':'Synchronous inference/worker use and input timestamps.'},{'url':'https://ai.google.dev/edge/api/mediapipe/js/tasks-vision','purpose':'Native output/mask/matrix/landmark/options APIs.'}],'sdkBodyRedistributed':False}

if __name__=='__main__':Path(sys.argv[2]).write_text(json.dumps(audit(sys.argv[1]),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

"""Read only public C declaration facts; never import/execute a vendor SDK."""
import hashlib,json,re,sys
from pathlib import Path

def facts(path):
    text=Path(path).read_text(encoding='utf-8').replace('\r\n','\n')
    clean=re.sub(r'/\*.*?\*/','',text,flags=re.S)
    exports={}
    for returns,name,args in re.findall(r'^DSI_API_FUNC\(\s*(.*?)\s*,\s*(DSI_\w+)\s*,\s*\((.*?)\)',clean,re.M):
        if name in exports:raise ValueError('Duplicate export')
        exports[name]={'returns':' '.join(returns.split()),'parameters':[]if args.strip()=='void'else[' '.join(a.split())for a in args.split(',')]}
    version='.'.join(re.search(r'^#define\s+'+name+r'\s+(\d+)',clean,re.M).group(1)for name in ['DSI_API_MAJOR_VERSION','DSI_API_MINOR_VERSION','DSI_API_BUILD'])
    if not exports:raise ValueError('No declarations')
    return {'headerVersion':version,'lfSha256':hashlib.sha256(text.encode()).hexdigest(),'exports':exports}

if __name__=='__main__':
    f=facts(sys.argv[1]);root=Path(__file__).resolve().parents[2]
    schema=json.loads((root/'health-codec-node/src/integrations/dsi/sdk/abi.json').read_text())
    assert f['exports']==schema['declaredExports']and f['headerVersion']==schema['headerVersion']and f['lfSha256']==schema['source']['lfSha256']
    for name,spec in schema['functions'].items():
        assert f['exports'][name]=={'returns':'const char *','parameters':[]}
        assert spec=={'returns':'handle','arguments':[]}
    c_types={'void':'void','int':'i32','bool_t':'i32','unsigned int':'u32','double':'f64','size_t':'size_t','const char *':'cstring','void *':'handle','DSI_Headset':'handle','DSI_Channel':'handle','DSI_Source':'handle','DSI_ProcessingStage':'handle','DSI_SampleCallback':'sampleCallback','DSI_MessageCallback':'messageCallback','DSI_SourceSelection':'i32'}
    for name,spec in (schema.get('acquisitionFunctions',{})|schema.get('managementFunctions',{})).items():
        fact=f['exports'][name]
        result=c_types[fact['returns']]
        assert spec['returns']==('handle'if result=='cstring'else result)
        assert spec['arguments']==[c_types[re.sub(r'\s+\w+$','',p)]for p in fact['parameters']]
    hints=(root/'health-codec-node/src/dsi-sdk.d.ts').read_text().split('export type DsiSdkExport =',1)[1].split('export class',1)[0]
    assert re.findall(r'[\"\x27](DSI_\w+)[\"\x27]',hints)==list(f['exports'])
    assert f['exports']['DSI_Headset_WaitForBatch']['returns']=='void'
    assert len(f['exports'])==115
    report={'schemaVersion':1,'integration':'dsi','reviewedAt':'2026-10-31','source':schema['source'],'headerVersion':f['headerVersion'],'declaredExports':f['exports'],'sourceReconciliation':'matched','concreteExportHints':'matched','effectiveProbeExports':list(schema['functions']),'sourceCalls':0,'vendorImported':False,'nativeLibraryLoaded':False,'physicalHardware':False,'remaining':['Direct acquisition/common source/native control implementations and recording/export audit','Current official guide uses double WaitForBatch vs pinned1.13.1 header void;no ABI blending or unreviewed symbol calls','Runtime/driver/header compatibility and real headset acceptance remain unverified']}
    report['effectiveAcquisitionExports']=schema.get('acquisitionFunctions',{})
    report['effectiveManagementExports']=schema.get('managementFunctions',{})
    selected=set(schema['functions'])|set(schema.get('acquisitionFunctions',{}))|set(schema.get('managementFunctions',{}))
    excluded=schema.get('excludedExports',{})
    if excluded:
        assert set(excluded)==set(f['exports'])-selected
        assert all(type(reason)is str and reason for reason in excluded.values())
        report['excludedExports']=excluded
        assert len(selected)==90 and len(excluded)==25
    report['effectiveBoundCount']=len(selected)
    if excluded:
        header=Path(sys.argv[1]).read_text()
        enum=re.search(r'typedef enum \{(.*?)\} DSI_SourceSelection;',header,re.S).group(1)
        values={}
        for name,expression in re.findall(r'(\w+)\s*=\s*([^,\n]+)',enum):
            terms=expression.translate(str.maketrans('','', '() ')).split('+')
            values[name]=sum(values[t]if t in values else int(t,0)for t in terms)
        expected={name[0].lower()+name[1:]:value for name,value in values.items()}
        folder=root/'health-codec-node/src/integrations/dsi/sdk'
        js=(folder/'management.mjs').read_text().split('export const dsiSdkSourceSelections = Object.freeze({',1)[1].split('});',1)[0]
        ts=(folder/'management.d.ts').read_text().split('export declare const dsiSdkSourceSelections: Readonly<{',1)[1].split('}>;',1)[0]
        for text in [js,ts]:assert {n:int(v)for n,v in re.findall(r'(\w+):\s*(\d+)',text)}==expected
        assert len(expected)==13
        report['sourceSelectionValues']=expected
        report['remaining']=['25 individually listed alternate/debug/custom-processing declarations are outside the selected operational baseline','Current official guide uses double WaitForBatch vs pinned1.13.1 header void;current SDK/ADC/feature variants require separate reviewed declarations','Exact DSI recording/export and access-gated TCP/optical schemas require versioned contracts and fixtures','Actual licensed runtime/driver/model/firmware/platform/calibration/timing acceptance remains priority1,last']
    if len(sys.argv)>2:Path(sys.argv[2]).write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({'headerVersion':f['headerVersion'],'declarations':len(f['exports']),'probeExports':len(schema['functions']),'sourceReconciliation':'matched','nativeCalls':0}))

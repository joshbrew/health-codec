"""Independent h5py fixture generator. Run with h5py 3.15.1 and numpy installed.
Synthetic values only; no participant data. Test fixtures are excluded from packages.
"""
from pathlib import Path
import sys
if len(sys.argv)>1:
    sys.path.insert(0, sys.argv[1])
import h5py
import numpy as np
root=Path(__file__).parent/'snirf'
root.mkdir(exist_ok=True)
def text(group,name,value):
    group.create_dataset(name,data=value,dtype=h5py.string_dtype('utf-8'))
def subject(file,name,processed=False):
    g=file.create_group(name);meta=g.create_group('metaDataTags')
    for key,value in {'SubjectID':'synthetic-'+name,'MeasurementDate':'2020-01-01','MeasurementTime':'12:34:56Z','LengthUnit':'mm','TimeUnit':'ms','FrequencyUnit':'Hz'}.items():text(meta,key,value)
    probe=g.create_group('probe');probe['wavelengths']=np.array([760,850],dtype='float64')
    probe['sourcePos3D']=np.array([[0,0,0]],dtype='float64');probe['detectorPos3D']=np.array([[30,0,0]],dtype='float64')
    text(probe,'coordinateSystem','synthetic');text(probe,'sourceLabels',np.array([['source760','source850']],dtype=object))
    data=g.create_group('data1');matrix=np.arange(14,dtype='float32').reshape(7,2);matrix[2,0]=np.nan
    data.create_dataset('dataTimeSeries',data=matrix,chunks=(3,2),compression='gzip')
    data['time']=np.array([100,2],dtype='float64')
    for i in (1,2):
        m=data.create_group('measurementList'+str(i))
        for key,value in {'sourceIndex':1,'detectorIndex':1,'wavelengthIndex':0 if processed else i,'dataType':99999 if processed else 1,'dataTypeIndex':1}.items():m[key]=np.int32(value)
        if processed:text(m,'dataTypeLabel','HbO' if i==1 else 'HbR')
        text(m,'dataUnit','M' if processed else 'count')
        m['moduleIndex']=np.int32(6)
    aux=g.create_group('aux1');text(aux,'name','ACCEL_X');text(aux,'dataUnit','g');aux['timeOffset']=np.float64(12345)
    aux['time']=np.array([1,3,8],dtype='float32');aux['dataTimeSeries']=np.array([[10],[20],[30]],dtype='float64')
    stim=g.create_group('stim1');text(stim,'name','Synthetic task α');stim['data']=np.array([[.1,.2,1,17],[.4,.3,1,18]],dtype='float64')
    text(stim,'dataLabels',np.array(['onset','duration','value','trial'],dtype=object))
    extension=g.create_group('vendor');extension['exactCounter']=np.array([2**60+7],dtype='int64');text(extension,'notes','synthetic only')
    return g
with h5py.File(root/'independent.snirf','w',track_order=True) as f:
    text(f,'formatVersion','1.1');subject(f,'nirs1');subject(f,'nirs2',True)
for kind in ('soft','external','cycle'):
    with h5py.File(root/(kind+'.snirf'),'w') as f:
        text(f,'formatVersion','1.1');g=subject(f,'nirs')
        if kind=='soft':g['alias']=h5py.SoftLink('/nirs/probe')
        elif kind=='external':g['external']=h5py.ExternalLink('independent.snirf','/nirs1/probe')
        else:g['loop']=g
print('Generated four synthetic HDF5/SNIRF test files')

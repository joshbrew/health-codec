"""Original sparse/chunked HDF5 source;logical matrices are large,only selected synthetic chunks are stored."""
import sys
if len(sys.argv)>2 and sys.argv[2]:
    sys.path.insert(0,sys.argv[2])
import h5py
import numpy as np
rows=1048576
with h5py.File(sys.argv[1],'w') as f:
    f['formatVersion']='1.1'
    for n in (1,2):
        g=f.create_group('nirs'+str(n));m=g.create_group('metaDataTags')
        for k,v in {'SubjectID':'synthetic-resource'if n==1 else'excluded-resource','MeasurementDate':'2020-01-01','MeasurementTime':'00:00:00Z','LengthUnit':'mm','TimeUnit':'ms','FrequencyUnit':'Hz'}.items():m[k]=v
        p=g.create_group('probe');p['wavelengths']=np.array([780,850],dtype='float64');p['sourcePos3D']=np.array([[0,0,0]],dtype='float64');p['detectorPos3D']=np.array([[30,0,0]],dtype='float64')
        d=g.create_group('data1');a=d.create_dataset('dataTimeSeries',shape=(rows,2),dtype='float32',chunks=(1024,2),compression='gzip',fillvalue=0)
        a[257:418,:]=np.arange(514,836,dtype='float32').reshape(161,2);a[-1,:]=[-17,23];d['time']=np.array([0,1],dtype='float64')
        for i in (1,2):
            item=d.create_group('measurementList'+str(i))
            for k,v in {'sourceIndex':1,'detectorIndex':1,'wavelengthIndex':i,'dataType':1,'dataTypeIndex':1}.items():item[k]=np.int32(v)
            item['dataUnit']='counts'
print('created original synthetic optical source')

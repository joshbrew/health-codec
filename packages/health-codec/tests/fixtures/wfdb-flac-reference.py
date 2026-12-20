"""Original FLAC synthetic corpus with independent WFDB4.3.1 reader acceptance."""
import json, os, sys
import numpy as np
import soundfile as sf
import wfdb
root=os.path.abspath(sys.argv[1]);os.makedirs(root,exist_ok=True)
evidence={"wfdb":wfdb.__version__,"soundfile":sf.__version__,"libsndfile":sf.__libsndfile_version__,"records":[]}
for fmt,bits in [(508,8),(516,16),(524,24),(524,16)]:
    name=f"flac{fmt}_{bits}";bad=-(2**(bits-1))
    data=np.array([[17,19],[23,29],[bad,-3],[0,1],[20,50],[4,7],[100,99],[23,42]],dtype=np.int32)
    sf.write(os.path.join(root,name+'.dat'),data*(2**(32-bits)),96000,format='FLAC',subtype={8:'PCM_S8',16:'PCM_16',24:'PCM_24'}[bits])
    channels=data[2:];checks=[((int(channels[:,i].sum())+32768)%65536)-32768 for i in range(2)]
    with open(os.path.join(root,name+'.hea'),'w') as f:
        f.write(f'{name} 2 125 3\n')
        for i in range(2):f.write(f'{name}.dat {fmt}x2+2 200(0)/mV {bits} 0 {channels[0,i]} {checks[i]} 0 channel{i}\n')
    native=wfdb.rdrecord(os.path.join(root,name),physical=False,smooth_frames=False,ignore_skew=True)
    for i in range(2):assert np.array_equal(native.e_d_signal[i],channels[:,i])
    evidence['records'].append(dict(name=name,format=fmt,bits=bits,digital=channels.T.tolist(),checksums=checks,spf=2,offset=2))
name='flac_large';n=70000;data=((np.arange(n*4,dtype=np.int32).reshape(n,4)*37)%60000)-30000
sf.write(os.path.join(root,name+'.dat'),data*65536,96000,format='FLAC',subtype='PCM_16')
checks=[((int(data[:,i].sum())+32768)%65536)-32768 for i in range(4)]
with open(os.path.join(root,name+'.hea'),'w') as f:
    f.write(f'{name} 4 250 {n}\n')
    for i in range(4):f.write(f'{name}.dat 516 200(0)/mV 16 0 {data[0,i]} {checks[i]} 0 channel{i}\n')
read=wfdb.rdrecord(os.path.join(root,name),physical=False,ignore_skew=True)
assert np.array_equal(read.d_signal,data)
evidence['large']={'name':name,'samples':n,'channels':4,'checksums':checks}
with open(os.path.join(root,'flac-expected.json'),'w') as f:json.dump(evidence,f,indent=2)
print(json.dumps(evidence))

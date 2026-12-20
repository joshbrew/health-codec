"""Development-only adapter for separately fetched,hash-pinned SUPRA CUDA packing kernel.
No SDK/CUDA code is redistributed/imported by the package. Compiles as a scalar
CPU peer by supplying one CUDA thread index per call;packing expressions unchanged.
"""
import hashlib,json,sys
from pathlib import Path
base=Path(sys.argv[1]);out=Path(sys.argv[2])
manifest=json.loads((Path(__file__).resolve().parents[1]/'src/integrations/cephasonics/source.json').read_text())
key='src/SupraLib/InputOutput/UsIntCephasonicsCc.cu';raw=(base/key).read_bytes()
assert hashlib.sha256(raw).hexdigest()==manifest['upstream']['files'][key]['sha256']
s=raw.decode();start=s.index('union CephasonicsRawData4Channels');end=s.index('\n\tUsIntCephasonicsCc::UsIntCephasonicsCc',start);kernel=s[start:end]
assert kernel.count('__global__')==1 and kernel.count('copyUnscramble(')==1
prefix='''// Temporary adapted upstream reference;not a shipped implementation.
#include <cstdint>
#include <cstddef>
#include <cstdio>
#include <vector>
#ifdef _WIN32
#include <io.h>
#include <fcntl.h>
#endif
#define __global__
#define __restrict__ __restrict
struct ScalarThread{int x,y;};
ScalarThread blockDim{1,1},blockIdx{0,0},threadIdx{0,0};
'''
suffix='''
int main(){
#ifdef _WIN32
  _setmode(_fileno(stdin),_O_BINARY);_setmode(_fileno(stdout),_O_BINARY);
#endif
  uint32_t beams,samples;
  if(fread(&beams,4,1,stdin)!=1||fread(&samples,4,1,stdin)!=1)return 2;
  const uint64_t values=uint64_t(beams)*64*samples;if(values>16777216)return 3;
  std::vector<uint8_t> packed(values*3/2);std::vector<int16_t> decoded(values);
  if(fread(packed.data(),1,packed.size(),stdin)!=packed.size())return 4;
  for(uint32_t b=0;b<beams;b++)for(uint32_t s=0;s<samples;s++){
    blockIdx.x=s;blockIdx.y=b;
    copyUnscramble(beams,samples,64,96,0,1,packed.data(),decoded.data());
  }
  if(fwrite(decoded.data(),2,decoded.size(),stdout)!=decoded.size())return 5;
  return 0;
}
'''
out.write_text(prefix+kernel+suffix,encoding='utf-8');print(json.dumps({'upstreamHashMatched':True,'kernelExpressionsChanged':False,'scalarThreadAdapter':True,'cudaRuntime':False,'sourceBundled':False}))

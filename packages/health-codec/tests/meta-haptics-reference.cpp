// Test-only independent scheduler over the pinned Meta native C oscillator API.
#include <cstdio>
#include <cstdint>
#include <vector>
#include "haptic_renderer/renderer.h"
template<typename T> T read(FILE* f) { T v{}; if(fread(&v,sizeof(v),1,f)!=1) throw 1; return v; }
struct Amplitude { double time;float value;uint32_t emphasis;float a,f; };
struct Frequency { double time;float value; };
int main(int argc,char**argv) {
 if(argc!=3)return 2;
 FILE* in=nullptr;FILE* out=nullptr;fopen_s(&in,argv[1],"rb");fopen_s(&out,argv[2],"wb");if(!in||!out)return 3;
 try {
  uint32_t cases=read<uint32_t>(in);
  for(uint32_t n=0;n<cases;n++) {
   auto mode=static_cast<HapticRendererMode>(read<uint32_t>(in));const float rate=read<float>(in);
   HapticRendererContinuousOscillatorSettings c{};c.gain=read<float>(in);c.emphasis_ducking=read<float>(in);c.frequency_min=read<float>(in);c.frequency_max=read<float>(in);
   HapticRendererEmphasisOscillatorSettings e{};e.gain=read<float>(in);e.fade_out_percent=read<float>(in);
   for(auto p:{&e.frequency_min,&e.frequency_max}){p->output_frequency=read<float>(in);p->duration_ms=read<float>(in);p->shape=static_cast<HapticRendererEmphasisShape>(read<uint32_t>(in));}
   std::vector<Amplitude> amp;std::vector<Frequency> freq;
   uint32_t count=read<uint32_t>(in);for(uint32_t i=0;i<count;i++){Amplitude a{};a.time=read<double>(in);a.value=read<float>(in);a.emphasis=read<uint32_t>(in);a.a=read<float>(in);a.f=read<float>(in);amp.push_back(a);}
   count=read<uint32_t>(in);for(uint32_t i=0;i<count;i++){Frequency f{};f.time=read<double>(in);f.value=read<float>(in);freq.push_back(f);}
   const uint32_t samples=read<uint32_t>(in);HapticRenderer r{};haptic_renderer_init(&r,rate,mode,&c,&e);
   haptic_renderer_start_amplitude_ramp(&r,amp[0].value,0);
   haptic_renderer_start_frequency_ramp(&r,freq.empty()?.5f:freq[0].value,0);
   size_t ai=0,fi=0;
   for(uint32_t s=0;s<samples;s++){
    const double seconds=static_cast<double>(s)/rate;
    while(ai<amp.size()&&amp[ai].time<=seconds){const auto p=amp[ai++];if(p.emphasis)haptic_renderer_start_emphasis(&r,p.a,p.f);if(ai<amp.size())haptic_renderer_start_amplitude_ramp(&r,amp[ai].value,static_cast<float>(amp[ai].time-seconds));}
    while(fi<freq.size()&&freq[fi].time<=seconds){fi++;if(fi<freq.size())haptic_renderer_start_frequency_ramp(&r,freq[fi].value,static_cast<float>(freq[fi].time-seconds));}
    const float v=haptic_renderer_process(&r);if(fwrite(&v,sizeof(v),1,out)!=1)throw 2;
   }
  }
  if(fgetc(in)!=EOF)throw 3;
 } catch(...) {fclose(in);fclose(out);return 4;}
 fclose(in);return fclose(out)?5:0;
}

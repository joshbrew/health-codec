// Test-only adapter around explicitly supplied pinned upstream source. No USB,
// FTDI implementation,firmware image,driver,background thread or device object.
#include <falcon/firmware/FalconFirmwareNovintSDK.h>
#include <cstring>
#include <iostream>
#include <array>
struct Formatter:libnifalcon::FalconFirmwareNovintSDK {
 void input(std::array<int,3> force,unsigned led,bool home){setForces(force);setLEDStatus(led);setHomingMode(home);formatInput();}
 bool output(const unsigned char* p){std::memcpy(m_rawData,p,16);m_currentOutputIndex=0;return formatOutput();}
 const unsigned char* command(){return m_rawInput;}
};
int main(){
 Formatter f;unsigned seed=12345;
 for(unsigned i=0;i<512;i++){
  std::array<int,3> values;for(auto& n:values){seed=seed*1664525u+1013904223u;n=int(seed&65535u)-32768;}
  const unsigned led=(i%8)*2;const bool home=(i&8)!=0;
  f.input(values,led,home);
  unsigned char packet[16];std::memcpy(packet,f.command(),16);
  // Change command flags into a response's7-bit buttons/homing field.
  packet[13]=65+(i%128);packet[14]=static_cast<unsigned char>(i%256);
  if(!f.output(packet))return 2;
  const auto encoders=f.getEncoderValues();
  if(encoders!=values)return 3;
  std::cout<<"{\"packet\":[";for(unsigned j=0;j<16;j++){if(j)std::cout<<',';std::cout<<unsigned(packet[j]);}
  std::cout<<"],\"encoders\":["<<encoders[0]<<','<<encoders[1]<<','<<encoders[2]<<"],\"gripMask\":"<<unsigned(*f.getGripInfo())<<",\"homingMask\":"<<f.getHomingModeStatus()<<",\"rawStringBytes\":"<<f.getRawReturn().size()<<",\"ledMask\":"<<led<<",\"homingMode\":"<<(home?"true":"false")<<",\"command\":[";
  for(unsigned j=0;j<16;j++){if(j)std::cout<<',';std::cout<<unsigned(f.command()[j]);}
  std::cout<<"]}\n";
 }
}

using System;using System.Collections.Generic;using System.Runtime.InteropServices;using System.Runtime.CompilerServices;
using Windows.Devices.Haptics;using Windows.Foundation.Metadata;
namespace HealthCodec.WindowsHaptics {
    /** Construct on the input-owning thread. SDK objects never move to a substitute worker.
     * Native full-SDK callbacks remain available through WithManager on the same session owner. */
    public sealed class WinRtInputBackend:IInputBackend {
        private const string TypeName="Windows.Devices.Haptics.InputHapticsManager";
        [DllImport("kernel32.dll")]private static extern uint GetCurrentThreadId();
        private readonly uint threadId;
        private readonly Api api;
        public uint ThreadId{get{return threadId;}}
        public WinRtInputBackend(){
            threadId=GetCurrentThreadId();
            // Keep newer WinRT types isolated from the absent-API path.
            if(ApiInformation.IsTypePresent(TypeName)&&ApiInformation.IsMethodPresent(TypeName,"GetForCurrentThread",0))api=NewApi();
        }
        [MethodImpl(MethodImplOptions.NoInlining)]private static Api NewApi(){return new Api();}
        private void CheckAccess(){if(GetCurrentThreadId()!=threadId)throw new InvalidOperationException("InputHapticsManager must remain on its native input thread");}
        public InputState Describe(){
            CheckAccess();if(api!=null)return api.Describe(threadId);
            return new InputState{threadId=threadId,apiPresent=false,supported=false,devicePresent=null,methods=new string[0],currentDeviceType=null,controller=null,knownWaveforms=new Dictionary<string,int>()};
        }
        public void ValidatePlay(InputCue cue){CheckAccess();if(api==null)throw new NotSupportedException("InputHapticsManager unavailable");api.ValidatePlay(cue);}
        public bool Send(InputCue cue){CheckAccess();if(api==null)throw new NotSupportedException("InputHapticsManager unavailable");return api.Send(cue);}
        public bool Stop(){CheckAccess();if(api==null||!api.Has("TryStopFeedback",0))throw new NotSupportedException("TryStopFeedback unavailable");return api.Stop();}
        /** Full native manager,including controller overrides and TryGetForThread,without a parallel wrapper API.
         * Callbacks run through InputSession.WithNative and must clear any temporary override in finally.
         * Never retain the manager/controller or bypass owned stop/close. */
        public void WithManager(InputSession owner,string session,Action<InputHapticsManager> action,bool mayProduceOutput,Action<InputReply> reply){
            if(owner==null||action==null)throw new ArgumentNullException("Owner and action required");
            owner.WithNative(session,b=>{
                if(!Object.ReferenceEquals(b,this))throw new InvalidOperationException("Wrong native owner");
                CheckAccess();if(api==null)throw new NotSupportedException("InputHapticsManager unavailable");action(api.Manager);
            },mayProduceOutput,reply);
        }
        private sealed class Api {
            internal readonly InputHapticsManager Manager;
            internal bool Has(string method,uint arity){return ApiInformation.IsMethodPresent(TypeName,method,arity);}
            internal Api(){Manager=InputHapticsManager.GetForCurrentThread();}
            internal InputState Describe(uint expected){
                if(Manager.ThreadId!=expected)throw new InvalidOperationException("Native thread identity mismatch");
                var methods=new List<string>();
                if(Has("TrySendHapticWaveform",2))methods.Add("waveform");
                if(Has("TrySendHapticWaveform",3))methods.Add("waveform-intensity");
                if(Has("TrySendHapticWaveformForDuration",4))methods.Add("duration");
                if(Has("TrySendHapticWaveformForPlayCount",5))methods.Add("play-count");
                if(Has("TryStopFeedback",0))methods.Add("stop");
                return new InputState{
                    threadId=Manager.ThreadId,apiPresent=true,supported=Has("IsSupported",0)&&InputHapticsManager.IsSupported(),
                    devicePresent=Has("IsHapticDevicePresent",0)?(bool?)InputHapticsManager.IsHapticDevicePresent():null,
                    methods=methods.ToArray(),
                    currentDeviceType=ApiInformation.IsPropertyPresent(TypeName,"CurrentHapticsControllerDeviceType")?(int?)Manager.CurrentHapticsControllerDeviceType:null,
                    controller=ApiInformation.IsPropertyPresent(TypeName,"CurrentHapticsController")?DescribeController(Manager.CurrentHapticsController):null,
                    knownWaveforms=Waveforms()
                };
            }
            internal void ValidatePlay(InputCue cue){
                string method=cue.kind=="waveform"?"TrySendHapticWaveform":cue.kind=="duration"?"TrySendHapticWaveformForDuration":"TrySendHapticWaveformForPlayCount";
                uint arity=cue.kind=="waveform"?(cue.intensity.HasValue?3u:2u):cue.kind=="duration"?4u:5u;
                if(!Has(method,arity)||!Has("IsSupported",0)||!InputHapticsManager.IsSupported())throw new NotSupportedException("Requested native overload unavailable");
            }
            internal bool Send(InputCue cue){
                ushort waveform=(ushort)cue.waveform,fallback=(ushort)cue.waveformFallback;
                if(cue.kind=="waveform")return cue.intensity.HasValue?Manager.TrySendHapticWaveform(waveform,fallback,cue.intensity.Value):Manager.TrySendHapticWaveform(waveform,fallback);
                if(cue.kind=="duration")return Manager.TrySendHapticWaveformForDuration(waveform,fallback,cue.intensity.Value,TimeSpan.FromTicks(NativeNumbers.ReadTicks(cue.playDurationTicks,1)));
                return Manager.TrySendHapticWaveformForPlayCount(waveform,fallback,cue.intensity.Value,cue.playCount.Value,TimeSpan.FromTicks(NativeNumbers.ReadTicks(cue.replayPauseIntervalTicks,0)));
            }
            internal bool Stop(){return Manager.TryStopFeedback();}
            private static Controller DescribeController(SimpleHapticsController c){
                if(c==null)return null;var native=c.SupportedFeedback;
                if(native.Count>4096)throw new InvalidOperationException("Controller feedback exceeds DTO capacity;use native SDK access");
                var rows=new Feedback[native.Count];for(int i=0;i<rows.Length;i++)rows[i]=new Feedback{waveform=native[i].Waveform,durationTicks=NativeNumbers.Ticks(native[i].Duration.Ticks)};
                return new Controller{id=c.Id,isIntensitySupported=c.IsIntensitySupported,isPlayCountSupported=c.IsPlayCountSupported,isPlayDurationSupported=c.IsPlayDurationSupported,isReplayPauseIntervalSupported=c.IsReplayPauseIntervalSupported,supportedFeedback=rows};
            }
            private static void Wave(Dictionary<string,int> d,string name,Func<ushort> read){if(ApiInformation.IsPropertyPresent("Windows.Devices.Haptics.KnownSimpleHapticsControllerWaveforms",name))d.Add(name,read());}
            private static Dictionary<string,int> Waveforms(){
                var d=new Dictionary<string,int>();
                Wave(d,"Click",()=>KnownSimpleHapticsControllerWaveforms.Click);
                Wave(d,"BuzzContinuous",()=>KnownSimpleHapticsControllerWaveforms.BuzzContinuous);
                Wave(d,"RumbleContinuous",()=>KnownSimpleHapticsControllerWaveforms.RumbleContinuous);
                Wave(d,"Press",()=>KnownSimpleHapticsControllerWaveforms.Press);
                Wave(d,"Release",()=>KnownSimpleHapticsControllerWaveforms.Release);
                Wave(d,"Hover",()=>KnownSimpleHapticsControllerWaveforms.Hover);
                Wave(d,"Success",()=>KnownSimpleHapticsControllerWaveforms.Success);
                Wave(d,"Error",()=>KnownSimpleHapticsControllerWaveforms.Error);
                Wave(d,"InkContinuous",()=>KnownSimpleHapticsControllerWaveforms.InkContinuous);
                Wave(d,"PencilContinuous",()=>KnownSimpleHapticsControllerWaveforms.PencilContinuous);
                Wave(d,"MarkerContinuous",()=>KnownSimpleHapticsControllerWaveforms.MarkerContinuous);
                Wave(d,"ChiselMarkerContinuous",()=>KnownSimpleHapticsControllerWaveforms.ChiselMarkerContinuous);
                Wave(d,"BrushContinuous",()=>KnownSimpleHapticsControllerWaveforms.BrushContinuous);
                Wave(d,"EraserContinuous",()=>KnownSimpleHapticsControllerWaveforms.EraserContinuous);
                Wave(d,"GalaxyPenContinuous",()=>KnownSimpleHapticsControllerWaveforms.GalaxyPenContinuous);
                Wave(d,"Collide",()=>KnownSimpleHapticsControllerWaveforms.Collide);
                Wave(d,"Align",()=>KnownSimpleHapticsControllerWaveforms.Align);
                Wave(d,"Step",()=>KnownSimpleHapticsControllerWaveforms.Step);
                Wave(d,"Grow",()=>KnownSimpleHapticsControllerWaveforms.Grow);
                return d;
            }
        }
    }
}

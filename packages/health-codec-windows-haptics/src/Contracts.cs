using System;
namespace HealthCodec.WindowsHaptics {
    // Public wire DTOs intentionally use the canonical JavaScript field spellings.
    public sealed class InputCue {
        public string kind;
        public int waveform,waveformFallback;
        public double? intensity;
        public object playDurationTicks,replayPauseIntervalTicks;
        public int? playCount;
    }
    public sealed class InputRequest {
        public string session;public InputCue cue;public long expiresAtMs;
    }
    public sealed class Feedback {public int waveform;public object durationTicks;}
    public sealed class Controller {
        public string id;
        public bool isIntensitySupported,isPlayCountSupported,isPlayDurationSupported,isReplayPauseIntervalSupported;
        public Feedback[] supportedFeedback;
    }
    public sealed class InputState {
        public string platform="windows",routing="input-thread";
        public uint threadId;
        public bool apiPresent,supported,hostActive;
        public bool? devicePresent;
        public string[] methods;
        public int? currentDeviceType;
        public Controller controller;
        public System.Collections.Generic.Dictionary<string,int> knownWaveforms;
    }
    public sealed class Opened {public string session;public InputState state;public long nativeTimeMs;}
    public sealed class OutputReceipt {public string session,method;public bool result;public long nativeTimeMs;}
    public sealed class Closed {public string session;public bool released,possibleOutput;public bool? stopResult;}
    public sealed class NativeError {public string domain="HealthCodec.WindowsInputHaptics",className,description;public int hresult;}
    public sealed class InputReply {
        public bool ok;public object value;public NativeError error;
        public static InputReply Success(object value){return new InputReply{ok=true,value=value};}
        public static InputReply Failure(Exception e){return new InputReply{ok=false,error=new NativeError{hresult=e.HResult,className=e.GetType().FullName,description=e.Message}};}
    }
    /** The app supplies an asynchronous dispatcher for its real input/UI thread.
     * False means the callback was not accepted;never run it on a substitute worker. */
    public interface IInputDispatcher {bool CheckAccess();bool TryPost(Action action);}
    /** Narrow native operations;the real SDK implementation is separate from the portable owner tests. */
    public interface IInputBackend {
        uint ThreadId{get;}
        InputState Describe();
        void ValidatePlay(InputCue owned);
        /** Session invokes ValidatePlay before policy and final generation/expiry fence,then Send without more preparation. */
        bool Send(InputCue owned);
        bool Stop();
    }
}

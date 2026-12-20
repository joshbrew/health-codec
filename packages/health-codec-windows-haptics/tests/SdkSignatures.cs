using System;using Windows.Devices.Haptics;
namespace HealthCodec.WindowsHaptics.Checks {
    /** Compile-only public signature proof. Never executed as hardware/runtime acceptance. */
    public static class SdkSignatures {
        public static void Check(InputHapticsManager m,SimpleHapticsController c){
            bool supported=InputHapticsManager.IsSupported(),present=InputHapticsManager.IsHapticDevicePresent();
            m=InputHapticsManager.GetForCurrentThread();m=InputHapticsManager.TryGetForThread(1);
            uint thread=m.ThreadId;HapticDeviceType type=m.CurrentHapticsControllerDeviceType;c=m.CurrentHapticsController;
            bool sent=m.TrySendHapticWaveform(0,0);sent=m.TrySendHapticWaveform(0,0,0);
            sent=m.TrySendHapticWaveformForDuration(0,0,1,TimeSpan.FromTicks(1));
            sent=m.TrySendHapticWaveformForPlayCount(0,0,1,1,TimeSpan.Zero);sent=m.TryStopFeedback();
            var token=m.SetOverrideHapticsController(type,c);m.ClearOverrideHapticsController(token);
            long rawToken=token.Value;
        }
    }
}

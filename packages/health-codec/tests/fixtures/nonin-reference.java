// Independent development harness for pinned OpenICE Packet/Status classes.
// No source or compiled upstream classes are shipped as health-codec runtime code.
import java.nio.file.Files;
import java.nio.file.Path;
import org.mdpnp.devices.nonin.pulseox.Packet;
import org.mdpnp.devices.nonin.pulseox.Status;

class NoninReference {
  public static void main(String[] args) throws Exception {
    byte[] raw = Files.readAllBytes(Path.of(args[0]));
    Packet packet = new Packet();
    boolean valid = true;
    for (int i = 0; i < raw.length; i += 5) {
      valid &= Packet.validChecksum(raw, i);
      packet.setFrame(raw, i);
    }
    StringBuilder out = new StringBuilder("{\"validChecksums\":").append(valid).append(",\"pleth\":[");
    for (int i = 0; i < 25; i++) { if (i > 0) out.append(','); out.append(packet.getPleth(i)); }
    out.append("],\"status\":[");
    for (int i = 128; i < 256; i++) {
      Status s = new Status().set((byte)i);
      if (i > 128) out.append(',');
      out.append('[').append(s.isArtifact()).append(',').append(s.isOutOfTrack()).append(',')
         .append(s.isSensorAlarm()).append(',').append(s.isGreenPerfusion()).append(',')
         .append(s.isRedPerfusion()).append(',').append(s.isYellowPerfusion()).append(',')
         .append(s.isSync()).append(']');
    }
    out.append("],\"nativePulseCombination\":").append(packet.getAvgHeartRateFourBeat())
       .append(",\"nativeFourBeatSpO2AfterDisplayOverwrite\":").append(packet.getAvgSpO2FourBeat()).append('}');
    System.out.println(out.toString());
    byte[] bad = raw.clone(); bad[2] ^= 1;
    if (Packet.validChecksum(bad, 0)) throw new Exception("Mutation unexpectedly accepted");
    try { new Packet().setFrame(bad, 0); throw new Exception("Corrupt frame unexpectedly accepted"); }
    catch (IllegalArgumentException expected) { }
  }
}

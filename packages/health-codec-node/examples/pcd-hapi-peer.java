import ca.uhn.hl7v2.llp.MinLowerLayerProtocol;
import ca.uhn.hl7v2.model.Message;
import ca.uhn.hl7v2.parser.PipeParser;
import ca.uhn.hl7v2.util.Terser;
import java.net.InetSocketAddress;
import java.net.Socket;

class PcdHapiPeer {
    private static final String PROFILE = "PCD-01^^1.3.6.1.4.1.19376.1.6.1.1.1^ISO";

    private static String report(String id, String sender) {
        return String.join("\r",
            "MSH|^~\\&|" + sender + "|LAB|HEALTH-CODEC|TEST|20261112120000+0000||ORU^R01^ORU_R01|" +
                id + "|T|2.6|||NE|AL||ASCII|||" + PROFILE,
            "PID|1||synthetic-only^^^LAB^PI",
            "OBR|1||fixture-order^LAB^1.2.3^ISO|69121^MDC_OBS_WAVE_CTS^MDC|||20261112120000+0000|20261112120000.006+0000",
            "OBX|1|NM|147842^MDC_ECG_HEART_RATE^MDC|1.1.1.2|072.00|264896^MDC_DIM_BEAT_PER_MIN^MDC|||||R",
            "OBX|2|NM|68320^MDC_ATTR_SAMPLE_RATE^MDC|1.1.1.0.1|500|/s^per second^UCUM|||||R",
            "OBX|3|NA|131329^MDC_ECG_ELEC_POTL_I^MDC|1.1.1.1|-2^0^17|10.mV/4096^Scaled millivolts^UCUM|||||R", "");
    }

    private static void expect(Terser terser, String field, String expected) throws Exception {
        if (!expected.equals(terser.get(field))) throw new IllegalStateException("Unexpected field " + field);
    }

    public static void main(String[] args) throws Exception {
        var parser = new PipeParser();
        var protocol = new MinLowerLayerProtocol();
        try (var socket = new Socket()) {
            socket.connect(new InetSocketAddress("127.0.0.1", Integer.parseInt(args[0])), 3000);
            socket.setSoTimeout(3000);
            var writer = protocol.getWriter(socket.getOutputStream());
            var reader = protocol.getReader(socket.getInputStream());
            for (String[] item : new String[][] {{"fixture-accepted", "FIXTURE", "AA"}, {"fixture-rejected", "UNEXPECTED", "AR"}}) {
                String source = report(item[0], item[1]);
                Message parsed = parser.parse(source);
                expect(new Terser(parsed), "/MSH-10", item[0]);
                writer.writeMessage(source);
                Message ack = parser.parse(reader.getMessage());
                Terser terser = new Terser(ack);
                expect(terser, "/MSH-9-1", "ACK");
                expect(terser, "/MSH-9-2", "R01");
                expect(terser, "/MSH-12-1", "2.6");
                expect(terser, "/MSH-3-1", "HEALTH-CODEC");
                expect(terser, "/MSH-5-1", item[1]);
                expect(terser, "/MSA-1", item[2]);
                expect(terser, "/MSA-2", item[0]);
            }
        }
        System.out.println("HAPI_PCD_ACKS AA AR");
    }
}

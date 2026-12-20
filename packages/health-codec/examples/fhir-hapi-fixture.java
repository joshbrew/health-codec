import ca.uhn.fhir.context.FhirContext;
import ca.uhn.fhir.rest.annotation.History;
import ca.uhn.fhir.rest.annotation.IdParam;
import ca.uhn.fhir.rest.annotation.Read;
import ca.uhn.fhir.rest.annotation.RequiredParam;
import ca.uhn.fhir.rest.annotation.Search;
import ca.uhn.fhir.rest.param.ReferenceParam;
import ca.uhn.fhir.rest.param.TokenParam;
import ca.uhn.fhir.rest.server.FifoMemoryPagingProvider;
import ca.uhn.fhir.rest.server.IResourceProvider;
import ca.uhn.fhir.rest.server.RestfulServer;
import ca.uhn.fhir.rest.server.exceptions.ResourceNotFoundException;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import org.eclipse.jetty.ee10.servlet.ServletContextHandler;
import org.eclipse.jetty.ee10.servlet.ServletHolder;
import org.eclipse.jetty.server.Server;
import org.eclipse.jetty.server.ServerConnector;
import org.hl7.fhir.r4.model.IdType;
import org.hl7.fhir.r4.model.Observation;
import org.hl7.fhir.r4.model.Patient;
import org.hl7.fhir.r4.model.Quantity;
import org.hl7.fhir.r4.model.Reference;

class FhirHapiFixture {
    private static final String PATIENT = "synthetic-patient";
    private static final String LOINC = "http://loinc.org";
    private static final String HEART_RATE = "8867-4";

    public static class Patients implements IResourceProvider {
        @Override public Class<Patient> getResourceType() { return Patient.class; }

        @Read
        public Patient read(@IdParam IdType id) {
            if (!PATIENT.equals(id.getIdPart())) throw new ResourceNotFoundException(id);
            Patient patient = new Patient();
            patient.setId("Patient/" + PATIENT);
            patient.addName().setFamily("Synthetic");
            return patient;
        }
    }

    public static class Observations implements IResourceProvider {
        @Override public Class<Observation> getResourceType() { return Observation.class; }

        private Observation observation(String id, String version, int value) {
            Observation reading = new Observation();
            reading.setId("Observation/" + id + "/_history/" + version);
            reading.getMeta().setLastUpdated(Date.from(Instant.parse("2026-01-0" + version + "T12:00:00Z")));
            reading.setStatus(Observation.ObservationStatus.FINAL);
            reading.getCode().addCoding().setSystem(LOINC).setCode(HEART_RATE);
            reading.setSubject(new Reference("Patient/" + PATIENT));
            reading.setValue(new Quantity().setValue(value).setSystem("http://unitsofmeasure.org").setCode("/min"));
            return reading;
        }

        @Read(version = true)
        public Observation read(@IdParam IdType id) {
            String version = id.getVersionIdPart();
            if ("reading-1".equals(id.getIdPart())) {
                if ("1".equals(version)) return observation("reading-1", "1", 70);
                if (version == null || "2".equals(version)) return observation("reading-1", "2", 72);
            }
            if ("reading-2".equals(id.getIdPart()) && (version == null || "1".equals(version))) {
                return observation("reading-2", "1", 75);
            }
            throw new ResourceNotFoundException(id);
        }

        @History
        public List<Observation> history(@IdParam IdType id) {
            if (!"reading-1".equals(id.getIdPart())) throw new ResourceNotFoundException(id);
            return List.of(observation("reading-1", "2", 72), observation("reading-1", "1", 70));
        }

        @Search
        public List<Observation> search(
            @RequiredParam(name = "patient") ReferenceParam patient,
            @RequiredParam(name = "code") TokenParam code
        ) {
            if (!PATIENT.equals(patient.getIdPart()) || !LOINC.equals(code.getSystem()) ||
                !HEART_RATE.equals(code.getValue())) return List.of();
            return List.of(observation("reading-1", "2", 72), observation("reading-2", "1", 75));
        }
    }

    public static void main(String[] args) throws Exception {
        RestfulServer fhir = new RestfulServer(FhirContext.forR4());
        fhir.setResourceProviders(new Patients(), new Observations());
        FifoMemoryPagingProvider paging = new FifoMemoryPagingProvider(10);
        paging.setDefaultPageSize(10);
        paging.setMaximumPageSize(10);
        fhir.setPagingProvider(paging);
        ServletContextHandler servlet = new ServletContextHandler();
        servlet.setContextPath("/");
        servlet.addServlet(new ServletHolder(fhir), "/fhir/*");
        Server server = new Server();
        ServerConnector connector = new ServerConnector(server);
        connector.setHost("127.0.0.1");
        connector.setPort(0);
        server.addConnector(connector);
        server.setHandler(servlet);
        server.start();
        System.out.println("FHIR_PREFLIGHT_PORT " + connector.getLocalPort());
        System.out.flush();
        try { System.in.read(); }
        finally { server.stop(); }
    }
}

import logging, json, sys, uuid
from pathlib import Path
from decimal import Decimal

logging.disable(logging.CRITICAL)
from sdc11073.mdib import ProviderMdib
from sdc11073.provider import SdcProvider
from sdc11073.wsdiscovery import WSDiscovery
from sdc11073.xml_types.dpws_types import ThisDeviceType, ThisModelType
from sdc11073.xml_types import pm_qnames as pm, pm_types
from lxml import etree as E

root = E.parse(str(Path(__file__).with_name("mdib.xml")))
ns = "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant"
channel = root.find(".//{" + ns + "}Channel")
metric = E.SubElement(
    channel,
    "{" + ns + "}Metric",
    Handle="wave.synthetic",
    MetricCategory="Msrmt",
    MetricAvailability="Cont",
    Resolution="0.1",
    SamplePeriod="PT0.005S",
)
metric.set(
    "{http://www.w3.org/2001/XMLSchema-instance}type",
    "pm:RealTimeSampleArrayMetricDescriptor",
)
E.SubElement(metric, "{" + ns + "}Unit", Code="mV")
mdib = ProviderMdib.from_string(E.tostring(root))
wsd = WSDiscovery("127.0.0.1")
from sdc11073.certloader import mk_ssl_contexts

tls = json.loads(sys.argv[1]) if len(sys.argv) > 1 else None
contexts = (
    mk_ssl_contexts(Path(tls["keyFile"]), Path(tls["certFile"]), Path(tls["caFile"]))
    if tls
    else None
)
provider = SdcProvider(
    wsd,
    ThisModelType(manufacturer="health-codec synthetic", model_name="Synthetic SDC"),
    ThisDeviceType(friendly_name="Synthetic SDC"),
    mdib,
    epr=uuid.UUID("f97a3b82-a43f-4dc2-9233-123456789abc"),
    ssl_context_container=contexts,
)
provider.start_all(start_rtsample_loop=False)
print(json.dumps({"url": provider.get_xaddrs()[0]}), flush=True)
try:
    for line in sys.stdin:
        cmd = json.loads(line)
        if cmd["operation"] == "close":
            break
        if cmd["operation"] == "metric":
            with mdib.metric_state_transaction() as t:
                for d in mdib.descriptions.NODETYPE.get(pm.NumericMetricDescriptor, []):
                    st = t.get_state(d.Handle)
                    if st.MetricValue is None:
                        st.mk_metric_value()
                    st.MetricValue.Value = Decimal(
                        cmd.get("value", "71.000000000000000000001")
                    )
                    st.MetricValue.MetricQuality.Mode = pm_types.GenerationMode.TEST
            print('{"written":true}', flush=True)
        elif cmd["operation"] == "wave":
            with mdib.rt_sample_state_transaction() as t:
                st = t.get_state("wave.synthetic")
                if st.MetricValue is None:
                    st.mk_metric_value()
                st.MetricValue.Samples = [
                    Decimal("-0"),
                    Decimal("0.1234567890123456789"),
                    Decimal("2.5"),
                ]
                st.MetricValue.MetricQuality.Mode = pm_types.GenerationMode.TEST
                st.MetricValue.DeterminationTime = Decimal("1700000000.123")
            print('{"written":true}', flush=True)
        elif cmd["operation"] == "context":
            with mdib.context_state_transaction() as t:
                st = t.mk_context_state("EN.mds0", set_associated=True)
                st.Identification = [
                    pm_types.InstanceIdentifier(
                        root="urn:synthetic", extension_string="synthetic-ensemble"
                    )
                ]
            print('{"written":true}', flush=True)
        elif cmd["operation"] == "clock":
            with mdib.component_state_transaction() as t:
                st = t.get_state("CL.mds0")
                st.LastSet = Decimal("1700000000.001")
                st.RemoteSync = False
            print('{"written":true}', flush=True)
finally:
    provider.stop_all()

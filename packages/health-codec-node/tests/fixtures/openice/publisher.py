"""Synthetic dev oracle: unmodified pinned upstream XML types,independent of our IDL generator/reader/decoder."""

import json
import math
import sys
from pathlib import Path
import xml.etree.ElementTree as ET
import rticonnextdds_connector as rti

root = ET.Element("dds")
types = ET.parse(Path(__file__).with_name("upstream-types.xml")).getroot()
types.attrib.clear()
if sys.argv[4] == "idl":
    # Documented single-attribute-family correction: the pinned IDL explicitly
    # says @final Time_t;the separately published XML says nested/default.
    timestamp = types.find("./module/struct[@name='Time_t']")
    timestamp.attrib.pop("nested", None)
    timestamp.set("extensibility", "final")
root.append(types)
topics = {
    "HeartBeat": "HeartBeat",
    "TimeSync": "TimeSync",
    "DeviceIdentity": "DeviceIdentity",
    "DeviceConnectivity": "DeviceConnectivity",
    "MDSConnectivity": "MDSConnectivity",
    "Numeric": "Numeric",
    "SampleArray": "SampleArray",
    "InfusionStatus": "InfusionStatus",
    "AlarmLimit": "AlarmLimit",
    "DeviceAlertCondition": "DeviceAlertCondition",
    "PatientAlert": "Alert",
    "TechnicalAlert": "Alert",
    "Patient": "Patient",
}
domain = ET.SubElement(
    ET.SubElement(root, "domain_library", name="OracleDomains"),
    "domain",
    name="Selected",
    domain_id=sys.argv[1],
)
for type_name in dict.fromkeys(topics.values()):
    ET.SubElement(
        domain, "register_type", name="ice::" + type_name, type_ref="ice::" + type_name
    )
for topic, type_name in topics.items():
    ET.SubElement(domain, "topic", name=topic, register_type_ref="ice::" + type_name)
participant = ET.SubElement(
    ET.SubElement(root, "domain_participant_library", name="Oracle"),
    "domain_participant",
    name="Writer",
    domain_ref="OracleDomains::Selected",
)
qos = ET.SubElement(participant, "participant_qos")
discovery = ET.SubElement(qos, "discovery")
ET.SubElement(ET.SubElement(discovery, "initial_peers"), "element").text = (
    "udpv4://127.0.0.1"
)
ET.SubElement(discovery, "multicast_receive_addresses")
ET.SubElement(discovery, "accept_unknown_peers").text = "false"
ET.SubElement(ET.SubElement(qos, "transport_builtin"), "mask").text = "UDPv4"
prop = ET.SubElement(ET.SubElement(ET.SubElement(qos, "property"), "value"), "element")
ET.SubElement(prop, "name").text = "dds.transport.UDPv4.builtin.parent.allow_interfaces"
ET.SubElement(prop, "value").text = "127.0.0.1"
pub = ET.SubElement(participant, "publisher", name="Synthetic")
ET.SubElement(
    ET.SubElement(
        ET.SubElement(ET.SubElement(pub, "publisher_qos"), "partition"), "name"
    ),
    "element",
).text = "codec-synthetic"
for topic in topics:
    writer = ET.SubElement(pub, "data_writer", name=topic, topic_ref=topic)
    wq = ET.SubElement(writer, "datawriter_qos")
    ET.SubElement(ET.SubElement(wq, "reliability"), "kind").text = (
        "RELIABLE_RELIABILITY_QOS"
    )
    ET.SubElement(ET.SubElement(wq, "durability"), "kind").text = (
        "TRANSIENT_LOCAL_DURABILITY_QOS"
    )
    ET.SubElement(ET.SubElement(wq, "history"), "kind").text = "KEEP_ALL_HISTORY_QOS"

path = Path(sys.argv[2])
path.write_text(ET.tostring(root, encoding="unicode"), encoding="utf8")
connector = rti.Connector("Oracle::Writer", str(path.resolve()))
udi = sys.argv[3]
time = {"sec": 1700000000, "nanosec": 123456789}
key = {
    "unique_device_identifier": udi,
    "metric_id": "MDC_ECG_HEART_RATE",
    "vendor_metric_id": "fixture-native",
    "instance_id": 7,
    "unit_id": "MDC_DIM_BEAT_PER_MIN",
}
values = {
    "HeartBeat": {"unique_device_identifier": udi, "type": "Device"},
    "TimeSync": {
        "heartbeat_source": udi,
        "heartbeat_recipient": "fixture-recipient",
        "source_source_timestamp": time,
        "recipient_receipt_timestamp": {"sec": 1700000001, "nanosec": 987654321},
    },
    "DeviceIdentity": {
        "unique_device_identifier": udi,
        "manufacturer": "Fixture µ",
        "model": "測定 fixture",
        "serial_number": "SYNTHETIC",
        "icon": {"content_type": "application/octet-stream", "image": [0, 1, 255, 4]},
        "build": "fixture",
        "operating_system": "synthetic",
    },
    "DeviceConnectivity": {
        "unique_device_identifier": udi,
        "state": 1,
        "type": 1,
        "info": "synthetic only",
        "valid_targets": ["fixture-port", "µ target"],
        "comPort": "fixture",
    },
    "MDSConnectivity": {
        "unique_device_identifier": udi,
        "partition": "codec-synthetic",
    },
    "Numeric": {**key, "value": 72.5, "device_time": time, "presentation_time": time},
    "SampleArray": {
        **key,
        "metric_id": "MDC_ECG_LEAD_II",
        "unit_id": "MDC_DIM_MILLI_VOLT",
        "frequency": 250,
        "values": [0, 1 / 3, 0, 0, 0, 1.401298464324817e-45],
        "device_time": time,
        "presentation_time": time,
    },
    "InfusionStatus": {
        "unique_device_identifier": udi,
        "infusionActive": False,
        "drug_name": "synthetic saline",
        "drug_mass_mcg": 0,
        "solution_volume_ml": 100,
        "volume_to_be_infused_ml": 10,
        "infusion_duration_seconds": 3600,
        "infusion_fraction_complete": 0.125,
    },
    "AlarmLimit": {
        "unique_device_identifier": udi,
        "metric_id": "MDC_ECG_HEART_RATE",
        "limit_type": 0,
        "unit_identifier": "MDC_DIM_BEAT_PER_MIN",
        "value": 40.5,
    },
    "DeviceAlertCondition": {
        "unique_device_identifier": udi,
        "alert_state": "fixture status",
    },
    "PatientAlert": {
        "unique_device_identifier": udi,
        "identifier": "fixture-patient-alert",
        "text": "Synthetic event",
    },
    "TechnicalAlert": {
        "unique_device_identifier": udi,
        "identifier": "fixture-technical-alert",
        "text": "Synthetic connection event",
    },
    "Patient": {
        "mrn": "synthetic-mrn",
        "given_name": "Synthetic µ",
        "family_name": "測定",
    },
}


def emit(topic, data, action="write"):
    output = connector.get_output("Synthetic::" + topic)
    output.clear_members()
    output.instance.set_dictionary(data)
    if topic == "SampleArray" and action == "write":
        for i, value in [(0, -0.0), (2, math.nan), (3, math.inf), (4, -math.inf)]:
            output.instance.set_number(f"values[{i}]", value)
    output.write(action=action, source_timestamp=1700000000123456789)


try:
    print(json.dumps({"ready": True}), flush=True)
    for line in sys.stdin:
        cmd = json.loads(line)
        if cmd["operation"] == "write":
            for topic in cmd.get("topics", topics):
                if topic == "Numeric":
                    emit(
                        topic,
                        {**values[topic], "unique_device_identifier": "wrong-udi"},
                    )
                    emit(topic, {**values[topic], "metric_id": "wrong-metric"})
                    emit(topic, {**values[topic], "instance_id": 99})
                emit(topic, values[topic])
            print(json.dumps({"written": True}), flush=True)
        elif cmd["operation"] == "dispose":
            emit("Numeric", values["Numeric"], "dispose")
            print(json.dumps({"disposed": True}), flush=True)
        elif cmd["operation"] == "matches":
            print(
                json.dumps(
                    {
                        "matches": {
                            topic: len(
                                connector.get_output(
                                    "Synthetic::" + topic
                                ).matched_subscriptions
                            )
                            for topic in cmd["topics"]
                        }
                    }
                ),
                flush=True,
            )
        elif cmd["operation"] == "close":
            break
finally:
    connector.close()

"""Explicit optional read-only SDC consumer. All SDK threads live in this owned process."""

import importlib.metadata
import json
import logging
import os
import struct
import sys
import threading
import time
from collections import deque
from pathlib import Path

WIRE = os.fdopen(os.dup(sys.stdout.fileno()), "wb", buffering=0)
NULL = open(os.devnull, "w")
os.dup2(NULL.fileno(), sys.stdout.fileno())
sys.stdout = NULL
logging.disable(logging.CRITICAL)


class Failure(Exception):
    def __init__(self, code):
        self.code = code


def command():
    raw = sys.stdin.buffer.readline(65537)
    if not raw:
        return None
    if len(raw) > 65536 or not raw.endswith(b"\n"):
        raise Failure("bounds")
    return json.loads(raw)


def send(meta, body=b""):
    raw = json.dumps(meta, separators=(",", ":"), allow_nan=False).encode("ascii")
    if len(raw) > 65536 or len(body) > 67108864:
        raise Failure("bounds")
    WIRE.write(struct.pack("<II", len(raw), len(body)))
    WIRE.write(raw)
    WIRE.write(body)


def main():
    cfg = command()
    try:
        version = importlib.metadata.version("sdc11073")
    except importlib.metadata.PackageNotFoundError:
        raise Failure("backend-missing")
    if version != "3.0.0":
        raise Failure("backend-version")
    from sdc11073.consumer.consumerimpl import SdcConsumer, default_components_factory
    from sdc11073.definitions_sdc import SdcV1Definitions
    from sdc11073.pysoap.msgreader import MessageReader
    from sdc11073 import observableproperties
    from sdc11073.xml_types.actions import Actions
    from sdc11073.dispatch import RequestDispatcher
    from sdc11073.certloader import mk_ssl_contexts

    maximum = cfg["maxMessageBytes"]
    limit = cfg["maxQueueBytes"]
    count = cfg["maxQueueReports"]
    queue = deque()
    queued = 0
    failure = None
    cv = threading.Condition()
    started = False

    class BoundedReader(MessageReader):
        def read_received_message(self, xml_text, validate=True):
            if (
                len(xml_text) > maximum
                or b"<!DOCTYPE" in xml_text
                or b"<!ENTITY" in xml_text
            ):
                raise Failure("bounds")
            return super().read_received_message(xml_text, validate)

    def on_report(message):
        nonlocal queued, failure
        if message.q_name.localname not in cfg["reports"]:
            return
        raw = message.p_msg.raw_data
        with cv:
            if failure:
                return
            if len(raw) > maximum or len(queue) >= count or queued + len(raw) > limit:
                failure = "overflow"
            else:
                queue.append(raw)
                queued += len(raw)
            cv.notify_all()

    def on_connection(connected):
        nonlocal failure
        if started and not connected:
            with cv:
                failure = "disconnected"
                cv.notify_all()

    components = default_components_factory()
    components.msg_reader_class = BoundedReader
    components.action_dispatcher_class = RequestDispatcher
    tls = cfg["tls"]
    contexts = None
    if tls:
        contexts = mk_ssl_contexts(
            Path(tls["keyFile"]), Path(tls["certFile"]), Path(tls["caFile"])
        )
        # Upstream helper disables hostname checks. Restore verified TLS,including metadata/service endpoints.
        contexts.client_context.check_hostname = True
    consumer = SdcConsumer(
        cfg["providerUrl"],
        SdcV1Definitions,
        contexts,
        validate=True,
        components=components,
        socket_timeout=cfg["socketTimeout"],
        force_ssl_connect=bool(tls),
    )
    consumer.set_used_compression()  # no compressed payload negotiation/decompression overhead
    observableproperties.strongbind(
        consumer, state_event_report=on_report, is_connected=on_connection
    )
    try:
        # Only read/report subscriptions. No remote Set,Activate,context mutation or alarm acknowledgement.
        available = {a.value for a in Actions}
        selected = set()
        for name in cfg["reports"]:
            action_name = (
                "Waveform"
                if name == "WaveformStream"
                else "ObservedValueStream" if name == "ObservedValueStream" else name
            )
            action = getattr(Actions, action_name, None)
            if action is not None:
                selected.add(action.value)
        consumer.start_all(
            not_subscribed_actions=available - selected, http_server_start_timeout=10
        )
        if not consumer.is_connected:
            raise Failure("disconnected")
        started = True
        initial = consumer.get_service_client.get_mdib().p_msg.raw_data
        with cv:
            if failure:
                raise Failure(failure)
        send(
            {
                "type": "ready",
                "backend": {"kind": "sdc11073-python", "version": version},
            },
            initial,
        )
        while True:
            cmd = command()
            if cmd is None or cmd.get("operation") == "close":
                break
            operation = cmd.get("operation")
            with cv:
                if failure:
                    raise Failure(failure)
            if operation == "take":
                deadline = time.monotonic() + cmd["waitMs"] / 1000
                with cv:
                    while not queue and not failure and time.monotonic() < deadline:
                        cv.wait(deadline - time.monotonic())
                    if failure:
                        raise Failure(failure)
                    rows = []
                    size = 0
                    while queue and len(rows) < cmd["maxReports"]:
                        r = queue.popleft()
                        queued -= len(r)
                        rows.append(r)
                        size += len(r)
                send(
                    {
                        "type": "reply",
                        "id": cmd["id"],
                        "lengths": [len(r) for r in rows],
                    },
                    b"".join(rows),
                )
                continue
            handles = cmd.get("handles")
            if operation == "snapshot":
                result = consumer.get_service_client.get_mdib()
            elif operation == "states":
                result = consumer.get_service_client.get_md_state(handles)
            elif operation == "descriptions":
                result = consumer.get_service_client.get_md_description(handles)
            elif operation == "contexts":
                if consumer.context_service_client is None:
                    raise Failure("unsupported")
                result = consumer.context_service_client.get_context_states(handles)
            else:
                raise Failure("input")
            raw = result.p_msg.raw_data
            if len(raw) > maximum:
                raise Failure("bounds")
            with cv:
                if failure:
                    raise Failure(failure)
            send({"type": "reply", "id": cmd["id"]}, raw)
    finally:
        consumer.stop_all()


try:
    main()
except Failure as e:
    try:
        send({"type": "failed", "code": e.code})
    except Exception:
        pass
except Exception:
    try:
        send({"type": "failed", "code": "backend"})
    except Exception:
        pass

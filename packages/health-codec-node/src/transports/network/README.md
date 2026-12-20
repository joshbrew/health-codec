# Node network transports

| Source | Use it for |
| --- | --- |
| [tcp-port.mjs](tcp-port.mjs) | Open a TCP connection to a configured IP and port, adopt a connected socket, or accept one matching peer on an application-owned listener. Use `health-codec-node/ports` for these byte streams. |
| [tcp-listener.mjs](tcp-listener.mjs) | Own a listener on a configured local address, admit a selected peer, and close the listener with the device session. Used by the [Moticon endpoint](../../integrations/moticon/). |
| [udp.mjs](udp.mjs) | Receive or send whole datagrams using a selected peer or multicast group. Used by routes such as [Vicon](../../integrations/vicon/) and [Xsens](../../integrations/xsens/). |

TCP delivers bounded byte chunks, so the device integration handles framing across reads. UDP retains packet boundaries and surfaces queue overflow. Both transports use Node built-ins. Device folders own connection policy, protocol framing, clocks, and device commands.

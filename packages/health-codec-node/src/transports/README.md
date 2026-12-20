# Shared Node transports

| Folder | Contents | Runtime requirements |
| --- | --- | --- |
| [files](files/) | Positioned reads, owned file workers and recording publication | Node filesystem and worker APIs |
| [network](network/) | Outbound and adopted TCP streams, selected TCP listeners, and UDP receive or duplex ports | Node network APIs |
| [process](process/) | Bounded child-process messaging, request coordination, native input validation and the [Python side of the bridge](process/python/) | Node process APIs, plus the executable selected by the integration |

Integration folders own device configuration, frame interpretation and setup. For example, [Kistler](../integrations/kistler/) uses the file transport, [Vicon](../integrations/vicon/) uses UDP, and [Force Dimension](../integrations/force-dimension/) uses an isolated process. Host-supplied Python, SDK and driver requirements are listed with the individual routes. [Backend setup](../../../health-codec/docs/start/BACKENDS.md)

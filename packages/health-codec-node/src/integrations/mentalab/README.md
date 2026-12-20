# Mentalab Explore

[device.mjs](device.mjs) owns the checked explorepy LSL common factory,public `health-codec-node/mentalab`. It pins one UID/full XML and uses the existing explicitly installed isolated liblsl backend. [Core profile and full guide](../../../../health-codec/docs/eeg/MENTALAB.md).

[brainflow.mjs](brainflow.mjs) owns separate BrainFlow profiles `mentalab-explore-4` and `mentalab-explore-8`;the shared descriptor coordinator is [profiles.mjs](../brainflow/profiles.mjs). Public `health-codec-node/profiles`;[profile setup](../../../../health-codec/docs/eeg/BRAINFLOW-PROFILES.md).

Native tools use `.api`;no runtime imports/downloads before explicit setup. Physical,current publisher/firmware,configuration and direct-wire acceptance remain unverified.

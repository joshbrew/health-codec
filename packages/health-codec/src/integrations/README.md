# Driver directory

Search for a device or a measurement with Ctrl+F or Cmd+F. Check **What you need** before you install anything. Open a name to see the code, including how to stop reading. Each implemented driver ends with an API reference and TypeScript examples.

A **live** connection follows a device as it sends data. A **synced** record appears after another app uploads it. A **file** can replay recorded samples and stops at the end. A **decoder** needs your app or firmware to send it bytes.

[Application examples](../../examples/README.md) · [Shared API and driver settings](../../examples/README.md#what-changes-when-you-switch-devices) · [All guides](../../docs/README.md)

Choose a family below or use the [support table](../../docs/reference/SUPPORT.md) to compare validation and access limits. [Recipes](../../docs/start/RECIPES.md) · [Installation](../../docs/start/BACKENDS.md) · [Typed methods](../../docs/reference/DEVICE-ACCESS-COVERAGE.md)

[Watches and rings](#watches-and-rings) · [Health records and fitness services](#health-records-and-fitness-services) · [Bluetooth and sensor boards](#bluetooth-and-sensor-boards) · [EEG and brain interfaces](#eeg-and-brain-interfaces) · [Biosignals and biofeedback](#biosignals-and-biofeedback) · [Optical sensors and NIRS](#optical-sensors-and-nirs) · [Gaze and motion](#gaze-and-motion) · [Home health and sleep](#home-health-and-sleep) · [Clinical and laboratory](#clinical-and-laboratory) · [Imaging and ultrasound](#imaging-and-ultrasound) · [Streams and recordings](#streams-and-recordings) · [Environment and home automation](#environment-and-home-automation) · [Haptics and input devices](#haptics-and-input-devices)

## Watches and rings

| Device or service | What you can do | What you need | Packages |
| --- | --- | --- | --- |
| [Bangle.js](banglejs/README.md) | Plot a live pulse signal and compare it with wrist motion | Open the companion app on the watch and connect over Bluetooth. | Core |
| [Biostrap](biostrap/README.md) | Review sleep, activity and heart rate from synced sessions | Use a permitted Biostrap account or a supported export. Access to raw signals depends on your plan. | Core |
| [Circular selected phone-store history](circular/README.md) | See the sleep and oxygen readings the ring app copied to the phone | Sync the ring first. Select the source app in Health Connect or Apple Health. | Core |
| [COROS](coros/README.md) | Compare a workout with sleep and recovery records | Connect an authorized COROS account through its MCP service. | Core |
| [Movano Evie / separate EvieMED access audit](evie/README.md) | Check what access is missing for Evie or EvieMED | A verified data format and access agreement are still needed. No direct reader is available. | Access only |
| [Fitbit](fitbit/README.md) | Read sleep, steps and heart rate after Fitbit syncs | Connect the wearer’s Google Health account and request permission for each record type. | Core |
| [Garmin](garmin/README.md) | Review personal health logs or import a recorded activity | Use an authorized Garmin Personal account or a FIT file. Business sensor feeds require separate approval. | Core |
| [Amazfit Helio Strap](helio-strap/README.md) | Show current heart rate as the strap broadcasts it | Enable heart-rate sharing and pair over Bluetooth. This only covers the live heart-rate broadcast. | Core |
| [HONOR Health Kit](honor/README.md) | Look up heart rate, steps or blood pressure in Health Kit | Use an approved HONOR app and a signed request for the wearer’s region and account. | Core |
| [Huawei Health Service Kit](huawei/README.md) | Review synced sleep, steps and other Health Kit records | Authorize your app for the wearer’s region and the data types you want to read. | Core |
| [OnePlus / OHealth](oneplus/README.md) | Read the sleep and activity records OHealth shared with the phone | Sync OHealth and select its records in Health Connect. Check the exact watch model for Wear OS support. | Core |
| [OPPO / OHealth / HeyTap Health](oppo/README.md) | Read sleep and activity that the watch app saved on the phone | Use the phone store and source app IDs for your OHealth installation. Available records vary by region. | Core |
| [Oura](oura/README.md) | Review last night’s sleep or a day of heart-rate readings | Use an authorized Oura account on your server, or run the sample below without a ring. | Core |
| [Polar](polar/README.md) | Read saved workouts or stream live signals such as ECG | Choose AccessLink for synced history. For live readings, pair a compatible sensor and enable its signals. | Core |
| [RingConn selected phone-store history](ringconn/README.md) | Read the sleep, heart rate and oxygen records shared by RingConn | Sync to the phone and select the RingConn source in Health Connect or Apple Health. | Core |
| [Samsung Health](samsung/README.md) | Read synced Samsung Health records or collect a watch exercise result | Use Health Connect for phone history. The separate watch example needs a paired app and Samsung sensor access. | Core |
| [Suunto](suunto/README.md) | Read completed activities and their recorded samples | Connect an authorized Suunto account. The cloud supplies uploaded workouts and files. | Core |
| [Ultrahuman](ultrahuman/README.md) | Compare sleep, activity and ring readings for a day | Use the authorized cloud connector. Check which measurements the account can return. | Core |
| [Wear OS](wear-os/README.md) | Collect movement samples from a paired watch | Run the companion on the watch and use the Android phone bridge to choose an available sensor. | Core |
| [Whoop](whoop/README.md) | Review sleep, workouts and heart-rate variability | Authorize the wearer’s WHOOP account. Partner data needs a separate contract. | Core |
| [Xiaomi / Redmi](xiaomi/README.md) | Read synced phone records or listen for live heart rate | Choose a phone health store for history. Live heart rate requires a model with Bluetooth broadcast enabled. | Core |
| [Zepp / Amazfit](zepp/README.md) | Show the latest watch update, including heart rate, steps and sleep | Use a snapshot from the watch receiver or saved archive. The example also works with the sample below. | Core, Zepp |

[Back to categories](#driver-directory)

## Health records and fitness services

| Device or service | What you can do | What you need | Packages |
| --- | --- | --- | --- |
| [Apple Health / HealthKit](apple-health/README.md) | Read sleep or other health records stored on an iPhone | Ask for HealthKit access in an iOS app. For offline use, open an Apple Health XML export. | Core |
| [Concept2](concept2/README.md) | List recorded rowing workouts and inspect a result | Use a connected Logbook account or the supported workout exports. | Core |
| [Cronometer](cronometer/README.md) | Import food servings, nutrients and saved recipes | Start with an exported CSV or recipe JSON file. Direct partner access requires approval. | Core |
| [Google Health / Fitbit](google-health/README.md) | Look up health records that connected apps and devices have uploaded | Authorize your Google Health project and the person whose records you want to read. | Core |
| [Android Health Connect](health-connect/README.md) | Read a day of Android health data and pick up later changes | Ask for the specific records on the phone and choose which source apps to include. | Core |
| [Intervals](intervals/README.md) | Compare training sessions with daily wellness records | Authorize an athlete’s Intervals.icu account or use a supported export. | Core |
| [Myfitnesspal](myfitnesspal/README.md) | Read a food diary, water intake or recorded weight | Use a CSV or JSON export. The cloud reader requires an existing partner account. | Core |
| [Ridewithgps](ridewithgps/README.md) | Inspect a ride and its saved sensor readings | Use a permitted Ride with GPS account or a supported activity export. | Core |
| [Strava](strava/README.md) | Inspect your own activity and its recorded samples | Use a signed-in athlete’s account for the requested activity. The reader handles requests on demand. | Core |
| [Trainingpeaks](trainingpeaks/README.md) | Review workouts and nutrition for an authorized athlete | Use an approved partner app and identify the athlete the account may access. | Core |
| [Wahoo](wahoo/README.md) | List finished workouts and retrieve their recorded files | Connect the user’s Wahoo account and check that the app can access the requested files. | Core |
| [Withings](withings/README.md) | Sync scale, blood pressure and other account records | Register the server app, connect a Withings account and choose where to save sync progress. | Core |

[Back to categories](#driver-directory)

## Bluetooth and sensor boards

| Device or service | What you can do | What you need | Packages |
| --- | --- | --- | --- |
| [TI ADS1299 raw conversion frames](ads1299/README.md) | Turn board measurements into signed EEG channel values | Your hardware must collect complete ADS1299 transactions and pass the bytes to the decoder. | Core |
| [Ads131m08](ads131m08/README.md) | Unpack eight channels of voltage measurements | Supply complete frames from your board. Your firmware controls the sensor and timing. | Core |
| [Arduino-ads](arduino-ads/README.md) | Read eight channels from a board connected by serial cable | Use firmware that sends the expected lines and select the matching serial port and speed. | Core |
| [Standard Bluetooth health / fitness sensors](bluetooth-standard/README.md) | Read a heart-rate strap or another standard Bluetooth health sensor | Turn on the sensor and choose it in the browser or phone app. It must expose a supported Bluetooth service. | Core |
| [Bme280](bme280/README.md) | Decode temperature, pressure and humidity readings | Pass packets from your firmware. The board reads the sensor over I²C or SPI. | Core |
| [Espruino](espruino/README.md) | Receive messages from an Espruino program and send text commands | Run your program on the board and connect to its Bluetooth serial service. | Core |
| [Max 3010x](max3010x/README.md) | Separate red and infrared optical samples | Read the sensor buffer in firmware first. Supply the packed bytes and the matching bit depth. | Core |
| [MbientLab MetaWear / MetaMotion](metawear/README.md) | Read movement or orientation from a configured sensor | Pair the board and choose the modules and measurements your model supports. | Core |
| [Movesense](movesense/README.md) | Collect live measurements or open a saved sensor recording | Use a compatible Bluetooth sensor for live data or provide a supported recording for replay. | Core |
| [Mpu6050](mpu6050/README.md) | Split motion packets into acceleration, rotation and temperature | Supply the firmware packets and the ranges used by the sensor. | Core |
| [Nrf5x](nrf5x/README.md) | Read brain, pulse or motion samples from a custom board | Choose Bluetooth or serial and check that the firmware sends the expected packet format. | Core |
| [Nrf5x-singleended](nrf5x-singleended/README.md) | Read samples from a board that uses offset-binary values | Choose this only when the firmware uses the single-ended packet layout. The wrong layout changes the numbers. | Core |
| [Phidgets load-cell/analog/motion SDK channels](phidgets/README.md) | Collect measurements from selected USB or network sensor channels | Install the Phidgets SDK, select the channels and supply the calibration your sensors need. | Core |
| [Vernier Go Direct](vernier/README.md) | Read numeric measurements from a Go Direct sensor | Choose a supported Bluetooth or USB HID connection and select the channels for the experiment. | Core |

[Back to categories](#driver-directory)

## EEG and brain interfaces

| Device or service | What you can do | What you need | Packages |
| --- | --- | --- | --- |
| [AAVAA V3 raw notifications](aavaa/README.md) | Decode AAVAA electrical signals and event messages | Your app connects to the hardware and forwards V3 notification bytes. | Core |
| [ANT Neuro EE-series](ant-neuro/README.md) | Record EEG from a supported EE-series amplifier | Select the exact amplifier in BrainFlow and install its driver on the computer. | Core, Node |
| [BrainAccess SDK callback data and Mobile / Kotlin LSL profile](brainaccess/README.md) | Read EEG and movement from a BrainAccess session | Use a running LSL publisher or supply the compatible BrainAccess SDK on the host. | Core, Node |
| [BrainAlive BA_FLEX raw notifications](brainalive/README.md) | Decode brain and movement data from BA_FLEX packets | Your app starts the headset and supplies the incoming notifications. | Core |
| [BrainBit](brainbit/README.md) | Collect EEG from a BrainBit board | Select the BrainFlow profile and connect through the computer that runs BoardController. | Core, Node |
| [Brain Products / BrainVision RDA](brainproducts/README.md) | Read brain signals and event markers from BrainVision Recorder | Enable the Recorder data feed and pass the incoming RDA messages to the reader. | Core, Node |
| [Callibri EEG / EMG / ECG](callibri/README.md) | Choose brain, muscle or heart electrical activity | Select the matching EEG, EMG or ECG profile for the connected Callibri device. | Core, Node |
| [Cognixion-one](cognixion-one/README.md) | Read EEG from a supported Cognixion One connection | Select Bluetooth or the serial format that matches the headset firmware. | Core |
| [Cyton](cyton/README.md) | Read EEG packets from an OpenBCI Cyton | Use the board’s serial port and start streaming if the board is idle. | Core |
| [Cyton-daisy](cyton-daisy/README.md) | Read both sets of Cyton and Daisy channels | Choose the combined board’s serial port. Check the order of the alternating packets before pairing them. | Core |
| [Wearable Sensing DSI / LSL and optional direct C SDK](dsi/README.md) | Read electrical signals from a DSI system | Use an LSL publisher or a compatible DSI SDK on the host. Select the channels for this session. | Core, Node |
| [EMOTIV Cortex](emotiv/README.md) | Subscribe to headset readings and status events | Sign in through EMOTIV Launcher, approve the app and select a headset and licensed streams. | Core, Node |
| [Enophone EEG headphones](enophone/README.md) | Read EEG from paired Enophone headphones | Use BrainFlow on the computer that knows the headphones’ Bluetooth address. | Core, Node |
| [Freeeeg](freeeeg/README.md) | Decode one FreeEEG packet from an existing capture | Pick the channel count first. For a live connection, use the separate 16, 32 or 128 channel driver. | Core |
| [Freeeeg128](freeeeg128/README.md) | Capture 128 EEG channels over serial | Select the board’s serial port and confirm the firmware sends 128 channels per frame. | Core |
| [Freeeeg16](freeeeg16/README.md) | Collect 16 EEG channels over Bluetooth or serial | Choose the connection the board is using and match the 16-channel packet layout. | Core |
| [Freeeeg32](freeeeg32/README.md) | Read 32 EEG channels from the serial port | Use the 32-channel firmware and the matching port speed. The optical version has a separate driver. | Core |
| [Freeeeg32-optical](freeeeg32-optical/README.md) | Read 32 EEG channels through an optical link | Select the receiver’s serial port and check that the board uses the optical packet format. | Core |
| [OpenBCI Galea](galea/README.md) | Compare brain, muscle, eye and motion signals | Choose the Galea profile in BrainFlow. Use samples from the same packet when comparing channels. | Core, Node |
| [Ganglion](ganglion/README.md) | Stream EEG from an OpenBCI Ganglion | Pair over Bluetooth and check the packet compression used by the firmware. | Core |
| [IronBCI32](ironbci/README.md) | Read brain, heart or muscle signals from IronBCI32 | Provide the board’s serial port and a BrainFlow version that supports the model. | Core, Node |
| [Mentalab Explore](mentalab/README.md) | Stream Explore signals or replay a saved recording | Choose the direct Bluetooth or USB connection, a recording, an LSL feed or a BrainFlow profile. | Node, Core |
| [Muse Bluetooth and Athena native](muse/README.md) | Read a headset electrode and collect EEG in batches | Use the direct Bluetooth example for classic Muse models. Muse S Athena uses the BrainFlow option. | Core, Node |
| [Neuroelectrics Enobio / Starstim EASY, NEDF, NIC TCP and LSL](neuroelectrics/README.md) | Inspect EEG and markers from Enobio or Starstim | Open an EASY or NEDF recording, or enable a supported network or LSL feed in the recording software. | Core, Node |
| [NeuroPawn Knight / Knight IMU](neuropawn/README.md) | Record EEG from a Knight board | Choose the Knight or Knight IMU profile and the serial port BrainFlow should open. | Core, Node |
| [Neurosity Crown / Notion](neurosity/README.md) | Collect EEG and headset events from a Crown or Notion | Sign in through the Neurosity SDK and select a headset. A separate BrainFlow example covers the Crown. | Core, Node |
| [NeuroSky / ThinkGear](neurosky/README.md) | Read raw EEG and headset status messages | Use a ThinkGear serial connection or a running ThinkGear Connector service. | Core, Node |
| [PiEEG](pieeg/README.md) | Read EEG from a PiEEG board | Use the matching BrainFlow library on the Pi and select the board interface. | Core, Node |
| [MBrainTrain SMARTING host-pinned numeric/marker LSL and canonical recordings](smarting/README.md) | Collect numeric samples and experiment markers | Use the LSL streams published by the recording software. Select sample and marker streams separately. | Core, Node |
| [Synchroni EEG / ECG models](synchroni/README.md) | Read electrical signals from a supported Synchroni board | Match the BrainFlow profile and Bluetooth identifier to your exact board. | Core, Node |
| [TMSi SAGA / APEX](tmsi/README.md) | Read selected SAGA or APEX signal channels | Choose a published LSL stream, samples from your app or a host with the TMSi SDK. | Core, Node |
| [G.tec Unicorn](unicorn/README.md) | Read EEG and headset movement | Use the Unicorn BrainFlow profile and install the required device driver on the host. | Core, Node |

[Back to categories](#driver-directory)

## Biosignals and biofeedback

| Device or service | What you can do | What you need | Packages |
| --- | --- | --- | --- |
| [BioListener8](biolistener/README.md) | Collect electrical signals and movement on a local network | Choose the local address and starting port in BrainFlow. This connection accepts the first incoming device. | Core, Node |
| [BIOPAC AcqKnowledge NDT](biopac/README.md) | Inspect an AcqKnowledge session or follow its live channels | Enable network access in AcqKnowledge. Choose a snapshot for one check or a data feed for ongoing samples. | Core, Node |
| [BITalino](bitalino/README.md) | Compare heart and muscle signals from two inputs | Open the serial connection and match the sensor sockets to the channels in the example. | Core, Node |
| [Delsys Trigno](delsys/README.md) | Read muscle activity alongside movement | Start the Trigno service. Connect to its main and auxiliary data ports for the two signal types. | Core, Node |
| [EmotiBit](emotibit/README.md) | Compare pulse, movement, skin conductance and temperature | Choose BrainFlow or the supported Wi-Fi data feed. You can also work from recorded packets. | Node, Core |
| [Empatica E4 / EmbracePlus](empatica/README.md) | Replay E4 heart rate, motion and beat intervals | Unzip an E4 export or supply authorized EmbracePlus study files. The examples read saved data. | Core |
| [HeartMath emWave selected DB9 native session records](heartmath/README.md) | Inspect beat intervals from a saved emWave session | Open a supported emWave session database in read-only mode and select a session. | Core, Node |
| [Movisens selected BLE attributes](movisens/README.md) | Read selected sensor attributes or replay exported measurements | Have your app supply the Bluetooth data or open the corresponding Unisens files. | Core, Node |
| [Mind Media NeXus / BioTrace+ EDF exports](nexus/README.md) | Replay channels exported by BioTrace+ | Export EDF or EDF+ and map the channel labels to the measurements you want. | Core, Node |
| [Peanut](peanut/README.md) | Read the optical signal from a Peanut HEG sensor | Choose the serial port and verify that the device uses protocol 3. | Core |
| [PLUX / biosignalsplux / OpenSignals](plux/README.md) | Read a live PLUX session or replay a recording | Set up the supported PLUX SDK on the host and choose the sensors attached to each channel. | Core, Node |
| [ADInstruments PowerLab / LabChart 8 COM](powerlab/README.md) | Read a range of samples from a LabChart document | Select the document, channels and range. The Windows option needs a licensed LabChart installation. | Core, Node |
| [Thought Technology ProComp / BioGraph selected text exports](procomp/README.md) | Review channels exported from BioGraph | Supply a supported text export and tell the reader which columns contain your signals. | Core, Node |
| [Shimmer3/3R SDK interoperability and native Shimmer3](shimmer/README.md) | Collect heart, motion or skin conductance samples | Use BrainFlow for Shimmer3 or supply a compatible SDK connection for your model. | Node, Core |

[Back to categories](#driver-directory)

## Optical sensors and NIRS

| Device or service | What you can do | What you need | Packages |
| --- | --- | --- | --- |
| [Artinis OxySoft / Brite Connect LSL](artinis/README.md) | Compare optical channels from an Artinis session | Use an OxySoft or Brite LSL stream or open a compatible SNIRF recording. | Core, Node |
| [Blueberry](blueberry/README.md) | Read optical samples from a Blueberry sensor | Pair over Bluetooth and choose the original Blueberry packet layout. | Core |
| [Blueberry2](blueberry2/README.md) | Read the long and short optical channels | Pair the second-generation sensor and choose its long or short Bluetooth stream. | Core |
| [Hegduino](hegduino/README.md) | Collect optical readings over Bluetooth or serial | Choose the current firmware profile and the connection the board uses. | Core |
| [Hegduino-v1](hegduino-v1/README.md) | Read an HEGduino running the first firmware format | Choose this profile for version 1 packets and select Bluetooth or serial. | Core |
| [Mendi V4 selected BLE optical, IMU and status access](mendi/README.md) | Decode optical readings, movement and device status | Provide captured Mendi V4 notifications or use the supported phone connection. | Core |
| [Moxy Rev A converter codec and owned serial/common route](moxy/README.md) | Collect muscle oxygen readings from a Moxy feed | Use the supported Rev A converter and choose the sensor’s channel number and serial port. | Core |
| [Near-infrared / fNIRS LSL](nirs/README.md) | Read near-infrared measurements from a running experiment | Select the optical LSL stream. Match the channels, wavelengths and sensor positions to the experiment. | Core, Node |
| [NIRx NIRStar / Aurora LSL](nirx/README.md) | Read near-infrared samples from NIRStar or Aurora | Choose the published LSL stream or a compatible SNIRF file. | Core, Node |
| [OBELAB NIRSIT optical sources, recordings and numeric task markers](obelab/README.md) | Read NIRSIT optical channels | Select the matching NIRSIT model and LSL stream or supply a compatible SNIRF recording. | Core, Node |
| [Statechanger](statechanger/README.md) | Read red and infrared signals together | Choose Bluetooth or serial and match the packet format sent by your device. | Core |

[Back to categories](#driver-directory)

## Gaze and motion

| Device or service | What you can do | What you need | Packages |
| --- | --- | --- | --- |
| [AMTI observed NetForce BSF105 recordings](amti/README.md) | Review force plate measurements from a saved trial | Export a supported NetForce BSF105 file and choose the measurement channels. | Core, Node |
| [Bertec force plates SDK2.57](bertec/README.md) | Read force and torque from a platform | Use the supported Bertec SDK on the host or provide its samples through your app. | Core, Node |
| [SR Research EyeLink snapshots and optional owned link](eyelink/README.md) | Read gaze, pupil size and eye movement events | Use the EyeLink host with PyLink or supply sample objects from an existing session. | Core, Node |
| [Gazepoint Open Gaze API](gazepoint/README.md) | Receive gaze points and selected biometric measurements | Enable the Open Gaze service and select the fields it should send over the network. | Core, Node |
| [Kistler observed single-device BioWare DAT](kistler/README.md) | Review force measurements from one recorded device | Provide a supported single-device BioWare DAT file and choose the columns to read. | Core, Node |
| [MediaPipe browser landmark and gesture inference](mediapipe/README.md) | Find pose, face or hand landmarks in camera frames | Supply the camera frames, the MediaPipe runtime and the matching model for your task. | Core |
| [Moticon OpenGo exports, desktop UDP and opaque Endpoint framing](moticon/README.md) | Read pressure and movement from OpenGo insoles | Start with a supported export or enable the desktop data feed. The endpoint reader can also retain raw messages. | Core, Node |
| [Pupil Labs Neon](neon/README.md) | Collect gaze, head movement and camera data | Connect to the Neon companion on the network and choose the streams you need. | Core, Node |
| [Noraxon MR HTTP v1](noraxon/README.md) | Collect selected measurements from Noraxon MR | Enable the MR web interface and map its named channels to the readings you want. | Core |
| [Novel recorded exports and embd analog application composition](novel/README.md) | Inspect insole load or pressure data | Open a supported pedar or loadsol export. For a hardware feed, supply the documented adapter. | Core |
| [OptiTrack NatNet4.2](optitrack/README.md) | Read tracked objects and motion frames | Enable the compatible NatNet output and choose the receiving network interface. | Core, Node |
| [Orbbec SDK depth and IMU sensors](orbbec/README.md) | Capture depth, video and available motion readings | Choose a supported Orbbec SDK and camera, or open a recording for playback. | Core, Node |
| [OYMotion gForce armbands](oymotion/README.md) | Collect muscle signals from a gForce armband | Use the matching BrainFlow profile. Its discovery mode chooses the first available device. | Core, Node |
| [Pupil Labs Core](pupil-core/README.md) | Receive gaze, pupil or camera messages by topic | Start Pupil Capture and enable its remote interface. Select just the topics you need. | Core, Node |
| [RealSense direct SDK sensor callbacks](realsense/README.md) | Record depth, video and movement or replay a session | Run the supported RealSense SDK on the camera host and choose a camera or file. | Core, Node |
| [Sensel Morph independent USB CDC](sensel/README.md) | Read touch positions and pressure across a Morph surface | Select its serial port and choose contact data or complete force frames. | Core |
| [Tekscan observed MOVIE ASCII exports](tekscan/README.md) | Replay a sequence of pressure maps | Supply a supported movie file and check the sensor grid dimensions and units. | Core, Node |
| [Tobii Pro Glasses 3 network API](tobii-glasses3/README.md) | Follow gaze, pupil and motion data from the glasses | Connect to the glasses over the network and choose the measurements you want to receive. | Core |
| [Tobii Pro screen tracker SDK dictionaries](tobii-pro/README.md) | Read gaze and pupil measurements from a screen tracker | Choose the tracker in the Tobii Pro SDK or use the Python host with the matching SDK. | Core, Node |
| [Vicon Tracker OSC](vicon/README.md) | Read tracked movement and event messages | Enable the supported OSC output in Tracker and set the receiving UDP port. | Core, Node |
| [WebGazer browser webcam gaze estimation](webgazer/README.md) | Estimate where someone is looking on a screen | Use a browser camera, load WebGazer and calibrate the gaze estimate for the user. | Core |
| [Xsens MVN network stream](xsens/README.md) | Read motion frames from an MVN session | Enable the supported MXTP12 output and choose the receiving network port. | Core, Node |

[Back to categories](#driver-directory)

## Home health and sleep

| Device or service | What you can do | What you need | Packages |
| --- | --- | --- | --- |
| [Abbott / FreeStyle Libre](abbott-libre/README.md) | Check the requirements for Libre glucose data | An approved Abbott data agreement and API documentation are needed before a direct reader can be built. | Access only |
| [AliveCor / Kardia access inventory](alivecor/README.md) | Check access options for Kardia ECG recordings | The direct account and SDK readers need approved access and a documented recording format. | Access only |
| [A&D Medical selected BLE models](and-medical/README.md) | Read a blood pressure, weight or temperature measurement | Choose the matching model and start a measurement on the paired Bluetooth device. | Core |
| [Dexcom](dexcom/README.md) | Read uploaded glucose values and logged events | Connect the wearer’s Dexcom account for the correct region. Available times depend on uploads. | Core |
| [Eight Sleep](eight-sleep/README.md) | Check what is needed to access Eight Sleep records | A documented, approved integration is still needed. There is no direct account reader. | Access only |
| [IHealth cloud and selected native SDK](ihealth/README.md) | Read saved measurements or connect a supported monitor through your app | Use the iHealth cloud account for history or supply the mobile SDK for a supported model. | Core |
| [Masimo selected Radical-7 service ASCII1](masimo/README.md) | Read pulse and oxygen values from a Radical-7 monitor | Provide its ASCII1 serial feed. The reader listens to the configured output. | Core |
| [Nightscout](nightscout/README.md) | Review glucose readings and events from a Nightscout site | Use the site address and authorized session. Optional change notices tell your app when to refresh. | Core |
| [Nonin OEM III and 7500-family serial](nonin/README.md) | Read oxygen, pulse and signal quality messages | Match the model and serial output format before choosing the reader. | Core, Node |
| [Omron US Partner API](omron/README.md) | Look up uploaded blood pressure, weight or activity records | Use the approved US partner app and the account that shared the readings. | Core |
| [Philips PAP PRS1 sessions, events, reports, signals and card files](philips-pap/README.md) | Review events and signals from a saved breathing therapy session | Supply supported unencrypted report, event or signal files and choose the matching format. | Core |
| [ResMed selected file baseline](resmed/README.md) | Inspect recorded breathing, pressure and session details | Open the supported files from a copied data card. Check the signal labels in the recording. | Core |
| [Wellue / Viatom health devices](viatom/README.md) | Read a Wellue ring live or open a supported monitor recording | Choose your exact model and connection. The first example uses an O2Ring with the oxy2 protocol. | Core, Node |

[Back to categories](#driver-directory)

## Clinical and laboratory

| Device or service | What you can do | What you need | Packages |
| --- | --- | --- | --- |
| [Laboratory ASTM link and application records](astm/README.md) | Decode messages exchanged by a laboratory instrument | Start with captured frames. For a live connection, supply a serial or network reader and the site’s reply rules. | Core, Node |
| [Siemens Atellica Rev12 ASTM laboratory reports](atellica/README.md) | Read analyzer reports from an Atellica feed | Pass incoming bytes from the supported ASTM report interface to the reader. | Core, Node |
| [Roche/Hitachi cobas c 311 New Mode v1.3 ASTM reports](cobas-c311/README.md) | Read uploaded test reports from a cobas c 311 | Use the matching New Mode interface and supply the bytes from the configured serial port. | Core, Node |
| [Dräger Infinity bedside interface audit](draeger-infinity/README.md) | Check which Infinity interface your site would need | Obtain the exact interface and release documentation from the site and vendor. Direct access is still pending. | Access only |
| [Epic standards-facing FHIR R4 route](epic/README.md) | Retrieve a report from an Epic site or request an approved group export | Use the site’s FHIR address, an authorized app and a test record or group ID. | Core |
| [FHIR R4 / SMART clinical standards](fhir/README.md) | Look up records or track a particular observation for one patient | Use an authorized FHIR R4 server. Choose the patient and the codes that identify each measurement. | Core |
| [Clinical FHIR Bulk Data / Epic Group Export](fhir-bulk/README.md) | Download records for an approved group | Get the server address, group ID and permission to run a bulk export. Your app checks the job until the files are ready. | Core |
| [GE / Datex native observations and reviewed serial sessions](ge-datex/README.md) | Read observations and waveform packets from a Datex feed | Use the supported DRI interface and provide its serial bytes and channel selections. | Core |
| [HL7 v2 ER7 / MLLP / explicit ACK](hl7-v2/README.md) | Extract a value from a hospital or lab message | Start with a test message. Use the network reader when the site sends a continuous stream of framed messages. | Core, Node |
| [IHE DEV/PCD-01 observations / WCM integer waveforms](ihe-pcd/README.md) | Read observations and waveform samples sent in clinical messages | Use the site’s supported HL7 feed and check the measurement codes, units and timing. | Core, Node |
| [Mindray bedside interface audit](mindray/README.md) | Check the connection options for a Mindray bedside system | The general bedside reader needs approved model and site documentation. A-Series machines have a separate page. | Access only |
| [Mindray A-Series native observations, alerts and catalog](mindray-a-series/README.md) | Read reported values and events from an A-Series machine | Select the supported report format and use a serial or network feed. This reader only receives observations. | Core, Node |
| [OpenICE / read-only DDS device gateways](openice/README.md) | Follow measurements that an OpenICE system publishes | Select the topics and supply a compatible reader or the optional RTI Connector process. | Core, Node |
| [Philips IntelliVue read-only Data Export sessions](philips-intellivue/README.md) | Request and read supported monitor measurements | Use an approved network connection and confirm which measurements the monitor advertises. | Core, Node |
| [IEEE11073 SDC / read-only BICEPS gateway](sdc/README.md) | Read device descriptions and follow changes to reported measurements | Provide a compatible SDC service or recorded messages. The optional Python host handles the network connection. | Core, Node |
| [Sysmex CN-series9.03 typed ASTM reports](sysmex-cn/README.md) | Read analyzer results and quality-control reports | Select the CN model and supported message version. Supply the serial or network receiver. | Core, Node |
| [Sysmex CS-2500 US3.01/OUS3.02 typed ASTM reports](sysmex-cs2500/README.md) | Import CS-2500 analyzer reports | Select the regional report version and the serial or network interface configured by the lab. | Core, Node |

[Back to categories](#driver-directory)

## Imaging and ultrasound

| Device or service | What you can do | What you need | Packages |
| --- | --- | --- | --- |
| [ARRUS ultrasound RF/IQ host-output bridge](arrus/README.md) | Read ultrasound samples from a research system | Supply radio-frequency or paired I/Q data from your ARRUS application or the optional Python exporter. | Core, Node |
| [Cephasonics observed CHCAP12 decoder; CuSDK/US-Server access gated](cephasonics/README.md) | Unpack ultrasound samples from a CHCAP12 capture | Supply a supported packed 12-bit payload. Direct scanner access requires a separate SDK. | Core |
| [Clarius Research playback and Cast13.1 receive/native SDK host](clarius/README.md) | Review saved ultrasound data or receive frames from a running scan | Choose a research recording or connect through an authorized Clarius Cast host. | Core, Node |
| [DICOMweb / PACS imaging and waveform bytes](dicomweb/README.md) | Find imaging studies and retrieve metadata, images or frames | Use an authorized imaging archive that offers DICOMweb and start with a selected test study. | Core |
| [Interson RF snapshots, owned common source and optional OpenIGTLink receive](interson/README.md) | Collect ultrasound signal samples | Supply data from the Interson SDK or select the supported 16-bit OpenIGTLink feed. | Core, Node |
| [ISMRMRD raw MRI and physiology streams](ismrmrd/README.md) | Read raw MRI acquisition data and experiment settings | Provide an ISMRMRD file or compatible stream. The HDF5 option uses a separate reader. | Core, Node |
| [MRD2.2.1 Yardl MRI streams](mrd/README.md) | Read MRI records from a file or network feed | Select the supported MRD 2 format and the matching binary or line-by-line JSON reader. | Core, Node |
| [NIfTI MRI and multidimensional files](nifti/README.md) | Inspect image dimensions and read part of an MRI volume | Open a NIfTI file and choose how many image values to load. A Node reader can handle compressed files. | Core, Node |
| [OpenIGTLink image/volume/transform streams](openigtlink/README.md) | Receive images and position updates from imaging software | Start the sender and give the Node reader its network address and port. | Core, Node |
| [Openwater Open-LIFU UART, read-only serial/common and native exports](openlifu/README.md) | Review focused ultrasound settings or query device status | Open a supported JSON export or supply the read-only serial connection. This integration cannot operate the emitter. | Core |
| [TELEMED native channel/RF/IQ playback and optional DLL file inspection](telemed/README.md) | Review recorded ultrasound channels and signal samples | Provide a supported CH0001, RF or I/Q recording and its channel settings. | Core, Node |

[Back to categories](#driver-directory)

## Streams and recordings

| Device or service | What you can do | What you need | Packages |
| --- | --- | --- | --- |
| [BIDS dataset metadata and provenance](bids/README.md) | Find research recordings and read their descriptive files | Point the reader at a BIDS dataset and select a file and its accompanying metadata. | Core |
| [BrainFlow](brainflow/README.md) | Collect samples from a supported board or try generated EEG | Install BoardController on the computer. Start with the synthetic board, then select your own model and channels. | Core, Node |
| [Lab Streaming Layer (LSL)](lsl/README.md) | Read samples that another application is already publishing | Start the publisher first. Use liblsl on the host, or connect the browser to a running gateway. | Core, Node |
| [SNIRF optical recordings](snirf/README.md) | Read optical measurements and channel information from a recording | Open a supported SNIRF file and choose the optical channels for the session. | Core, Node |
| [TCXv2 finite file replay](tcx/README.md) | Replay a workout with its heart rate, speed or cadence | Open a TCX activity export. The available measurements depend on what the recorder saved. | Core |
| [Unisens 2.0 recordings](unisens/README.md) | Replay several signals saved together in a study folder | Open the Unisens description file with the data files it references. Select the entries to read. | Core, Node |
| [WFDB waveform files / native annotations](wfdb/README.md) | Read waveform samples and the events marked in a recording | Keep the header, signal files and any annotations together. Pick the signal and number of frames to read. | Core, Node |

[Back to categories](#driver-directory)

## Environment and home automation

| Device or service | What you can do | What you need | Packages |
| --- | --- | --- | --- |
| [Airthings environmental sensors](airthings/README.md) | Check room conditions locally or follow account updates | Choose a compatible Bluetooth sensor, a consumer or business account, or an existing message feed. | Core |
| [Aranet environmental sensors](aranet/README.md) | Read current conditions or stored sensor history | Pair a supported model and check which measurements and settings it exposes. | Core |
| [ESPHome](esphome/README.md) | Check a home sensor or listen for changes | Select the device address and entities. Choose its web interface or the compatible native connection. | Core, Node |
| [Home Assistant](home-assistant/README.md) | Watch a sensor change or look up earlier readings | Connect to your Home Assistant server, authorize the app and select the entity IDs. | Core |

[Back to categories](#driver-directory)

## Haptics and input devices

| Device or service | What you can do | What you need | Packages |
| --- | --- | --- | --- |
| [Actronika supplied-host device, finite tools and authenticated server](actronika/README.md) | Check the vest status and receive playback events | Provide a connection to the Skinetic host that controls the vest. | Core, Node |
| [Android/Wear Haptics](android-haptics/README.md) | Check vibration support and request feedback from a phone or watch | Use the Android or Wear OS host and choose a feedback method the device supports. | Core |
| [Apple native haptics / AHAP patterns](apple-haptics/README.md) | Check haptic support and play a supported feedback pattern | Use the matching Apple app bridge for the device. Pattern files require a compatible player. | Core |
| [BHaptics Player](bhaptics/README.md) | List connected devices and play a supported effect | Start bHaptics Player and pass the initialized client from your app. | Core |
| [Capacitor Haptics](capacitor-haptics/README.md) | Add feedback to a button in a mobile app | Install the Capacitor Haptics plugin, sync the native app and pass the plugin instance. | Core |
| [Force Dimension SDK3.17.7 selected monitoring4/4](force-dimension/README.md) | Read the handle’s motion, force and torque | Connect the host to the DHD runtime and select a device. This example monitors the handle. | Core, Node |
| [Browser Gamepad haptics](gamepad/README.md) | Check whether a controller can rumble | Connect a gamepad and press a button so the browser can see it. Choose an effect the controller reports. | Core |
| [Haply Inverse3.5 selected monitoring and native protocols](haply/README.md) | Follow handle movement and device events | Start the Inverse service and select the device through the local socket connection. | Core, Node |
| [HaptX research ROS2 codec, common device and optional remote host](haptx/README.md) | Read glove motion and events from a research setup | Supply the supported ROS 2 messages or use a host configured with the required message definitions. | Core, Node |
| [MANUS glove SDK, common data and optional native owner](manus/README.md) | Inspect connected gloves and read hand movement | Start the MANUS runtime and choose the glove through its SDK or the companion host. | Core, Node |
| [Meta haptic assets and rendering](meta-haptics/README.md) | Read a haptic clip and prepare it for a controller | Supply a supported effect file. Playback needs a compatible OpenXR host and controller. | Core |
| [Novint Falcon selected monitoring4/4](novint-falcon/README.md) | Track the movement of a Falcon handle | Select the device driver and provide the matching firmware. This reader monitors position. | Core, Node |
| [OpenHaptics selected monitoring4/4](openhaptics/README.md) | Monitor handle position, force and torque | Install the compatible OpenHaptics runtime and host bridge, then choose the device to monitor. | Core, Node |
| [SenseGlove SGCore native gloves](senseglove/README.md) | Read hand pose and movement from a supported glove | Connect the vendor runtime and choose the exact glove before reading or requesting feedback. | Core |
| [Senso DK3 and Data Provider source protocols](senso/README.md) | Collect glove motion and device events | Select the network protocol and port that match the installed Senso driver. | Core, Node |
| [Teslasuit contracts, common handle and estimated native I/O](teslasuit/README.md) | Read suit signals such as muscle activity and movement from your app | Provide an authorized host that supplies the samples. The direct vendor SDK connection remains unverified. | Core, Node |
| [Ultraleap HDK-REC192 haptics](ultraleap-haptics/README.md) | Read the haptics array status and control point history | Use the matching SDK and host. This monitoring path leaves ultrasound output off. | Core, Node |
| [WEART TouchDIVER](weart/README.md) | Read finger movement and device events from TouchDIVER | Start the compatible host and select the G1 or Pro device and the channels you need. | Core, Node |
| [Browser Web Vibration](web-vibration/README.md) | Request a vibration or cancel an active pattern | Use a supported browser and trigger the request from a user action. A successful call confirms the request. | Core |
| [WebXR input haptics](webxr/README.md) | Check which feedback effects an XR controller offers | Start an XR session in the browser and pass the selected input source and its actuator. | Core |
| [Windows Input Haptics](windows-haptics/README.md) | Check available Windows feedback devices and effects | Run the native Windows host and connect your app through its WebView2 bridge. | Core |

[Back to categories](#driver-directory)

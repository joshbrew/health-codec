// swift-tools-version: 5.9
import PackageDescription
let package = Package(
    name: "HealthCodecAppleHaptics",
    platforms: [.iOS(.v16), .macOS(.v13), .watchOS(.v9)],
    products: [
        .library(name: "HealthCodecAppleHaptics", targets: ["HealthCodecAppleHaptics"]),
        .library(name: "HealthCodecUIKitFeedback", targets: ["HealthCodecUIKitFeedback"]),
        .library(name: "HealthCodecWatchKitFeedback", targets: ["HealthCodecWatchKitFeedback"]),
        .library(name: "HealthCodecWatchKitFeedbackRelay", targets: ["HealthCodecWatchKitFeedbackRelay"]),
        .library(name: "HealthCodecAppKitFeedback", targets: ["HealthCodecAppKitFeedback"]),
        .library(name: "HealthCodecGameControllerHaptics", targets: ["HealthCodecGameControllerHaptics"])
    ],
    targets: [
        .target(name: "HealthCodecAppleHaptics", linkerSettings: [.linkedFramework("CoreHaptics"), .linkedFramework("WebKit")]),
        .target(name: "HealthCodecUIKitFeedback"),
        .target(name: "HealthCodecWatchKitFeedback"),
        .target(name: "HealthCodecWatchKitFeedbackRelay"),
        .target(name: "HealthCodecAppKitFeedback"),
        .target(name: "HealthCodecGameControllerHaptics", dependencies: ["HealthCodecAppleHaptics"]),
        .testTarget(name: "HealthCodecAppleHapticsTests", dependencies: ["HealthCodecAppleHaptics"])
    ]
)

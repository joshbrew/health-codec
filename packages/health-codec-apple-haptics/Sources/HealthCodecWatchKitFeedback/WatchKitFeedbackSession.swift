#if os(watchOS)
import Foundation
import WatchKit
import CoreFoundation

/// Direct watch app endpoint. No WebKit,HealthKit,workout creation or background polling dependency.
@MainActor
public final class WatchKitFeedbackSession {
    public static let channel = "health-codec-watchkit-feedback"
    private let isCollectingHeartRate: () -> Bool
    private let backgroundWorkoutHapticsAllowed: () -> Bool
    private let allowHeartRateInterruption: Bool
    private let minimumIntervalMs: Double
    private let credits = WatchKitReceiveCredits()
    private var session: String?
    private var lastClose: [String: Any]?
    private var lastCueUptimeMs: Double?
    private var processing = false
    private let cues: [String: WKHapticType] = [
        "notification": .notification, "directionUp": .directionUp, "directionDown": .directionDown,
        "success": .success, "failure": .failure, "retry": .retry, "start": .start, "stop": .stop, "click": .click,
        "navigationGenericManeuver": .navigationGenericManeuver, "navigationLeftTurn": .navigationLeftTurn, "navigationRightTurn": .navigationRightTurn,
        "underwaterDepthPrompt": .underwaterDepthPrompt, "underwaterDepthCriticalPrompt": .underwaterDepthCriticalPrompt
    ]
    /// The app supplies its real acquisition/workout state;this endpoint neither queries nor requests HealthKit access.
    public init(isCollectingHeartRate: @escaping () -> Bool, backgroundWorkoutHapticsAllowed: @escaping () -> Bool = { false }, allowHeartRateInterruption: Bool = false, minimumIntervalMs: Double = 100) {
        precondition(minimumIntervalMs.isFinite && minimumIntervalMs >= 0 && minimumIntervalMs <= 60000)
        self.isCollectingHeartRate = isCollectingHeartRate; self.backgroundWorkoutHapticsAllowed = backgroundWorkoutHapticsAllowed
        self.allowHeartRateInterruption = allowHeartRateInterruption; self.minimumIntervalMs = minimumIntervalMs
    }
    private nonisolated static func failure(_ code: Int, _ text: String) -> NSError { NSError(domain: "HealthCodec.WatchKitFeedback", code: code, userInfo: [NSLocalizedDescriptionKey: text]) }
    public nonisolated static func errorRecord(_ error: Error) -> [String: Any] {
        let e = error as NSError; var value: [String: Any] = ["domain": e.domain, "code": e.code, "description": e.localizedDescription]
        if let reason = e.localizedFailureReason { value["failureReason"] = reason }
        if let suggestion = e.localizedRecoverySuggestion { value["recoverySuggestion"] = suggestion }
        return value
    }
    private func fields(_ r: [String: Any], _ allowed: Set<String>) throws { guard Set(r.keys).isSubset(of: allowed) else { throw Self.failure(1, "Unexpected request field") } }
    private func number(_ value: Any?) throws -> Double {
        guard let n = value as? NSNumber, CFGetTypeID(n) != CFBooleanGetTypeID(), n.doubleValue.isFinite else { throw Self.failure(1, "Invalid numeric field") }; return n.doubleValue
    }
    private func nativeTimeMs() -> Int64 { Int64((Date().timeIntervalSince1970 * 1000).rounded(.down)) }
    private func state() -> [String: Any] {
        let appState: String
        switch WKApplication.shared().applicationState { case .active: appState = "active"; case .inactive: appState = "inactive"; case .background: appState = "background"; @unknown default: appState = "unknown" }
        return ["applicationState": appState, "backgroundWorkoutAllowed": backgroundWorkoutHapticsAllowed(), "heartRateCollectionActive": isCollectingHeartRate(), "heartRateInterruptionAllowed": allowHeartRateInterruption]
    }
    private func capabilities() -> [String: Any] {
        ["platform": "watchos", "cueTypes": cues.keys.sorted(), "physicalOutput": "unknown", "physicalStop": false, "completion": false,
         "heartRatePolicy": allowHeartRateInterruption ? "host-allows-interruption" : "block-while-collecting", "minimumIntervalMs": minimumIntervalMs, "maximumFutureDeadlineMs": 60000]
    }
    /// Exact owned-session release;the named `stop` cue is never used as physical cancellation.
    @discardableResult public func invalidate() -> [String: Any]? {
        guard let id = session else { return lastClose }
        let value: [String: Any] = ["session": id, "released": true, "outputStop": "unsupported"]
        session = nil; lastClose = value; return value
    }
    public func request(method: String, request: [String: Any]) -> [String: Any] {
        guard !processing else { return ["ok": false, "error": Self.errorRecord(Self.failure(5, "Watch endpoint reentry"))] }
        processing = true; defer { processing = false }
        do { return ["ok": true, "value": try perform(method, request)] }
        catch { return ["ok": false, "error": Self.errorRecord(error)] }
    }
    private func perform(_ method: String, _ r: [String: Any]) throws -> [String: Any] {
        if method == "open" {
            try fields(r, []); guard session == nil else { throw Self.failure(5, "Watch feedback already owned") }
            let snapshot = state(); guard session == nil else { throw Self.failure(5, "Watch feedback already owned") }
            let id = UUID().uuidString; session = id
            return ["session": id, "capabilities": capabilities(), "state": snapshot, "nativeTimeMs": nativeTimeMs()]
        }
        if method == "close", let previous = lastClose, r["session"] as? String == previous["session"] as? String { try fields(r, ["session"]); return previous }
        guard let id = session, r["session"] as? String == id else { throw Self.failure(2, "Watch feedback session not owned") }
        if method == "close" { try fields(r, ["session"]); return invalidate()! }
        if method == "snapshot" {
            try fields(r, ["session"]); var value: [String: Any] = ["session": id, "state": state(), "nativeTimeMs": nativeTimeMs(), "uptimeMs": ProcessInfo.processInfo.systemUptime * 1000]
            if let last = lastCueUptimeMs { value["lastCueUptimeMs"] = last }; return value
        }
        guard method == "play" else { throw Self.failure(1, "Unknown watch operation") }
        try fields(r, ["session", "type", "expiresAtMs"])
        guard let type = r["type"] as? String, type.utf8.count <= 64, let cue = cues[type] else { throw Self.failure(1, "Unknown native cue") }
        let expires = try number(r["expiresAtMs"]), now = nativeTimeMs()
        guard expires.rounded(.down) == expires, expires > Double(now), expires - Double(now) <= 60000 else { throw Self.failure(7, "Cue deadline expired or outside receiver clock window") }
        let snapshot = state(), appState = snapshot["applicationState"] as! String
        guard appState == "active" || (appState == "background" && snapshot["backgroundWorkoutAllowed"] as? Bool == true) else { throw Self.failure(3, "Watch app state does not permit haptics") }
        guard snapshot["heartRateCollectionActive"] as? Bool != true || allowHeartRateInterruption else { throw Self.failure(4, "Cue blocked while collecting heart rate") }
        guard session == id else { throw Self.failure(2, "Watch feedback invalidated during policy check") }
        let uptime = ProcessInfo.processInfo.systemUptime * 1000
        if let last = lastCueUptimeMs, uptime - last < minimumIntervalMs { throw Self.failure(6, "Native cue pacing limit;no request queued") }
        // Recheck after app callbacks,immediately before the non-cancellable native call.
        guard expires > Double(nativeTimeMs()) else { throw Self.failure(7, "Cue deadline expired") }
        WKInterfaceDevice.current().play(cue); lastCueUptimeMs = uptime
        return ["session": id, "type": type, "accepted": true, "method": "play", "state": snapshot, "nativeTimeMs": nativeTimeMs()]
    }
    /// Forward only matching messages from the app's existing WCSessionDelegate. Never assigns a WC delegate.
    /// Can be called on the WC background delegate thread;at most8 requests wait for the main actor.
    public nonisolated func receive(_ message: [String: Any], replyHandler: @escaping ([String: Any]) -> Void) -> Bool {
        guard message["channel"] as? String == "health-codec-watchkit-feedback" else { return false }
        guard message.count == 3, let method = message["method"] as? String, method.utf8.count <= 16,
              let request = message["request"] as? [String: Any], request.count <= 3 else { replyHandler(["ok": false, "error": Self.errorRecord(Self.failure(1, "Invalid counterpart request"))]); return true }
        guard credits.reserve() else { replyHandler(["ok": false, "error": Self.errorRecord(Self.failure(5, "Watch receive capacity"))]); return true }
        let reserved = credits
        DispatchQueue.main.async { [weak self] in
            defer { reserved.release() }
            guard let self = self else { replyHandler(["ok": false, "error": Self.errorRecord(Self.failure(2, "Watch endpoint released"))]); return }
            replyHandler(self.request(method: method, request: request))
        }
        return true
    }
}
private final class WatchKitReceiveCredits: @unchecked Sendable {
    private let lock = NSLock(); private var pending = 0
    func reserve() -> Bool { lock.lock(); defer { lock.unlock() }; guard pending < 8 else { return false }; pending += 1; return true }
    func release() { lock.lock(); pending -= 1; lock.unlock() }
}
#endif

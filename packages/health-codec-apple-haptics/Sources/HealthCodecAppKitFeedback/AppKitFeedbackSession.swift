#if os(macOS)
import AppKit
/// Native UI feedback,not arbitrary vibration. The host authorizes a real user-action context.
@MainActor
public final class AppKitFeedbackSession {
    private weak var view: NSView?
    private let authorizeFeedback: () -> Bool
    private var session: String?
    private var lastClose: [String: Any]?
    private var alignmentFilter: NSAlignmentFeedbackFilter?
    private var processing = false
    public init(view: NSView, authorizeFeedback: @escaping () -> Bool) { self.view = view; self.authorizeFeedback = authorizeFeedback }
    private func failure(_ code: Int, _ text: String) -> NSError { NSError(domain: "HealthCodec.AppKitFeedback", code: code, userInfo: [NSLocalizedDescriptionKey: text]) }
    public static func errorRecord(_ error: Error) -> [String: Any] {
        let e = error as NSError; var value: [String: Any] = ["domain": e.domain, "code": e.code, "description": e.localizedDescription]
        if let reason = e.localizedFailureReason { value["failureReason"] = reason }; if let suggestion = e.localizedRecoverySuggestion { value["recoverySuggestion"] = suggestion }; return value
    }
    private func fields(_ r: [String: Any], _ allowed: Set<String>) throws { guard Set(r.keys).isSubset(of: allowed) else { throw failure(1, "Unexpected field") } }
    private func state() -> [String: Any] { ["applicationActive": NSApplication.shared.isActive, "viewAttached": view?.window != nil] }
    private func authorize(_ id: String) throws {
        guard session == id else { throw failure(2, "Session not owned") }
        guard NSApplication.shared.isActive, view?.window != nil else { throw failure(3, "Feedback requires an active attached app view") }
        guard authorizeFeedback() else { throw failure(4, "Host did not authorize user-action feedback") }
        guard session == id else { throw failure(2, "Feedback invalidated during policy check") }
    }
    /// Complete native performer interface. Current preferences/device are selected per call.
    public func withPerformer(_ body: (NSHapticFeedbackPerformer) throws -> Void) throws {
        guard let id = session else { throw failure(2, "Session closed") }; try authorize(id); try body(NSHapticFeedbackManager.defaultPerformer)
    }
    /// Synchronous native movement/event/token API,not an asynchronous JSON approximation.
    public func withAlignmentFilter(_ body: (NSAlignmentFeedbackFilter) throws -> Void) throws {
        guard let id = session else { throw failure(2, "Session closed") }; try authorize(id)
        if alignmentFilter == nil { alignmentFilter = NSAlignmentFeedbackFilter() }; try body(alignmentFilter!)
    }
    @discardableResult public func invalidate() -> [String: Any]? {
        guard let id = session else { return lastClose }; let value: [String: Any] = ["session": id, "released": true, "releasedAlignmentFilter": alignmentFilter != nil, "outputStop": "unsupported"]
        alignmentFilter = nil; session = nil; lastClose = value; return value
    }
    public func request(method: String, request: [String: Any]) -> [String: Any] {
        guard !processing else { return ["ok": false, "error": Self.errorRecord(failure(5, "Feedback request reentry"))] }
        processing = true; defer { processing = false }
        do { return ["ok": true, "value": try perform(method, request)] } catch { return ["ok": false, "error": Self.errorRecord(error)] }
    }
    private func perform(_ method: String, _ r: [String: Any]) throws -> [String: Any] {
        if method == "open" {
            try fields(r, []); guard session == nil else { throw failure(5, "Feedback view already owned") }
            let id = UUID().uuidString; session = id
            return ["session": id, "state": state(), "capabilities": ["platform": "macos", "patterns": ["generic", "alignment", "levelChange"], "performanceTimes": ["default", "now", "drawCompleted"], "physicalOutput": "unknown", "physicalStop": false, "completion": false, "requiresHostUserAction": true, "nativeAlignmentFilter": true]]
        }
        if method == "close", let previous = lastClose, r["session"] as? String == previous["session"] as? String { try fields(r, ["session"]); return previous }
        guard let id = session, r["session"] as? String == id else { throw failure(2, "Session not owned") }
        if method == "close" { try fields(r, ["session"]); return invalidate()! }
        if method == "snapshot" { try fields(r, ["session"]); return ["session": id, "state": state(), "alignmentFilterAllocated": alignmentFilter != nil] }
        guard method == "play", let cue = r["cue"] as? [String: Any] else { throw failure(1, "Invalid feedback operation") }; try fields(r, ["session", "cue"]); try fields(cue, ["pattern", "performanceTime"])
        let patterns: [String: NSHapticFeedbackManager.FeedbackPattern] = ["generic": .generic, "alignment": .alignment, "levelChange": .levelChange]
        let times: [String: NSHapticFeedbackManager.PerformanceTime] = ["default": .default, "now": .now, "drawCompleted": .drawCompleted]
        guard let name = cue["pattern"] as? String, let pattern = patterns[name], let timeName = cue["performanceTime"] as? String, let time = times[timeName] else { throw failure(1, "Invalid native pattern or timing choice") }
        try authorize(id); NSHapticFeedbackManager.defaultPerformer.perform(pattern, performanceTime: time)
        return ["session": id, "pattern": name, "performanceTime": timeName, "method": "perform", "accepted": true, "userActionAuthorized": true]
    }
}
#endif

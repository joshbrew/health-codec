#if canImport(UIKit)
import UIKit
import CoreFoundation

/// UIKit requires the main actor. No background worker,Core Haptics engine or playback loop is used.
@MainActor
public final class UIKitFeedbackSession {
    public typealias Reply = [String: Any]
    private weak var view: UIView?
    private var session: String?
    private var generators: [String: UIFeedbackGenerator] = [:]
    private var lastClose: [String: Any]?
    public init(view: UIView) { self.view = view }
    private func fail(_ code: Int, _ message: String) -> NSError { NSError(domain: "HealthCodec.UIKitFeedback", code: code, userInfo: [NSLocalizedDescriptionKey: message]) }
    public static func errorRecord(_ error: Error) -> [String: Any] {
        let e = error as NSError
        var value: [String: Any] = ["domain": e.domain, "code": e.code, "description": e.localizedDescription]
        if let reason = e.localizedFailureReason { value["failureReason"] = reason }
        if let suggestion = e.localizedRecoverySuggestion { value["recoverySuggestion"] = suggestion }
        return value
    }
    private func fields(_ value: [String: Any], allowed: Set<String>) throws { guard Set(value.keys).isSubset(of: allowed) else { throw fail(1, "Unexpected field") } }
    private func number(_ value: Any?) throws -> Double {
        guard let n = value as? NSNumber, CFGetTypeID(n) != CFBooleanGetTypeID(), n.doubleValue.isFinite else { throw fail(1, "Invalid numeric field") }; return n.doubleValue
    }
    private func point(_ value: Any?) throws -> CGPoint? {
        guard let value = value else { return nil }
        guard let p = value as? [String: Any] else { throw fail(1, "Invalid point") }
        try fields(p, allowed: ["x", "y"])
        return CGPoint(x: try number(p["x"]), y: try number(p["y"]))
    }
    private func attachedView() throws -> UIView {
        guard let view = view, let window = view.window, UIApplication.shared.applicationState == .active else { throw fail(4, "Feedback requires a visible active app view") }
        if let scene = window.windowScene, scene.activationState != .foregroundActive { throw fail(4, "Feedback scene is not active") }
        return view
    }
    private func key(_ descriptor: [String: Any]) throws -> String {
        try fields(descriptor, allowed: ["kind", "style"])
        guard let kind = descriptor["kind"] as? String else { throw fail(1, "Missing generator kind") }
        if kind == "impact" {
            guard let style = descriptor["style"] as? String, ["light", "medium", "heavy", "soft", "rigid"].contains(style) else { throw fail(1, "Invalid impact style") }; return "impact:" + style
        }
        guard ["notification", "selection", "canvas"].contains(kind), descriptor["style"] == nil else { throw fail(1, "Invalid generator") }; return kind
    }
    private func generator(_ descriptor: [String: Any], view: UIView) throws -> UIFeedbackGenerator {
        let name = try key(descriptor)
        if let existing = generators[name] { return existing }
        let value: UIFeedbackGenerator
        if name.hasPrefix("impact:") {
            let styles: [String: UIImpactFeedbackGenerator.FeedbackStyle] = ["light": .light, "medium": .medium, "heavy": .heavy, "soft": .soft, "rigid": .rigid]
            let style = styles[descriptor["style"] as! String]!
            if #available(iOS 17.5, macCatalyst 17.5, *) { value = UIImpactFeedbackGenerator(style: style, view: view) }
            else { value = UIImpactFeedbackGenerator(style: style) }
        } else if name == "notification" {
            if #available(iOS 17.5, macCatalyst 17.5, *) { value = UINotificationFeedbackGenerator(view: view) }
            else { value = UINotificationFeedbackGenerator() }
        } else if name == "selection" {
            if #available(iOS 17.5, macCatalyst 17.5, *) { value = UISelectionFeedbackGenerator(view: view) }
            else { value = UISelectionFeedbackGenerator() }
        } else {
            if #available(iOS 17.5, macCatalyst 17.5, *) { value = UICanvasFeedbackGenerator(view: view) }
            else { throw fail(3, "Canvas feedback requires iOS 17.5") }
        }
        generators[name] = value; return value
    }
    private func capabilities() -> [String: Any] {
        var modern = false
        if #available(iOS 17.5, macCatalyst 17.5, *) { modern = true }
        #if targetEnvironment(macCatalyst)
        let platform = "mac-catalyst"
        #else
        let platform = "ios"
        #endif
        return ["platform": platform, "viewBound": modern, "location": modern, "canvas": modern,
                "impactStyles": ["light", "medium", "heavy", "soft", "rigid"], "notificationTypes": ["success", "warning", "error"],
                "physicalOutput": "unknown", "physicalStop": false, "completion": false, "maxGenerators": 8]
    }
    private func ack(_ method: String) -> [String: Any] { ["session": session!, "accepted": true, "method": method, "generators": generators.count] }
    /// Native extension seam. The actor-bound closure may use all generator methods;do not retain it across teardown.
    public func withGenerator(_ descriptor: [String: Any], body: (UIFeedbackGenerator) throws -> Void) throws {
        guard session != nil else { throw fail(2, "Session closed") }; try body(generator(descriptor, view: attachedView()))
    }
    /// Releases owned generator references. UIKit has no API to cancel a cue already dispatched.
    @discardableResult public func invalidate() -> [String: Any]? {
        guard let id = session else { return lastClose }
        let value: [String: Any] = ["session": id, "releasedGenerators": generators.count, "released": true, "outputStop": "unsupported"]
        generators.removeAll(); session = nil; lastClose = value; return value
    }
    public func request(method: String, request r: [String: Any]) -> Reply {
        do { return ["ok": true, "value": try perform(method, r)] }
        catch { return ["ok": false, "error": Self.errorRecord(error)] }
    }
    private func perform(_ method: String, _ r: [String: Any]) throws -> [String: Any] {
        if method == "open" {
            try fields(r, allowed: []); guard session == nil else { throw fail(5, "Feedback view already owned") }
            _ = try attachedView(); let id = UUID().uuidString; session = id
            return ["session": id, "capabilities": capabilities()]
        }
        if method == "close", let previous = lastClose, r["session"] as? String == previous["session"] as? String {
            try fields(r, allowed: ["session"]); return previous
        }
        guard let current = session, r["session"] as? String == current else { throw fail(2, "Session not owned") }
        if method == "close" { try fields(r, allowed: ["session"]); return invalidate()! }
        if method == "snapshot" { try fields(r, allowed: ["session"]); return ["session": current, "generators": generators.count, "generatorKeys": generators.keys.sorted()] }
        if method == "prepare" || method == "release" {
            try fields(r, allowed: ["session", "generator"])
            guard let descriptor = r["generator"] as? [String: Any] else { throw fail(1, "Invalid generator descriptor") }
            if method == "release" { generators.removeValue(forKey: try key(descriptor)); return ack("release") }
            try generator(descriptor, view: attachedView()).prepare(); return ack("prepare")
        }
        guard method == "play", let cue = r["cue"] as? [String: Any], let kind = cue["kind"] as? String else { throw fail(1, "Invalid cue operation") }
        try fields(r, allowed: ["session", "cue"])
        let fieldsByKind: [String: Set<String>] = ["impact": ["kind", "style", "intensity", "at"], "notification": ["kind", "type", "at"], "selection": ["kind", "at"], "canvas": ["kind", "event", "at"]]
        guard let allowed = fieldsByKind[kind] else { throw fail(1, "Invalid cue kind") }; try fields(cue, allowed: allowed)
        let location = try point(cue["at"])
        if location != nil { if #available(iOS 17.5, macCatalyst 17.5, *) {} else { throw fail(3, "Location feedback requires iOS 17.5") } }
        let view = try attachedView()
        switch kind {
        case "impact":
            var intensity: Double?
            if let raw = cue["intensity"] { let n = try number(raw); guard n >= 0 && n <= 1 else { throw fail(1, "Intensity must be in 0...1") }; intensity = n }
            let p = try generator(["kind": kind, "style": cue["style"] ?? NSNull()], view: view) as! UIImpactFeedbackGenerator
            if let location = location {
                if #available(iOS 17.5, macCatalyst 17.5, *) { if let intensity = intensity { p.impactOccurred(intensity: CGFloat(intensity), at: location) } else { p.impactOccurred(at: location) } }
            } else if let intensity = intensity { p.impactOccurred(intensity: CGFloat(intensity)) } else { p.impactOccurred() }
            return ack("impactOccurred")
        case "notification":
            let types: [String: UINotificationFeedbackGenerator.FeedbackType] = ["success": .success, "warning": .warning, "error": .error]
            guard let type = cue["type"] as? String, let native = types[type] else { throw fail(1, "Invalid notification type") }
            let p = try generator(["kind": kind], view: view) as! UINotificationFeedbackGenerator
            if let location = location { if #available(iOS 17.5, macCatalyst 17.5, *) { p.notificationOccurred(native, at: location) } } else { p.notificationOccurred(native) }
            return ack("notificationOccurred")
        case "selection":
            let p = try generator(["kind": kind], view: view) as! UISelectionFeedbackGenerator
            if let location = location { if #available(iOS 17.5, macCatalyst 17.5, *) { p.selectionChanged(at: location) } } else { p.selectionChanged() }
            return ack("selectionChanged")
        default:
            guard let location = location, let event = cue["event"] as? String, ["alignment", "pathCompleted"].contains(event) else { throw fail(1, "Invalid canvas event") }
            if #available(iOS 17.5, macCatalyst 17.5, *) {
                let p = try generator(["kind": kind], view: view) as! UICanvasFeedbackGenerator
                if event == "alignment" { p.alignmentOccurred(at: location) } else { p.pathCompleted(at: location) }
                return ack(event == "alignment" ? "alignmentOccurred" : "pathCompleted")
            } else { throw fail(3, "Canvas feedback requires iOS 17.5") }
        }
    }
}
#endif

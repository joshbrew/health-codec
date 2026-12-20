import Foundation
import CoreHaptics
import CoreFoundation

/// One owned engine, serialized off the UI thread. Native callbacks are serialized on the same queue.
/// Source implementation only: Apple SDK compilation and real output acceptance remain pending.
public final class CoreHapticsSession {
    public typealias Reply = ([String: Any]) -> Void
    public var onEvent: (([String: Any]) -> Void)? {
        get { callbackLock.lock(); defer { callbackLock.unlock() }; return eventCallback }
        set { callbackLock.lock(); eventCallback = newValue; callbackLock.unlock() }
    }
    private let callbackLock = NSLock()
    private var eventCallback: (([String: Any]) -> Void)?
    private let queue = DispatchQueue(label: "health-codec.core-haptics", qos: .userInteractive)
    private let creditLock = NSLock()
    private var pending = 0
    private var engine: CHHapticEngine?
    private var session: String?
    private var generation = 0
    private var sequence = 0
    private var running = false
    private var closing = false
    private var stopUnconfirmed = false
    private var closeReplies: [Reply] = []
    private var players: [String: CHHapticAdvancedPatternPlayer] = [:]
    private var resources: [String: CHHapticAudioResourceID] = [:]
    private var customPreparations = 0
    private var lastClose: [String: Any]?
    private let audioFiles: [String: URL]
    private var engineFactory: (() throws -> CHHapticEngine)?
    private let externalEngine: Bool
    private let capabilityOverride: [String: Any]?
    public let maxPlayers: Int
    public let maxResources: Int

    /// Exact app-owned asset names only. No network/file URL is accepted from JavaScript.
    public init(audioFiles: [String: URL] = [:], maxPlayers: Int = 16, maxResources: Int = 32, engineFactory: (() throws -> CHHapticEngine)? = nil, capabilities: [String: Any]? = nil) {
        precondition((1...128).contains(maxPlayers) && (1...128).contains(maxResources))
        precondition(audioFiles.values.allSatisfy { $0.isFileURL })
        precondition((engineFactory == nil) == (capabilities == nil))
        self.audioFiles = audioFiles; self.maxPlayers = maxPlayers; self.maxResources = maxResources
        self.engineFactory = engineFactory; self.externalEngine = engineFactory != nil; self.capabilityOverride = capabilities
    }
    public static func errorRecord(_ error: Error) -> [String: Any] {
        let e = error as NSError
        var result: [String: Any] = ["domain": e.domain, "code": e.code, "description": e.localizedDescription]
        if let reason = e.localizedFailureReason { result["failureReason"] = reason }
        if let suggestion = e.localizedRecoverySuggestion { result["recoverySuggestion"] = suggestion }
        return result
    }
    private func failure(_ code: Int, _ message: String) -> NSError {
        NSError(domain: "HealthCodec.CoreHaptics", code: code, userInfo: [NSLocalizedDescriptionKey: message])
    }
    private func success(_ value: [String: Any], _ reply: Reply) { reply(["ok": true, "value": value]) }
    private func capabilities() -> [String: Any] {
        if var provided = capabilityOverride { provided["maxPlayers"] = maxPlayers; return provided }
        let caps = CHHapticEngine.capabilitiesForHardware()
        return ["supportsHaptics": caps.supportsHaptics, "supportsAudio": caps.supportsAudio, "scope": "device", "maxPlayers": maxPlayers]
    }
    private func emit(_ kind: String, extra: [String: Any] = [:]) {
        guard let session = session else { return }
        sequence += 1
        var event: [String: Any] = ["kind": kind, "session": session, "generation": generation, "sequence": sequence]
        for (key, value) in extra { event[key] = value }
        onEvent?(event)
    }
    private func number(_ value: Any?, default fallback: Double? = nil, minimum: Double = 0, maximum: Double = Double.greatestFiniteMagnitude) throws -> Double {
        guard let value = value else { if let fallback = fallback { return fallback }; throw failure(1, "Missing numeric field") }
        guard let n = value as? NSNumber, CFGetTypeID(n) != CFBooleanGetTypeID(), n.doubleValue.isFinite,
              n.doubleValue >= minimum, n.doubleValue <= maximum else { throw failure(1, "Invalid numeric field") }
        return n.doubleValue
    }
    private func boolean(_ value: Any?, default fallback: Bool) throws -> Bool {
        guard let value = value else { return fallback }
        guard let n = value as? NSNumber, CFGetTypeID(n) == CFBooleanGetTypeID() else { throw failure(1, "Invalid boolean field") }
        return n.boolValue
    }
    private func text(_ value: Any?, max: Int = 256) throws -> String {
        guard let s = value as? String, !s.isEmpty, s.utf8.count <= max else { throw failure(1, "Invalid string field") }; return s
    }
    private func requireEngine(_ request: [String: Any]) throws -> CHHapticEngine {
        guard !closing, let current = session, request["session"] as? String == current, let engine = engine else { throw failure(2, "Session closed or not owned") }; return engine
    }
    private func player(_ request: [String: Any]) throws -> (String, CHHapticAdvancedPatternPlayer) {
        guard try number(request["generation"]) == Double(generation) else { throw failure(3, "Player generation invalidated") }
        let key = try text(request["player"])
        guard let p = players[key] else { throw failure(3, "Player not owned") }; return (key, p)
    }
    private func ack() -> [String: Any] { ["session": session!, "generation": generation, "accepted": true] }

    /// Finite native credits, no timers/poll loop. A close fences earlier submitted operations on this queue.
    public func request(method: String, request: [String: Any], reply: @escaping Reply) {
        creditLock.lock()
        if pending >= 16 { creditLock.unlock(); reply(["ok": false, "error": Self.errorRecord(failure(4, "Native request capacity"))]); return }
        pending += 1; creditLock.unlock()
        queue.async { [self] in
            let done: Reply = { value in self.creditLock.lock(); self.pending -= 1; self.creditLock.unlock(); reply(value) }
            do { try self.perform(method, request, done) }
            catch { done(["ok": false, "error": Self.errorRecord(error)]) }
        }
    }
    /// The host calls this on navigation, background suspension or teardown. No automatic replay.
    public func invalidate() { queue.async { [self] in if self.session != nil && !self.closing { self.close { _ in } } } }
    /// Native extension seam. The closure executes on the owner queue; do not retain these objects elsewhere.
    public func withNativePlayer(_ id: String, body: @escaping (CHHapticEngine?, CHHapticAdvancedPatternPlayer?, [String: CHHapticAudioResourceID]) -> Void) {
        queue.async { [self] in
            guard !self.closing else { body(nil, nil, [:]); return }
            body(self.engine, self.players[id], self.resources)
        }
    }
    private func perform(_ method: String, _ r: [String: Any], _ reply: @escaping Reply) throws {
        if method == "capabilities" { success(capabilities(), reply); return }
        if method == "open" {
            guard session == nil && !closing && !stopUnconfirmed else { throw failure(4, "Engine already owned or previous stop unconfirmed") }
            let hapticsOnly = try boolean(r["playsHapticsOnly"], default: false)
            let audioOnly = try boolean(r["playsAudioOnly"], default: false)
            guard !(hapticsOnly && audioOnly) else { throw failure(1, "Conflicting engine modes") }
            // Validate all options before consuming a one-shot external engine factory.
            let shutdown = try boolean(r["autoShutdown"], default: true)
            let mutedAudio = try boolean(r["mutedForAudio"], default: false)
            let mutedHaptics = try boolean(r["mutedForHaptics"], default: false)
            let e: CHHapticEngine
            if externalEngine {
                guard let factory = engineFactory else { throw failure(6, "External engine is one-shot;open a new target session") }
                engineFactory = nil; e = try factory()
            } else { e = try CHHapticEngine() }
            e.playsHapticsOnly = hapticsOnly; e.playsAudioOnly = audioOnly
            e.isAutoShutdownEnabled = shutdown
            e.isMutedForAudio = mutedAudio
            e.isMutedForHaptics = mutedHaptics
            let id = UUID().uuidString
            engine = e; session = id; generation = 0; sequence = 0; running = false; customPreparations = 0
            e.stoppedHandler = { [weak self, weak e] reason in
                guard let self = self else { return }; self.queue.async {
                    guard self.engine === e, self.session == id, !self.closing else { return }
                    self.running = false; self.emit("stopped", extra: ["reason": reason.rawValue])
                }
            }
            e.resetHandler = { [weak self, weak e] in
                guard let self = self else { return }; self.queue.async {
                    guard self.engine === e, self.session == id, !self.closing else { return }
                    self.generation += 1; self.running = false; self.players.removeAll(); self.resources.removeAll(); self.customPreparations = 0
                    self.emit("reset")
                }
            }
            success(["session": id, "generation": generation, "capabilities": capabilities()], reply); return
        }
        // Lifecycle invalidation can finish before the JS owner asks to close. Its receipt stays idempotent.
        if method == "close", let previous = lastClose, r["session"] as? String == previous["session"] as? String {
            success(previous, reply); return
        }
        if method == "close" {
            guard let id = session, r["session"] as? String == id else { throw failure(2, "Session closed or not owned") }
            // Close is permitted while closing,so lifecycle invalidation and explicit callers join.
            close(reply); return
        }
        let e = try requireEngine(r)
        if method == "snapshot" {
            success(["session": session!, "generation": generation, "currentTime": e.currentTime, "running": running, "players": players.count, "audioResources": resources.count, "customAudioPreparations": customPreparations], reply); return
        }
        if method == "parameterAttributes" {
            guard !externalEngine else { throw failure(6, "Host-device parameter attributes do not describe this external target") }
            let attrs = try CHHapticEngine.capabilitiesForHardware().attributes(forDynamicParameter: CHHapticDynamicParameter.ID(rawValue: try text(r["id"])))
            success(["minimumValue": attrs.minValue, "maximumValue": attrs.maxValue, "defaultValue": attrs.defaultValue], reply); return
        }
        if method == "registerAudio" {
            guard resources.count < maxResources else { throw failure(4, "Audio resource capacity") }
            guard let url = audioFiles[try text(r["name"])] else { throw failure(5, "Audio resource not allowlisted") }
            let options: [AnyHashable: Any] = [CHHapticAudioResourceKeyLoopEnabled: try boolean(r["loopEnabled"], default: false), CHHapticAudioResourceKeyUseVolumeEnvelope: try boolean(r["useVolumeEnvelope"], default: false)]
            let resource = try e.registerAudioResource(url, options: options), key = UUID().uuidString
            resources[key] = resource
            success(["session": session!, "generation": generation, "resource": key], reply); return
        }
        if method == "unregisterAudio" {
            let key = try text(r["resource"]); guard let resource = resources[key] else { throw failure(3, "Resource not owned") }
            try e.unregisterAudioResource(resource); resources.removeValue(forKey: key); success(ack(), reply); return
        }
        if method == "prepare" {
            guard players.count < maxPlayers else { throw failure(4, "Player capacity") }
            let json = try text(r["ahap"], max: 1048576)
            guard let data = json.data(using: .utf8), var dictionary = try JSONSerialization.jsonObject(with: data) as? [String: Any], var patternEntries = dictionary["Pattern"] as? [[String: Any]] else { throw failure(1, "Invalid AHAP") }
            var usesCustomAudio = false
            for index in patternEntries.indices {
                if var event = patternEntries[index]["Event"] as? [String: Any], let path = event["EventWaveformPath"] {
                    guard let name = path as? String, let url = audioFiles[name] else { throw failure(5, "AHAP audio resource not allowlisted") }
                    event["EventWaveformPath"] = url.path; patternEntries[index]["Event"] = event; usesCustomAudio = true
                }
            }
            // AHAP can allocate implicit audio resources. Bound preparations until engine disposal/reset.
            if usesCustomAudio { guard customPreparations < maxResources else { throw failure(4, "Custom audio preparation capacity;close/reopen engine") }; customPreparations += 1 }
            dictionary["Pattern"] = patternEntries
            let nativeDictionary = Dictionary(uniqueKeysWithValues: dictionary.map { (CHHapticPattern.Key(rawValue: $0.key), $0.value) })
            let pattern = try CHHapticPattern(dictionary: nativeDictionary)
            let p = try e.makeAdvancedPlayer(with: pattern), key = UUID().uuidString, version = generation, id = session!
            p.completionHandler = { [weak self] error in
                guard let self = self else { return }; self.queue.async {
                    guard self.session == id, self.generation == version, self.players[key] != nil, !self.closing else { return }
                    var extra: [String: Any] = ["player": key]; if let error = error { extra["error"] = Self.errorRecord(error) }
                    self.emit("completed", extra: extra)
                }
            }
            players[key] = p; success(["session": id, "generation": version, "player": key, "duration": pattern.duration], reply); return
        }
        let (key, p) = try player(r)
        switch method {
        case "play": try e.start(); running = true; try p.start(atTime: number(r["atTime"], default: 0))
        case "stop": try p.stop(atTime: number(r["atTime"], default: 0))
        case "pause": try p.pause(atTime: number(r["atTime"], default: 0))
        case "resume": try e.start(); running = true; try p.resume(atTime: number(r["atTime"], default: 0))
        case "seek": try p.seek(toOffset: number(r["offset"]))
        case "configure":
            // Validate every supplied property before mutating any native property.
            let loop = try boolean(r["loopEnabled"], default: p.loopEnabled), end = try number(r["loopEnd"], default: p.loopEnd)
            let rate = try number(r["playbackRate"], default: Double(p.playbackRate), minimum: Double(Float.leastNonzeroMagnitude), maximum: Double(Float.greatestFiniteMagnitude))
            let muted = try boolean(r["muted"], default: p.isMuted)
            p.loopEnabled = loop; p.loopEnd = end; p.playbackRate = Float(rate); p.isMuted = muted
        case "sendParameters":
            guard let values = r["parameters"] as? [[String: Any]], !values.isEmpty, values.count <= 256 else { throw failure(1, "Invalid dynamic parameter array") }
            let parameters = try values.map { value in CHHapticDynamicParameter(parameterID: CHHapticDynamicParameter.ID(rawValue: try text(value["id"])), value: Float(try number(value["value"], minimum: -Double(Float.greatestFiniteMagnitude), maximum: Double(Float.greatestFiniteMagnitude))), relativeTime: try number(value["relativeTime"])) }
            try p.sendParameters(parameters, atTime: number(r["atTime"], default: 0))
        case "scheduleCurve":
            guard let curve = r["curve"] as? [String: Any], let points = curve["points"] as? [[String: Any]], !points.isEmpty, points.count <= 4096 else { throw failure(1, "Invalid parameter curve") }
            let nativePoints = try points.map { point in CHHapticParameterCurve.ControlPoint(relativeTime: try number(point["relativeTime"]), value: Float(try number(point["value"], minimum: -Double(Float.greatestFiniteMagnitude), maximum: Double(Float.greatestFiniteMagnitude)))) }
            let nativeCurve = CHHapticParameterCurve(parameterID: CHHapticDynamicParameter.ID(rawValue: try text(curve["id"])), controlPoints: nativePoints, relativeTime: try number(curve["relativeTime"]))
            try p.scheduleParameterCurve(nativeCurve, atTime: number(r["atTime"], default: 0))
        case "releasePlayer": try p.cancel(); players.removeValue(forKey: key)
        default: throw failure(1, "Unknown native operation")
        }
        success(ack(), reply)
    }
    private func close(_ reply: @escaping Reply) {
        if closing { closeReplies.append(reply); return }
        guard let e = engine, let id = session else { reply(["ok": false, "error": Self.errorRecord(failure(2, "Session closed"))]); return }
        // Request credits bound explicit waiters to16,plus at most one internal invalidate waiter.
        closing = true; closeReplies = [reply]; let playerCount = players.count, resourceCount = resources.count
        var errors: [[String: Any]] = []
        for p in players.values { do { try p.cancel() } catch { errors.append(Self.errorRecord(error)) } }
        players.removeAll(); e.stoppedHandler = nil; e.resetHandler = nil
        let cancellationErrors = errors
        e.stop { [self] error in self.queue.async {
            var errors = cancellationErrors
            if let error = error { errors.append(Self.errorRecord(error)) }
            var audioReleased = 0
            for resource in self.resources.values { do { try e.unregisterAudioResource(resource); audioReleased += 1 } catch { errors.append(Self.errorRecord(error)) } }
            let receipt: [String: Any] = ["session": id, "stopped": error == nil, "playersReleased": playerCount, "audioReleased": audioReleased, "errors": errors, "audioRequested": resourceCount]
            self.stopUnconfirmed = error != nil
            self.lastClose = receipt; self.emit("closed", extra: ["close": receipt])
            self.resources.removeAll(); self.engine = nil; self.session = nil; self.running = false; self.closing = false; self.customPreparations = 0
            let replies = self.closeReplies; self.closeReplies.removeAll()
            for callback in replies { self.success(receipt, callback) }
        } }
    }
    deinit { engine?.stoppedHandler = nil; engine?.resetHandler = nil; engine?.stop(completionHandler: nil) }
}

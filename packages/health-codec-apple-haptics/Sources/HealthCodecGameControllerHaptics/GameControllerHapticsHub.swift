#if os(iOS) || os(macOS)
import Foundation
import GameController
import CoreHaptics
import HealthCodecAppleHaptics

/// Passive inventory and independent exact-locality engine owners. SDK objects stay on the main actor;
/// each existing CoreHapticsSession owns its engine/player work on the canonical serial queue.
@MainActor
public final class GameControllerHapticsHub {
    public typealias Reply = ([String: Any]) -> Void
    private nonisolated let callbacks = ControllerHapticsCallbacks()
    private nonisolated let credits = ControllerRequestCredits()
    public nonisolated var onEvent: (([String: Any]) -> Void)? { get { callbacks.get() } set { callbacks.set(newValue) } }
    private var known: [ObjectIdentifier: (String, GCController)] = [:]
    private var sessions: [String: ControllerEngineContext] = [:]
    private var pending: [UUID: ControllerEngineContext] = [:]
    private var closed: [String: [String: Any]] = [:]
    private var closedOrder: [String] = []
    private var observations: [NSObjectProtocol] = []
    private var epoch = 0
    private let audioFiles: [String: URL]
    private let maxSessions: Int
    private static var leasedControllers: [ObjectIdentifier: GCController] = [:]
    private static var leases: [ObjectIdentifier: [String: UUID]] = [:]
    public init(audioFiles: [String: URL] = [:], maxSessions: Int = 16) {
        precondition((1...64).contains(maxSessions)); self.audioFiles = audioFiles; self.maxSessions = maxSessions
        observations.append(NotificationCenter.default.addObserver(forName: .GCControllerDidConnect, object: nil, queue: .main) { [weak self] notification in
            guard let controller = notification.object as? GCController else { return }; DispatchQueue.main.async { self?.connected(controller) }
        })
        observations.append(NotificationCenter.default.addObserver(forName: .GCControllerDidDisconnect, object: nil, queue: .main) { [weak self] notification in
            guard let controller = notification.object as? GCController else { return }; DispatchQueue.main.async { self?.disconnected(controller) }
        })
    }
    private func failure(_ code: Int, _ text: String) -> [String: Any] { ["ok": false, "error": ["domain": "HealthCodec.GameControllerHaptics", "code": code, "description": text]] }
    private func identifier(_ controller: GCController) -> String {
        let key = ObjectIdentifier(controller); if let entry = known[key] { return entry.0 }
        let id = UUID().uuidString; known[key] = (id, controller); return id
    }
    private func locality(_ value: GCHapticsLocality) -> [String: Any] {
        let names: [(GCHapticsLocality, String)] = [(.default,"default"),(.all,"all"),(.handles,"handles"),(.leftHandle,"leftHandle"),(.rightHandle,"rightHandle"),(.triggers,"triggers"),(.leftTrigger,"leftTrigger"),(.rightTrigger,"rightTrigger")]
        var row: [String: Any] = ["id": value.rawValue]; if let name = names.first(where: { $0.0 == value })?.1 { row["nativeName"] = name }; return row
    }
    private func descriptor(_ controller: GCController) -> [String: Any] {
        let localities = (controller.haptics?.supportedLocalities ?? []).sorted { $0.rawValue < $1.rawValue }.map(locality)
        var row: [String: Any] = ["id": identifier(controller), "productCategory": controller.productCategory, "playerIndex": controller.playerIndex.rawValue, "isSnapshot": controller.isSnapshot, "supportedLocalities": localities]
        if let vendor = controller.vendorName { row["vendorName"] = vendor }; return row
    }
    private func connected(_ controller: GCController) {
        guard known.count < 64 || known[ObjectIdentifier(controller)] != nil else { return }
        callbacks.emit(["kind": "controller-connected", "controller": descriptor(controller)])
    }
    private func disconnected(_ controller: GCController) {
        guard known[ObjectIdentifier(controller)] != nil else { return }
        let row = descriptor(controller); known.removeValue(forKey: ObjectIdentifier(controller))
        for context in Array(sessions.values) where context.controller === controller { context.invalidated = true; beginClose(context) }
        // Opening never produces output. Fence pending setup and close once its own reply supplies a session,
        // rather than racing a separate invalidate/stop against a subsequent explicit close.
        for context in Array(pending.values) where context.controller === controller { context.invalidated = true }
        callbacks.emit(["kind": "controller-disconnected", "controller": row])
    }
    private func synchronize() -> [GCController]? {
        let current = GCController.controllers(); guard current.count <= 64 else { return nil }
        let identities = Set(current.map(ObjectIdentifier.init))
        for (key, (_, controller)) in Array(known) where !identities.contains(key) { disconnected(controller) }
        for controller in current { _ = identifier(controller) }; return current
    }
    private func selection(_ request: [String: Any]) -> (String, GCController, String, GCDeviceHaptics)? {
        guard let target = request["target"] as? [String: Any], target.count == 2,
              let id = target["controllerId"] as? String, !id.isEmpty, id.utf8.count <= 256,
              let locality = target["localityId"] as? String, !locality.isEmpty, locality.utf8.count <= 512,
              synchronize() != nil, let controller = known.values.first(where: { $0.0 == id })?.1,
              let haptics = controller.haptics, haptics.supportedLocalities.contains(GCHapticsLocality(rawValue: locality)) else { return nil }
        return (id, controller, locality, haptics)
    }
    private func capabilities(_ id: String, _ controller: GCController, _ locality: String) -> [String: Any] {
        ["scope": "controller-locality", "supportsHaptics": true, "supportsAudio": "unknown", "physicalOutput": "unknown", "controllerId": id, "localityId": locality, "controller": descriptor(controller), "maxPlayers": 16, "parameterAttributes": "unavailable-for-controller"]
    }
    public nonisolated func request(method: String, request: [String: Any], reply: @escaping Reply) {
        guard credits.reserve() else { reply(["ok": false, "error": ["domain": "HealthCodec.GameControllerHaptics", "code": 4, "description": "Hub request capacity"]]); return }
        let reserved = credits
        DispatchQueue.main.async { [self] in self.handle(method, request) { value in reserved.release(); reply(value) } }
    }
    private func handle(_ method: String, _ request: [String: Any], _ reply: @escaping Reply) {
        if method == "discover" {
            guard request.isEmpty, let current = synchronize() else { reply(failure(1,"Inventory request invalid or over capacity")); return }
            reply(["ok": true, "value": current.map(descriptor)]); return
        }
        if method == "open" || method == "capabilities" {
            guard let (id, controller, region, haptics) = selection(request) else { reply(failure(3,"Controller disconnected,unknown or locality not reported")); return }
            let caps = capabilities(id,controller,region)
            if method == "capabilities" { reply(["ok": true,"value": caps]); return }
            let identity = ObjectIdentifier(controller), token = UUID()
            guard sessions.count + pending.count < maxSessions, Self.leases.values.reduce(0, { $0 + $1.count }) < 64, Self.leases[identity]?[region] == nil else { reply(failure(5,"Controller locality already owned or capacity reached")); return }
            guard let engine = haptics.createEngine(withLocality: GCHapticsLocality(rawValue: region)) else { reply(failure(3,"Controller could not create locality engine")); return }
            Self.leasedControllers[identity] = controller
            Self.leases[identity,default: [:]][region] = token
            let core = CoreHapticsSession(audioFiles: audioFiles,engineFactory: { engine },capabilities: caps)
            let context = ControllerEngineContext(controller:controller,controllerId:id,locality:region,token:token,core:core), generation = epoch
            pending[token] = context
            let emitter = callbacks
            core.onEvent = { [weak self,weak context] event in
                var value = event; value["controllerId"] = id; value["localityId"] = region; emitter.emit(value)
                if event["kind"] as? String == "closed", let receipt = event["close"] as? [String: Any] {
                    DispatchQueue.main.async {
                        if receipt["stopped"] as? Bool == true { Self.releaseLease(controller,region,token) }
                        guard let self = self, let context = context else { return }; self.finish(context,["ok":true,"value":receipt])
                    }
                }
            }
            var options = request; options.removeValue(forKey:"target")
            core.request(method:"open",request:options) { [self,context] response in DispatchQueue.main.async {
                self.pending.removeValue(forKey: token)
                if response["ok"] as? Bool == true, let value = response["value"] as? [String:Any], let session = value["session"] as? String {
                    context.session = session
                    if !context.finished { self.sessions[session] = context }
                    if context.invalidated || self.epoch != generation || self.known[ObjectIdentifier(controller)]?.0 != id || !GCController.controllers().contains(where: { $0 === controller }) { self.beginClose(context) }
                } else { self.release(context) }
                reply(response)
            } }
            return
        }
        guard let id = request["session"] as? String else { reply(failure(1,"Missing engine session")); return }
        if method == "close", let previous = closed[id] { reply(previous); return }
        guard let context = sessions[id] else { reply(failure(2,"Engine session not owned")); return }
        if method == "close" { close(context,reply); return }
        guard !context.invalidated, context.closeReplies == nil, known[ObjectIdentifier(context.controller)]?.0 == context.controllerId, GCController.controllers().contains(where: { $0 === context.controller }), context.controller.haptics?.supportedLocalities.contains(GCHapticsLocality(rawValue:context.locality)) == true else {
            context.invalidated = true; beginClose(context); reply(failure(2,"Selected controller/locality no longer connected")); return
        }
        context.core.request(method:method,request:request,reply:reply)
    }
    /// Internal teardown does not add no-op waiters on repeated lifecycle/denied-command notifications.
    /// Explicit close waiters retain their hub request credit,so they remain bounded by16.
    private func beginClose(_ context: ControllerEngineContext) {
        guard !context.finished, context.closeReplies == nil else { return }
        // Host lifecycle teardown must still stop when raw request credits are exhausted.
        // Core now joins explicit close callers to this same internal stop/receipt.
        context.core.invalidate(); close(context) { _ in }
    }
    private func close(_ context: ControllerEngineContext, _ reply: @escaping Reply) {
        if context.closeReplies != nil { context.closeReplies!.append(reply); return }
        guard let id = context.session else { reply(failure(2,"Engine setup pending")); return }
        context.closeReplies = [reply]
        context.core.request(method:"close",request:["session":id]) { [self,context] response in DispatchQueue.main.async { self.finish(context,response) } }
    }
    private func finish(_ context: ControllerEngineContext, _ response:[String:Any]) {
        guard !context.finished else { return }
        guard response["ok"] as? Bool == true, let receipt = response["value"] as? [String:Any], receipt["stopped"] as? Bool == true else {
            context.invalidated = true; let waiters = context.closeReplies ?? []; context.closeReplies = nil; for callback in waiters { callback(response) }; return
        }
        context.finished = true
        if let id = context.session {
            sessions.removeValue(forKey:id); closed[id] = response; closedOrder.append(id)
            while closedOrder.count > 64 { closed.removeValue(forKey:closedOrder.removeFirst()) }
        }
        release(context); let waiters = context.closeReplies ?? []; context.closeReplies = nil; for callback in waiters { callback(response) }
    }
    private func release(_ context: ControllerEngineContext) {
        Self.releaseLease(context.controller,context.locality,context.token)
        context.core.onEvent = nil
    }
    private static func releaseLease(_ controller:GCController,_ locality:String,_ token:UUID) {
        let key = ObjectIdentifier(controller)
        if leases[key]?[locality] == token { leases[key]?.removeValue(forKey:locality); if leases[key]?.isEmpty == true { leases.removeValue(forKey:key); leasedControllers.removeValue(forKey:key) } }
    }
    public nonisolated func invalidate() { DispatchQueue.main.async { [self] in
        self.epoch += 1; for context in Array(self.sessions.values) { self.beginClose(context) }
    } }
    /// Full original controller profile,motion,battery,light and haptics tools remain native and actor-bound.
    public func withController(_ id:String,body:(GCController)throws->Void) throws {
        guard synchronize() != nil, let controller = known.values.first(where: { $0.0 == id })?.1 else { throw NSError(domain:"HealthCodec.GameControllerHaptics",code:2) }; try body(controller)
    }
    /// Enqueue full SDK player access on the existing canonical engine queue,never a second engine.
    public func withNativePlayer(session:String,player:String,body:@escaping(CHHapticEngine?,CHHapticAdvancedPatternPlayer?,[String:CHHapticAudioResourceID])->Void) throws {
        guard let context = sessions[session], !context.finished, !context.invalidated, context.closeReplies == nil,
              known[ObjectIdentifier(context.controller)]?.0 == context.controllerId,
              GCController.controllers().contains(where: { $0 === context.controller }) else { throw NSError(domain:"HealthCodec.GameControllerHaptics",code:2) }
        context.core.withNativePlayer(player,body:body)
    }
    deinit { for observation in observations { NotificationCenter.default.removeObserver(observation) }; for context in sessions.values { context.core.invalidate() }; for context in pending.values { context.core.invalidate() } }
}
private final class ControllerEngineContext {
    let controller:GCController; let controllerId:String; let locality:String; let token:UUID; let core:CoreHapticsSession
    var session:String?; var closeReplies:[GameControllerHapticsHub.Reply]?; var finished=false; var invalidated=false
    init(controller:GCController,controllerId:String,locality:String,token:UUID,core:CoreHapticsSession){self.controller=controller;self.controllerId=controllerId;self.locality=locality;self.token=token;self.core=core}
}
private final class ControllerHapticsCallbacks: @unchecked Sendable {
    private let lock=NSLock();private var callback:(([String:Any])->Void)?
    func get()->(([String:Any])->Void)? {lock.lock();defer{lock.unlock()};return callback}
    func set(_ value:(([String:Any])->Void)?){lock.lock();callback=value;lock.unlock()}
    func emit(_ value:[String:Any]){get()?(value)}
}
private final class ControllerRequestCredits: @unchecked Sendable {
    private let lock=NSLock();private var count=0
    func reserve()->Bool {lock.lock();defer{lock.unlock()};guard count<16 else{return false};count+=1;return true}
    func release(){lock.lock();count-=1;lock.unlock()}
}
#endif

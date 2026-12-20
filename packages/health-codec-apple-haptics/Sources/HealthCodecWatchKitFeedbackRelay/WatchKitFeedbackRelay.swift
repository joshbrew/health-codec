#if os(iOS) && !targetEnvironment(macCatalyst)
import Foundation
import WatchConnectivity

/// Optional paired-phone request/reply relay. The app owns WC activation and all delegate routing.
@MainActor
public final class WatchKitFeedbackRelay {
    private let connectivity: WCSession
    private var directory: URL?
    private var pending = 0
    public init(session: WCSession) { self.connectivity = session }
    private func error(_ code: Int, _ text: String) -> [String: Any] { ["ok": false, "error": ["domain": "HealthCodec.WatchKitRelay", "code": code, "description": text]] }
    private func nativeError(_ error: Error) -> [String: Any] {
        let e = error as NSError; var value: [String: Any] = ["domain": e.domain, "code": e.code, "description": e.localizedDescription]
        if let reason = e.localizedFailureReason { value["failureReason"] = reason }; if let suggestion = e.localizedRecoverySuggestion { value["recoverySuggestion"] = suggestion }
        return ["ok": false, "error": value]
    }
    public func request(method: String, request: [String: Any], reply: @escaping ([String: Any]) -> Void) {
        guard ["open", "play", "snapshot", "close"].contains(method), request.count <= 3 else { reply(error(1, "Invalid relay operation")); return }
        guard pending < 2 else { reply(error(5, "Relay request capacity")); return }
        guard connectivity.activationState == .activated, connectivity.isPaired, connectivity.isWatchAppInstalled, connectivity.isReachable,
              let target = connectivity.watchDirectoryURL else { reply(error(3, "Watch counterpart not activated,installed or reachable")); return }
        if method == "open" { guard pending == 0 else { reply(error(5, "Relay setup in progress")); return }; directory = target }
        else { guard directory == target else { reply(error(4, "Active paired watch changed")); return } }
        pending += 1
        let endpoint = connectivity
        endpoint.sendMessage(["channel": "health-codec-watchkit-feedback", "method": method, "request": request], replyHandler: { [self] response in
            DispatchQueue.main.async {
                self.pending -= 1
                guard self.connectivity.watchDirectoryURL == target else { reply(self.error(4, "Active paired watch changed during request")); return }
                reply(response)
            }
        }, errorHandler: { [self] error in DispatchQueue.main.async { self.pending -= 1; reply(self.nativeError(error)) } })
    }
    /// Best-effort owner cleanup only. Unreachable watches are not queued for later output or close.
    public func release(session: String) { request(method: "close", request: ["session": session]) { _ in } }
}
#endif

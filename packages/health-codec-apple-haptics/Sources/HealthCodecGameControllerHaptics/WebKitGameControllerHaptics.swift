#if os(iOS) || os(macOS)
import Foundation
import WebKit

/// Optional explicit WKWebView attachment. The host retains this object and forwards lifecycle loss.
/// Inventory uses the main actor;each canonical Core engine owner has a serial queue.
@MainActor
public final class WebKitGameControllerHaptics: NSObject, WKScriptMessageHandlerWithReply, WKNavigationDelegate {
    public struct Origin: Hashable {
        public let scheme: String
        public let host: String
        public let port: Int
        public init(scheme: String, host: String, port: Int = 0) { self.scheme = scheme; self.host = host; self.port = port }
    }
    public let native: GameControllerHapticsHub
    private weak var webView: WKWebView?
    private let allowedOrigins: Set<Origin>
    private var installed = true
    private var active = true
    private var navigationReady: Bool
    private var documentURL: URL?
    private var lifecycleEpoch = 0
    private let eventBuffer: GameControllerHapticsEventBuffer
    private static let handlerName = "healthCodecGameControllerHaptics"

    public init(webView: WKWebView, allowedOrigins: Set<Origin>, native: GameControllerHapticsHub) {
        precondition(!allowedOrigins.isEmpty)
        self.webView = webView; self.allowedOrigins = allowedOrigins
        self.navigationReady = !webView.isLoading
        self.native = native
        self.eventBuffer = GameControllerHapticsEventBuffer()
        super.init()
        webView.configuration.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: Self.handlerName)
        native.onEvent = { [weak self, eventBuffer = self.eventBuffer] event in
            if let epoch = eventBuffer.append(event) { DispatchQueue.main.async { [weak self] in self?.sendNextEvent(epoch: epoch) } }
        }
    }
    public func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        guard installed, message.webView === webView, message.frameInfo.isMainFrame,
              allowedOrigins.contains(Origin(scheme: origin.protocol, host: origin.host, port: origin.port)) else {
            replyHandler(nil, "GameController haptics origin/frame not authorized"); return
        }
        guard (active && navigationReady) || (((message.body as? [String: Any])?["method"]) as? String) == "close" else {
            replyHandler(nil, "GameController haptics host inactive or navigation pending"); return
        }
        guard let body = message.body as? [String: Any], body.count == 2,
              let method = body["method"] as? String, method.utf8.count <= 64,
              let request = body["request"] as? [String: Any], request.count <= 16 else {
            replyHandler(nil, "Invalid GameController haptics request"); return
        }
        // A new document must first acquire its own native session; never borrow the previous owner.
        let requestURL = message.frameInfo.request.url, generation = lifecycleEpoch
        native.request(method: method, request: request) { [weak self,native = self.native] reply in DispatchQueue.main.async {
            if ["open", "discover"].contains(method), reply["ok"] as? Bool == true {
                guard let self = self, self.installed, self.active, self.navigationReady,
                      self.lifecycleEpoch == generation, let requestURL = requestURL, self.webView?.url == requestURL else {
                    // Release only the session returned by this stale setup,never a newer owner.
                    if method == "open", let value = reply["value"] as? [String:Any], let id = value["session"] as? String {
                        native.request(method:"close",request:["session":id]) { _ in }
                    }
                    replyHandler(["ok":false,"error":["domain":"HealthCodec.WebKitHaptics","code":2,"description":"Setup invalidated before delivery"]],nil); return
                }
                self.documentURL = requestURL
            }
            replyHandler(reply, nil)
        } }
    }
    private func sendNextEvent(epoch: Int) {
        guard documentURL != nil else { eventBuffer.clear(); return }
        guard installed, active, let view = webView, view.url == documentURL else {
            eventBuffer.clear(); native.invalidate(); return
        }
        guard let event = eventBuffer.take(epoch: epoch) else { return }
        // Native data is a WebKit argument; no JSON encode/decode pass or source interpolation.
        view.callAsyncJavaScript("window.dispatchEvent(new CustomEvent('health-codec-gamecontroller-haptics', {detail: event}));", arguments: ["event": event], in: nil, in: .page) { [weak self] _ in
            DispatchQueue.main.async { self?.sendNextEvent(epoch: epoch) }
        }
    }
    /// Call on navigation, app suspension, teardown or web-content process termination. No replay.
    public func invalidate() { lifecycleEpoch &+= 1; documentURL = nil; eventBuffer.clear(); native.invalidate() }
    /// Native app lifecycle gate. Reactivation permits explicit setup; it never replays output.
    public func setActive(_ value: Bool) { active = value; if !value { invalidate() } }
    /// Removes only our own named message handler; leaves host scripts/delegates intact.
    public func detach() {
        guard installed else { return }; installed = false
        webView?.configuration.userContentController.removeScriptMessageHandler(forName: Self.handlerName, contentWorld: .page)
        native.onEvent = nil; invalidate()
    }
    public func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) { navigationReady = false; invalidate() }
    public func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { navigationReady = true }
    public func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { navigationReady = false; invalidate() }
}

/// At most32 queued events plus one WebKit delivery; an unresponsive page cannot grow a task chain.
/// Completion/status events are not raw sensor streams. sequence gaps expose overflow to the host.
private final class GameControllerHapticsEventBuffer {
    private let lock = NSLock()
    private var values: [[String: Any]] = []
    private var delivering = false
    private var epoch = 0
    func append(_ event: [String: Any]) -> Int? {
        lock.lock(); defer { lock.unlock() }
        guard values.count < 32 else { return nil }
        values.append(event)
        if delivering { return nil }; delivering = true; return epoch
    }
    func take(epoch expected: Int) -> [String: Any]? {
        lock.lock(); defer { lock.unlock() }
        guard expected == epoch else { return nil }
        if values.isEmpty { delivering = false; return nil }; return values.removeFirst()
    }
    func clear() { lock.lock(); values.removeAll(); delivering = false; epoch &+= 1; lock.unlock() }
}

#endif
